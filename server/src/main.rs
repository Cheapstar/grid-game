use anyhow::{ensure, Result};
use axum::{
    extract::{
        ws::{Message, WebSocket, WebSocketUpgrade},
        DefaultBodyLimit, State,
    },
    http::{HeaderMap, StatusCode},
    response::{IntoResponse, Response},
    routing::{get, post},
    Json, Router,
};
use serde_json::{json, Value};
use std::{
    collections::HashMap,
    env,
    process::Stdio,
    sync::{
        atomic::{AtomicU64, Ordering},
        Arc, Mutex,
    },
    time::Duration,
};
use tokio::{
    io::{AsyncBufReadExt, AsyncWriteExt, BufReader},
    process::Command,
    sync::mpsc,
    time::timeout,
};
use wtransport::{endpoint::IncomingSession, Endpoint, Identity, ServerConfig};

struct Hub {
    origin: String,
    input: mpsc::Sender<Value>,
    links: Mutex<HashMap<u64, mpsc::Sender<Value>>>,
    next: AtomicU64,
}
type Shared = Arc<Hub>;
struct Peer {
    hub: Shared,
    id: u64,
    rx: mpsc::Receiver<Value>,
}
impl Peer {
    fn new(hub: Shared) -> Self {
        let id = hub.next.fetch_add(1, Ordering::Relaxed);
        let (tx, rx) = mpsc::channel(32);
        hub.links.lock().unwrap().insert(id, tx);
        Self { hub, id, rx }
    }
    async fn send(&self, kind: &str, body: Value) -> Result<()> {
        self.hub
            .input
            .send(json!({"id":self.id,"kind":kind,"body":body}))
            .await
            .map_err(|_| anyhow::anyhow!("worker offline"))
    }
    async fn packet(&self, bytes: &[u8]) -> Result<()> {
        ensure!(bytes.len() <= 2048);
        let body: Value = serde_json::from_slice(bytes)?;
        ensure!(body.is_object());
        self.send("msg", body).await
    }
}
impl Drop for Peer {
    fn drop(&mut self) {
        self.hub.links.lock().unwrap().remove(&self.id);
        let input = self.hub.input.clone();
        let id = self.id;
        tokio::spawn(async move {
            let _ = input.send(json!({"id":id,"kind":"close"})).await;
        });
    }
}
fn origin(headers: &HeaderMap, h: &Hub) -> bool {
    headers.get("origin").and_then(|v| v.to_str().ok()) == Some(&h.origin)
}
async fn api(State(h): State<Shared>, headers: HeaderMap, Json(body): Json<Value>) -> Response {
    if !origin(&headers, &h) {
        return StatusCode::FORBIDDEN.into_response();
    }
    let mut p = Peer::new(h);
    if p.send("http", body).await.is_ok() {
        if let Ok(Some(data)) = timeout(Duration::from_secs(45), p.rx.recv()).await {
            return Json(data).into_response();
        }
    }
    StatusCode::SERVICE_UNAVAILABLE.into_response()
}
async fn ws(State(h): State<Shared>, headers: HeaderMap, upgrade: WebSocketUpgrade) -> Response {
    if !origin(&headers, &h) {
        return StatusCode::FORBIDDEN.into_response();
    }
    upgrade
        .max_message_size(2048)
        .max_frame_size(2048)
        .on_upgrade(move |s| async move {
            let _ = websocket(s, Peer::new(h)).await;
        })
}
async fn websocket(mut s: WebSocket, mut p: Peer) -> Result<()> {
    loop {
        tokio::select! {
            msg=timeout(Duration::from_secs(12),s.recv())=>match msg?{
                Some(Ok(Message::Text(t)))=>p.packet(t.as_bytes()).await?,
                Some(Ok(Message::Ping(_)|Message::Pong(_)))=>(),
                _=>return Ok(())
            },
            out=p.rx.recv()=>if let Some(m)=out{
                s.send(Message::Text(m.to_string().into())).await?;
                if m["type"]=="stale"||m["type"]=="terminal"{return Ok(())}
            }else{return Ok(())}
        }
    }
}
async fn quic(h: Shared, incoming: IncomingSession) -> Result<()> {
    let request = incoming.await?;
    ensure!(request.path() == "/room" && request.origin() == Some(&h.origin));
    let conn = request.accept().await?;
    let (mut tx, mut rx) = timeout(Duration::from_secs(10), conn.accept_bi()).await??;
    let mut p = Peer::new(h);
    let mut block = [0; 2048];
    let mut pending = Vec::new();
    loop {
        tokio::select! {
            datagram=conn.receive_datagram()=>p.packet(&datagram?).await?,
            chunk=rx.read(&mut block)=>{
                let Some(n)=chunk? else{return Ok(())};
                for b in &block[..n]{
                    if *b==b'\n'{p.packet(&pending).await?;pending.clear()}
                    else{ensure!(pending.len()<2048);pending.push(*b)}
                }
            },
            out=p.rx.recv()=>if let Some(m)=out{
                let bytes=serde_json::to_vec(&m)?;
                if m["type"]=="state"{conn.send_datagram(&bytes)?}
                else{tx.write_all(&bytes).await?;tx.write_all(b"\n").await?;}
            }else{return Ok(())}
        }
    }
}

