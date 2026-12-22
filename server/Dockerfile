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
