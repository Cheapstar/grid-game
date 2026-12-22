# Clock Out Solana program

[clock-out](clock-out/) is the Anchor escrow program in the root Cargo workspace. [client/chain.js](client/chain.js) provides the shared JavaScript account and instruction helpers for the browser, referee and integration tests. The [server](../server/) owns signing and settlement orchestration.

## Local checks

Use Node 24, npm, Rust with Cargo and Solana's `cargo-build-sbf`. Run from the repository root.

```bash
npm ci
cargo check --locked -j 1 --manifest-path program/clock-out/Cargo.toml
npm run test:escrow
```

The [test builder](../tests/build-escrow.mjs) supplies disposable identities and writes the SBF binary to `target/local-test/clock_out.so`. The [LiteSVM tests](../tests/escrow.mjs) exercise the compiled program locally with a simulated delegation boundary. These checks do not deploy or require funded wallets.

## Program identity

[build.rs](clock-out/build.rs) reads `CLOCK_PROGRAM_ID` and `CLOCK_ADMIN` at compile time. Default placeholders are for local compilation. A deployment requires separately authorized identities and a matching client configuration. See the [devnet procedure](../README.md#separate-devnet-setup). Keep signing material outside version control.