fn listener_allowed(
    addr: std::net::SocketAddr,
    origin: &str,
    tls: bool,
    render: Option<&str>,
    proxy: Option<&str>,
) -> bool {
    // Render terminates TLS before forwarding requests to the container.
    let render_proxy = render == Some("true") && proxy == Some("1") && addr.ip().is_unspecified();
    (tls || render_proxy) && origin.starts_with("https://")
        || addr.ip().is_loopback() && origin == "http://localhost:5173"
}

#[tokio::main(worker_threads = 2)]
async fn main() -> Result<()> {
    let origin = env::var("CLOCK_ORIGIN")?;
    let tls = env::var("CLOCK_CERT").ok();
    let addr: std::net::SocketAddr = env::var("CLOCK_BIND")
        .unwrap_or_else(|_| "127.0.0.1:8787".into())
        .parse()?;
    ensure!(
        listener_allowed(
            addr,
            &origin,
            tls.is_some(),
            env::var("RENDER").ok().as_deref(),
            env::var("CLOCK_RENDER_PROXY").ok().as_deref(),
        ),
        "Public listeners require an HTTPS CLOCK_ORIGIN and TLS. On Render, set CLOCK_RENDER_PROXY=1 and leave CLOCK_CERT and CLOCK_TLS_KEY unset."
    );
    let mut child = Command::new("node")
        .args(["--conditions=sprites", "server/service.mjs"])
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .kill_on_drop(true)
        .spawn()?;
    let mut stdin = child.stdin.take().unwrap();
    let mut lines = BufReader::new(child.stdout.take().unwrap()).lines();
    let (input, mut messages) = mpsc::channel::<Value>(512);
    let h = Arc::new(Hub {
        origin: origin.clone(),
        input,
        links: Mutex::new(HashMap::new()),
        next: AtomicU64::new(1),
    });
    tokio::spawn(async move {
        while let Some(msg) = messages.recv().await {
            if stdin
                .write_all(format!("{msg}\n").as_bytes())
                .await
                .is_err()
            {
                break;
            }
        }
    });
    let hub = h.clone();
    tokio::spawn(async move {
        while let Ok(Some(line)) = lines.next_line().await {
            let Ok(msg) = serde_json::from_str::<Value>(&line) else {
                continue;
            };
            if let Some(id) = msg["id"].as_u64() {
                let mut links = hub.links.lock().unwrap();
                if let Some(tx) = links.get(&id) {
                    if tx.try_send(msg["body"].clone()).is_err() {
                        links.remove(&id);
                    }
                }
            }
        }
    });
    let app = Router::new()
        .route(
            "/api",
            post(api).options(|| async { StatusCode::NO_CONTENT }),
        )
        .route("/room", get(ws))
        .layer(DefaultBodyLimit::max(4096))
        .layer(axum::middleware::from_fn(
            move |req: axum::extract::Request, next: axum::middleware::Next| {
                let origin = origin.clone();
                async move {
                    let mut res = next.run(req).await;
                    let headers = res.headers_mut();
                    headers.insert("access-control-allow-origin", origin.parse().unwrap());
                    headers.insert(
                        "access-control-allow-headers",
                        "content-type".parse().unwrap(),
                    );
                    headers.insert("access-control-allow-methods", "POST".parse().unwrap());
                    res
                }
            },
        ))
        .with_state(h.clone());
    let serve = async move {
        if let Some(cert) = tls {
            let key = env::var("CLOCK_TLS_KEY")?;
            let config = ServerConfig::builder()
                .with_bind_address(addr)
                .with_identity(Identity::load_pemfiles(&cert, &key).await?)
                .keep_alive_interval(Some(Duration::from_secs(3)))
                .build();
            let endpoint = Endpoint::server(config)?;
            tokio::spawn(async move {
                loop {
                    let session = endpoint.accept().await;
                    let h = h.clone();
                    tokio::spawn(async move {
                        let _ = quic(h, session).await;
                    });
                }
            });
            let tls = axum_server::tls_rustls::RustlsConfig::from_pem_file(cert, key).await?;
            axum_server::bind_rustls(addr, tls)
                .serve(app.into_make_service())
                .await?;
        } else {
            axum::serve(tokio::net::TcpListener::bind(addr).await?, app).await?;
        }
        Ok::<_, anyhow::Error>(())
    };
    tokio::select! {
        _=child.wait()=>anyhow::bail!("simulation worker exited"),
        res=serve=>res
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use futures_util::{SinkExt, StreamExt};
    use tokio_tungstenite::{
        connect_async,
        tungstenite::{client::IntoClientRequest, Message as Frame},
    };
    use wtransport::{endpoint::ConnectOptions, ClientConfig};
    const ORIGIN: &str = "https://game.test";

    #[test]
    fn listener_modes() {
        let public = "0.0.0.0:10000".parse().unwrap();
        let local = "127.0.0.1:8787".parse().unwrap();
        let dev = "http://localhost:5173";
        let render = Some("true");
        let proxy = Some("1");
        assert!(listener_allowed(public, ORIGIN, false, render, proxy));
        assert!(!listener_allowed(public, ORIGIN, false, None, proxy));
        assert!(!listener_allowed(public, ORIGIN, false, render, None));
        assert!(!listener_allowed(public, ORIGIN, false, render, Some("0")));
        assert!(!listener_allowed(public, dev, false, render, proxy));
        assert!(!listener_allowed(local, ORIGIN, false, render, proxy));
        assert!(listener_allowed(public, ORIGIN, true, None, None));
        assert!(!listener_allowed(public, dev, true, None, None));
        assert!(listener_allowed(local, dev, false, None, None));
    }

    fn setup() -> (Shared, mpsc::Receiver<Value>) {
        let (input, rx) = mpsc::channel(8);
        (
            Arc::new(Hub {
                origin: ORIGIN.into(),
                input,
                links: Mutex::default(),
                next: AtomicU64::new(1),
            }),
            rx,
        )
    }
    #[tokio::test]
    async fn websocket_codec_and_origin() -> Result<()> {
        let (hub, mut events) = setup();
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await?;
        let url = format!("ws://{}/room", listener.local_addr()?);
        let app = Router::new()
            .route("/room", get(ws))
            .with_state(hub.clone());
        let task = tokio::spawn(async move { axum::serve(listener, app).await });
        assert!(connect_async(&url).await.is_err());
        let mut request = url.into_client_request()?;
        request.headers_mut().insert("origin", ORIGIN.parse()?);
        let (mut socket, _) = connect_async(request).await?;
        socket
            .send(Frame::Text(r#"{"type":"hello","id":99}"#.into()))
            .await?;
        let msg = timeout(Duration::from_secs(3), events.recv())
            .await?
            .unwrap();
        assert_eq!(msg["id"], 1);
        hub.links.lock().unwrap()[&1].try_send(json!({"type":"terminal"}))?;
        let reply = timeout(Duration::from_secs(3), socket.next())
            .await?
            .unwrap()?;
        assert_eq!(reply.into_text()?, r#"{"type":"terminal"}"#);
        task.abort();
        Ok(())
    }
    #[tokio::test]
    async fn webtransport_stream_and_datagrams() -> Result<()> {
        let (hub, mut events) = setup();
        let identity = Identity::self_signed(["localhost", "127.0.0.1"])?;
        let hash = identity.certificate_chain().as_slice()[0].hash();
        let server = Endpoint::server(
            ServerConfig::builder()
                .with_bind_address("127.0.0.1:0".parse()?)
                .with_identity(identity)
                .build(),
        )?;
        let url = format!("https://{}/room", server.local_addr()?);
        let h = hub.clone();
        let task = tokio::spawn(async move { quic(h, server.accept().await).await });
        let client = Endpoint::client(
            ClientConfig::builder()
                .with_bind_default()
                .with_server_certificate_hashes([hash])
                .build(),
        )?;
        let connection = timeout(
            Duration::from_secs(5),
            client.connect(
                ConnectOptions::builder(url)
                    .add_header("origin", ORIGIN)
                    .build(),
            ),
        )
        .await??;
        let (mut tx, mut rx) = connection.open_bi().await?.await?;
        tx.write_all(b"{\"type\":").await?;
        tx.write_all(b"\"hello\"}\n").await?;
        let first = timeout(Duration::from_secs(3), events.recv())
            .await?
            .unwrap();
        assert_eq!(first["body"]["type"], "hello");
        connection.send_datagram(br#"{"type":"input"}"#)?;
        assert_eq!(
            timeout(Duration::from_secs(3), events.recv())
                .await?
                .unwrap()["body"]["type"],
            "input"
        );
        let peer = hub.links.lock().unwrap()[&1].clone();
        peer.try_send(json!({"type":"state"}))?;
        let data = timeout(Duration::from_secs(3), connection.receive_datagram()).await??;
        assert_eq!(&*data, br#"{"type":"state"}"#);
        peer.try_send(json!({"type":"welcome"}))?;
        let mut bytes = [0; 19];
        timeout(Duration::from_secs(3), rx.read_exact(&mut bytes)).await??;
        assert_eq!(&bytes, b"{\"type\":\"welcome\"}\n");
        task.abort();
        Ok(())
    }
}
