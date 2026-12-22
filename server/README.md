# Clock Out room server

The Rust transport launches a Node service for authoritative duels. Use the repository root as the working directory so Cargo, Node, the environment file and runtime paths resolve together.

| Component | Responsibility |
| --- | --- |
| [src/main.rs](src/main.rs) | WebTransport and WebSocket transport, connection handling and Node subprocess |
| [launch.mjs](launch.mjs) | Starts Cargo and removes operator-only key settings from the room environment |
| [service.mjs](service.mjs) | Connects transport, sessions and referee operations |
| [room.mjs](room.mjs) | Tickets, inputs and match simulation using the shared [game](../frontend/src/game.js) |
| [duel](duel/) | Referee, persistence, settlement worker and separate operator CLI |

## Local validation

Install Node 24, npm and Rust with Cargo. Run each command from the root.

```bash
npm ci
npm run test:duel
npm run test:transport
cargo check --locked -j 1 -p clock-room
```

The Node tests use temporary state. The transport tests need loopback sockets. Neither requires a public deployment.

## Configured service

For a separately configured devnet environment, follow the [setup guide](../README.md#separate-devnet-setup) and [environment template](../.env.example). Set the allowed origin, bind address, program and mint addresses, and the referee key path. Provide TLS certificate and key paths for direct public hosting. On [Render](../deployment.md#6-deploy-the-room-on-render), enable `CLOCK_RENDER_PROXY=1` and leave both TLS paths unset. Keep key files outside the checkout.

Start the room with `npm run room`. The separate `npm run clock -- …` operator commands can submit transactions. Keep them out of local validation. The [program client](../program/client/chain.js) is shared with the browser.
