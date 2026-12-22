# Deploy Clock Out on Render and Cloudflare Pages

**Yes, the multiplayer server needs the referee keypair.** Add one Render **Secret File** named `referee.json` and set the Render environment variable `CLOCK_REFEREE_KEY=/etc/secrets/referee.json`. Use the **same dedicated Solana Devnet keypair** you used for initialization. The value of the variable is a file path. The file contains the full Solana CLI JSON byte array. Keep it out of Git, Docker images, logs and Cloudflare Pages.

[The server worker](server/duel/worker.mjs) checks the signer against the program configuration before it starts. The referee signs game reports, pays transaction costs and mints free test CLOCK. Anyone who obtains this key can exercise those powers. Use disposable Devnet identities and test tokens only.

| What you want | Where to start |
| --- | --- |
| Play offline or publish practice only | [Cloudflare Pages](#5-publish-the-frontend-on-cloudflare-pages). Skip all wallet, server and program steps. Open `/?practice`. |
| First multiplayer deployment | Follow steps 1–8 in order. |
| Program and mint already initialized | Reuse the original public addresses and referee file. Skip key generation, program deployment and initialization. Run the verification in step 4. |
| Hosting an update | Read [updates and recovery](#9-updates-and-recovery) first. |

This is a manual deployment guide. The Docker files and Render-specific changes in step 2 are **proposed setup steps**. They have not been applied to the repository. The examples use Bash from the repository root. Public deployment, account creation, signing and browser checks are separate operator actions.

## 1. Prepare the checkout

Use Node 24, npm, Rust with Cargo, the Solana CLI, `solana-keygen`, `cargo-build-sbf` and a Git repository accessible to your hosting accounts. Docker is optional for a local image check. See the [Solana installation guide](https://solana.com/docs/intro/installation). Keep the root npm and Cargo workspaces intact.

```bash
node --version
rustc --version
solana --version
cargo build-sbf --version
npm ci
npm run test:duel
npm run test:escrow
```

The escrow test builds a **local test binary** with temporary identities. Never deploy anything from `target/local-test/`. No browser, screenshots, sprite baking or public transactions are required for these checks. Run checks one at a time.

## 2. Prepare the Render service

Render [terminates HTTPS at its proxy](https://render.com/docs/web-services) and forwards HTTP to a single port. Public game traffic uses [secure WebSockets](https://render.com/docs/websocket) on that port. The current Rust startup check rejects a public bind without a certificate. **A Dockerfile alone will not start this server on Render.**

### Allow Render's internal HTTP listener

In [server/src/main.rs](server/src/main.rs), inside `main()`, replace only the `ensure!` immediately after parsing `CLOCK_BIND` with this block. Keep the existing API and WebSocket origin checks.

```rust
let render_proxy = env::var("RENDER").as_deref() == Ok("true")
    && env::var("CLOCK_RENDER_PROXY").as_deref() == Ok("1")
    && tls.is_none()
    && addr.ip().is_unspecified();
ensure!(
    (tls.is_some() || render_proxy) && origin.starts_with("https://")
        || addr.ip().is_loopback() && origin == "http://localhost:5173"
);
```

[Render supplies `RENDER=true`](https://render.com/docs/environment-variables). Set the second flag only on this proxy-backed service. Leave `CLOCK_CERT` and `CLOCK_TLS_KEY` entirely unset on Render. For direct hosting follow the [native TLS instructions](README.md#run-after-configuration).

In [frontend/src/transport.js](frontend/src/transport.js), replace the WebTransport selection line with the following. This avoids trying a QUIC connection before every Render session. Other hosts retain the current behavior.

```js
if (import.meta.env.VITE_CLOCK_FORCE_WS !== '1' && !forceWS && url.protocol === 'https:' && window.WebTransport) {
```

### Create `server/Dockerfile`

The root Cargo workspace builds the Rust binary. At runtime the binary launches Node with the sprite conditions. The server imports the simulation from `frontend/src` and chain helpers from `program/client`.

```dockerfile
FROM rust:bookworm AS builder
WORKDIR /app
COPY Cargo.toml Cargo.lock ./
COPY program/clock-out/ program/clock-out/
COPY server/Cargo.toml server/
COPY server/src/ server/src/
RUN cargo build --locked --release -j 1 -p clock-room

FROM node:24-bookworm-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY server/*.mjs server/
COPY server/duel/ server/duel/
COPY frontend/src/ frontend/src/
COPY program/client/ program/client/
COPY --from=builder /app/target/release/clock-room /usr/local/bin/clock-room
RUN mkdir -p /app/.clock && chown node:node /app/.clock
USER node
EXPOSE 10000
CMD ["sh", "-c", "export CLOCK_BIND=0.0.0.0:${PORT:-10000}; exec clock-room"]
```

### Create `.dockerignore` in the repository root

[Render puts secret files in the Docker build context](https://render.com/docs/docker). Exclude `referee.json` even though the Dockerfile copies only selected paths. Keep all local keys outside the checkout.

```text
.git
.aws
.agents
.codex
.clock
.sprite-cache
.env
.env.*
referee.json
**/referee.json
**/*keypair*.json
**/*.pem
**/*.key
**/*.sqlite*
**/node_modules
target
dist
test-results
concept
docs
tests
frontend/tools
frontend/public
```

Check the changes locally. The transport tests require TCP and UDP loopback sockets. The final command is optional if Render will build the image.

```bash
cargo check --locked -j 1 --workspace
npm run test:transport
npm run build
git diff --check
docker build -f server/Dockerfile -t clock-room:devnet .
```

Review `git status --short` and the staged files. Commit and push the intended source files, Dockerfile, root ignore file and workspace manifests to the deployment branch. Include the frontend assets and program client. Exclude all private keys, local configuration, SQLite files and generated binaries. Only connect Render to a trusted branch.

## 3. Create dedicated Devnet identities

For a **new deployment only**, run the following in a private terminal. Keep this Bash session open through step 4. The keypair files are unencrypted. Keep a protected backup, especially of the admin and referee keys. The program currently has no referee rotation instruction.

```bash
umask 077
KEYS="$HOME/.config/clock-out/devnet"
mkdir -p "$KEYS"
chmod 700 "$KEYS"
for name in program admin mint referee host guest payer; do
  file="$KEYS/$name.json"
  if [ ! -e "$file" ]; then
    solana-keygen new --silent --no-bip39-passphrase --outfile "$file" || break
  fi
  printf '%s public address: ' "$name"
  solana-keygen pubkey "$file"
done
```

Check that all seven addresses are present and distinct. Only the public addresses should appear in the terminal.

| Keypair | Purpose | Where the private file belongs |
| --- | --- | --- |
| `program.json` | Sets the initial program address | Operator machine |
| `admin.json` | Deploys, controls upgrades and initializes config | Operator machine |
| `mint.json` | Creates the dedicated CLOCK mint | Operator machine |
| `referee.json` | Signs reports, pays fees and issues test tokens | Operator machine and Render Secret Files |
| `host.json`, `guest.json` | Optional CLI match rehearsals | Operator machine |
| `payer.json` | Optional independent recovery | Operator machine |

Use the [Solana Devnet faucet](https://faucet.solana.com/) with **public addresses only**. Fund the admin for the program deployment, rent and initialization. Fund the referee for account creation and transaction fees. Fund the two rehearsal players and recovery payer if using them. Browser test wallets also need their own Devnet SOL. CLOCK does not pay network fees. No real SOL purchase is required.

**Leave the program and mint addresses unfunded.** Sending SOL to either address creates a System Program account that blocks the initial deployment or mint creation.

```bash
for name in admin referee host guest payer; do
  solana balance --url devnet "$(solana-keygen pubkey "$KEYS/$name.json")"
done
```

### Set up the local operator environment

```bash
cp -n .env.example .env
chmod 600 .env
git check-ignore .env
```

Confirm Git reports `.env` as ignored. Edit it locally. Replace the example values below with the public addresses printed above and the actual **absolute paths**. Node reads the file directly, so avoid shell substitutions such as `$HOME` or `~` in it. Keep the localhost values for optional local testing.

```dotenv
VITE_CLOCK_PROGRAM=PROGRAM_PUBLIC_ADDRESS
VITE_CLOCK_MINT=MINT_PUBLIC_ADDRESS
VITE_CLOCK_SERVER=http://localhost:8787
CLOCK_ORIGIN=http://localhost:5173
CLOCK_BIND=127.0.0.1:8787
CLOCK_ADMIN=ADMIN_PUBLIC_ADDRESS
CLOCK_ADMIN_KEY=/home/your-user/.config/clock-out/devnet/admin.json
CLOCK_MINT_KEY=/home/your-user/.config/clock-out/devnet/mint.json
CLOCK_REFEREE_KEY=/home/your-user/.config/clock-out/devnet/referee.json
CLOCK_HOST_KEY=/home/your-user/.config/clock-out/devnet/host.json
CLOCK_GUEST_KEY=/home/your-user/.config/clock-out/devnet/guest.json
CLOCK_PAYER_KEY=/home/your-user/.config/clock-out/devnet/payer.json
```

The frontend and Render each get a smaller set of settings later. **Never upload this whole file to either provider.**

## 4. Deploy and initialize the Solana program

This step sends public Devnet transactions. Run it only when you intend to create the deployment. The [build script](program/clock-out/build.rs) embeds the program and admin public keys at compile time. Check that they match `.env` before deploying.

```bash
export CLOCK_PROGRAM_ID="$(solana-keygen pubkey "$KEYS/program.json")"
export CLOCK_ADMIN="$(solana-keygen pubkey "$KEYS/admin.json")"
printf 'Program %s\nAdmin %s\n' "$CLOCK_PROGRAM_ID" "$CLOCK_ADMIN"
cargo build-sbf --manifest-path program/clock-out/Cargo.toml --arch v3 -j 1
ls -lh target/deploy/clock_out.so
```

Stop on any failed build. Devnet requires SBPF v3 or later for new deployments and upgrades under [SIMD-0500](https://github.com/solana-foundation/solana-improvement-documents/blob/main/proposals/0500-disable-deployment-of-sbpf-v0-v1-v2.md). Use the explicit program keypair below instead of the generated keypair beside the binary. Check the [Solana deployment guide](https://solana.com/docs/programs/deploying) for fee and funding details.

```bash
solana program deploy --url devnet \
  --keypair "$KEYS/admin.json" \
  --upgrade-authority "$KEYS/admin.json" \
  --program-id "$KEYS/program.json" \
  target/deploy/clock_out.so &&
solana program show --url devnet "$CLOCK_PROGRAM_ID"
```

Confirm the program ID and upgrade authority. Once the deployment is finalized, run this **once** from the root.

```bash
npm run clock -- initialize
```

[The initializer](server/duel/operator.mjs) creates the zero-decimal classic SPL mint and the config account in one transaction. It registers the referee as mint authority and authorized reporter. Do not pre-create the mint. Save the public signature. If confirmation is uncertain, check the configuration before retrying.

### Verify the configuration without signing

For an existing deployment, set the program and mint addresses and local referee path in `.env` first. This check reads Devnet, checks the pinned MagicBlock validator, and prints only public information. Run it from a clean shell if you have conflicting exported variables.

```bash
node --env-file=.env --input-type=module <<'JS'
import { network, checkER } from './program/client/chain.js';
import { settings, secret } from './server/duel/worker.mjs';
const c = await network(settings());
if (!secret('CLOCK_REFEREE_KEY').publicKey.equals(c.referee)) {
  throw Error('This keypair does not match the registered referee');
}
console.log('Registered referee', c.referee.toBase58());
await checkER();
console.log('MagicBlock validator matches');
JS
```

Stop on a mismatch. The [chain client](program/client/chain.js) checks the Devnet genesis, executable program, configuration, mint and authority. Generating another referee key cannot change an existing registration.

Optionally rehearse with the room service stopped. These commands submit test transactions. Run one at a time and save each escrow address. The timeout case intentionally takes about ten minutes.

```bash
npm run clock -- rehearse win
npm run clock -- rehearse draw
npm run clock -- rehearse forfeit
npm run clock -- rehearse timeout
```

## 5. Publish the frontend on Cloudflare Pages

Create the frontend first so you have the exact production origin for Render. Follow [Pages Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/) and select the repository and deployment branch.

| Setting | Value |
| --- | --- |
| Framework preset | None |
| Root directory | Leave blank, using the repository root |
| Build command | `npm run build` |
| Output directory | `dist` |
| Production environment variable | `NODE_VERSION=24` ([build image settings](https://developers.cloudflare.com/pages/configuration/build-image/)) |

Deploy and record the actual production origin, such as `https://clock-out.pages.dev`. Use the stable URL you plan to open, without a trailing slash, path or query. A custom domain and a Pages preview URL have different origins.

At this point practice works at `https://clock-out.pages.dev/?practice`. The wallet lobby needs step 7. The default production build uses live 3D fighters and excludes sprite atlases. Only the optional `npm run build:sprites` build uses fallback drawings for unpublished clips. Keep Chromium, Playwright, screenshots, browser benchmarks and sprite baking out of deployment scripts.

## 6. Deploy the room on Render

Create **New → Web Service** from the same repository. Use the [Docker runtime](https://render.com/docs/docker).

| Setting | Value |
| --- | --- |
| Name | `clock-out-server` or another available name |
| Branch | The reviewed deployment branch |
| Region | Choose one near the players and measure latency to the pinned US MagicBlock endpoint |
| Runtime | Docker |
| Root directory | Leave blank |
| Dockerfile path | `./server/Dockerfile` |
| Docker build context | `.` |
| Docker command | Leave blank to use the Dockerfile CMD |
| Instance | Free for a disposable Devnet demo, one instance |
| Auto-deploy | Manual during matches |
| Health check path | Leave blank for the default port check. The app has no `GET /health` route. |

### Render environment variables

Enter the following under **Environment**. Replace each example with the actual value. Render supplies `PORT` and the Docker command sets `CLOCK_BIND`.

```dotenv
NODE_ENV=production
CLOCK_RENDER_PROXY=1
CLOCK_ORIGIN=https://clock-out.pages.dev
VITE_CLOCK_PROGRAM=PROGRAM_PUBLIC_ADDRESS
VITE_CLOCK_MINT=MINT_PUBLIC_ADDRESS
CLOCK_REFEREE_KEY=/etc/secrets/referee.json
```

### Render secret file

1. Under **Environment → Secret Files**, choose **Add file**. If the creation form lacks this option, save the service, add the file and redeploy. Startup fails until the file exists.
2. Set the filename to exactly `referee.json`.
3. Open the local file referenced by `CLOCK_REFEREE_KEY` in your private editor. Paste its full JSON array directly into **Contents**. Do not paste it into a chat, terminal command, build argument or ordinary environment variable.
4. Save and deploy. Render mounts the [secret file](https://render.com/docs/configure-environment-variables) at `/etc/secrets/referee.json`. The worker rejects paths inside the checkout.
5. Confirm the service stays running. Copy its assigned HTTPS origin, for example `https://clock-out-server.onrender.com`.

The server needs **only the referee private key**. Keep program, admin, mint, player and recovery keypairs off Render. Keep all private material off Pages. The public program and mint addresses are required on both services.

**Free-tier limitation.** [Render Free](https://render.com/docs/free) can spin down after 15 idle minutes. A restart, spin-down or redeploy can discard `/app/.clock/`, including pending reports, watches, transaction attempts and faucet limits. A running fight also lives in memory. Record match addresses outside Render. For durable reconciliation, use one paid instance with a persistent disk mounted at `/app/.clock` and confirm the container's `node` user can write there. Persistent storage cannot reconstruct a live fight.

## 7. Connect Cloudflare Pages to Render

Open the Pages project's production environment settings. Keep `NODE_VERSION=24` and add these **public** values.

```dotenv
VITE_CLOCK_PROGRAM=PROGRAM_PUBLIC_ADDRESS
VITE_CLOCK_MINT=MINT_PUBLIC_ADDRESS
VITE_CLOCK_SERVER=https://clock-out-server.onrender.com
VITE_CLOCK_FORCE_WS=1
```

Rebuild and redeploy Pages. Vite embeds these settings at build time. Supply the Render HTTPS origin only. The client derives `/api` and `wss://…/room`. The two URLs point in opposite directions.

| Setting | Points to |
| --- | --- |
| Render `CLOCK_ORIGIN` | The Cloudflare game site the player opens |
| Pages `VITE_CLOCK_SERVER` | The Render service |

## 8. Check the live deployment

First make a sign-in challenge request. This exercises the public proxy, the origin check, the Rust-to-Node connection and the initialized worker. It uses a public player address and requires no signature or transaction. Replace both URLs. If you skipped CLI rehearsal keys, substitute a disposable player's public address for `PLAYER`.

```bash
SITE=https://clock-out.pages.dev
ROOM=https://clock-out-server.onrender.com
PLAYER="$(solana-keygen pubkey "$HOME/.config/clock-out/devnet/host.json")"
curl --fail-with-body --max-time 120 "$ROOM/api" \
  -H "Origin: $SITE" -H 'Content-Type: application/json' \
  --data "{\"method\":\"challenge\",\"wallet\":\"$PLAYER\"}"
```

Expect JSON containing `nonce` and a `message` starting with `Clock Out sign in` and the correct site origin. An HTTP 200 with an `error` field is a failure. Do not sign the curl response. A sleeping service can take time to start.

**Manual gameplay check for the operator**

1. Open the production Pages URL in two separate browser profiles using distinct test wallets on Devnet. Each needs Devnet SOL and support for message and transaction signing.
2. Connect and verify the sign-in origin. Claim 100 free CLOCK on each wallet. The faucet limits a wallet to one claim per hour while its ledger persists.
3. Have the host lock 10 CLOCK. Save the full escrow address and invite link. Join with the second wallet within 120 seconds and lock its 10 CLOCK.
4. Ready both players. Confirm the room connects over WSS and both see the same score. Finish a match and wait for the **finalized Solana transfer**. An ER score alone does not prove payout.
5. Verify the escrow from the operator machine. With fresh 100-token balances, a decisive result should leave 110 and 90 CLOCK. A fully refunded draw should leave 100 each. Check a cancellation or refund separately.

```bash
MATCH=FULL_ESCROW_ADDRESS
npm run clock -- verify "$MATCH"
```

## 9. Updates and recovery

- Finish active matches before a deploy. Keep a single room worker for this configuration. Rebuild Pages after changing public variables. If the site domain changes, update Render's `CLOCK_ORIGIN` too.
- For normal frontend or server updates, reuse the program, mint and registered referee. Do not rerun initialization. If the referee key is lost or exposed, stop the service. Replacing the secret with a fresh key will fail the on-chain identity check. This version has no in-place rotation command.
- If a room fails, keep the invite and escrow address. Reopen the invite or history and use the available settle or refund action. After funding, unresolved pots become refundable at the on-chain ten-minute deadline. An expired open invite can also be refunded.
- For independent recovery, set `CLOCK_PAYER_KEY` in the local `.env` to a funded Devnet payer's absolute key path. Verify first. Run `recover` only when you intend to submit a settlement or refund. The host can cancel an unjoined match before expiry using its own key as payer.

```bash
MATCH=FULL_ESCROW_ADDRESS
npm run clock -- verify "$MATCH"
npm run clock -- recover "$MATCH"
npm run clock -- verify "$MATCH"
```

| Symptom | Check |
| --- | --- |
| Public bind fails immediately | Confirm step 2 is in the deployed commit, `CLOCK_RENDER_PROXY=1`, HTTPS site origin, and no app TLS variables. |
| `Incorrect referee` | Compare the public key of the uploaded file with the registered referee from step 4. Restore the original signer. |
| Missing or invalid key file | Check the exact filename, runtime path, JSON array and file access. Never log the contents. |
| `Unexpected Clock Out account or network` | Check Devnet, finalized deployment, program and mint addresses, config, and the pinned ER validator. |
| HTTP 403 or sign-in origin mismatch | Match the actual browser origin exactly, including the scheme. Check production versus preview domains. |
| HTTP 404 at the Render root | Test the POST challenge on `/api`. Render serves the room and API. Pages serves the website. |
| Practice works but the lobby targets localhost | Set all four production Vite values in Pages and rebuild. |
| Room fails to connect | Verify the transport edit and WS flag reached the frontend build. Check Render logs for worker exits or RPC failures. |
| Server restarts or settlement stalls | Check the referee's Devnet SOL, RPC availability, stored match address and finalized state before choosing recovery. |

The repository's [root guide](README.md#clock-out-1v1) covers game rules and the referee trust model. The [server](server/README.md), [frontend](frontend/README.md) and [program](program/README.md) guides describe the individual components.
