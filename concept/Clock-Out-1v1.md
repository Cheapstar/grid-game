# Clock Out | 1v1 winner-takes-all demo

## Agent kickoff

Implement this plan in the existing game. Read the repository instructions, README, latest progress and current diff first. This document supersedes the earlier online team roadmap for this milestone. Preserve local training and user changes. Work gate by gate and record tests, actual devnet identifiers and pending checks in the progress record. Begin with the escrow and outcome lifecycle. Do not stop after scaffolding. Keep secrets out of source, logs and browser bundles.

**Definition of done** — Two distinct wallets in separate browsers each lock 10 free CLOCK test tokens. They play one authoritative duel. A winning wallet receives 20 CLOCK, a net gain of 10. The platform receives zero. Both browsers can independently verify the same final payout transaction after a reload. A draw or expired unsettled match returns each deposit. No operator intervention should be required to unlock an expired pot.

Devnet only. Use a dedicated classic SPL test mint, zero decimals, no redemption, no real assets. Reject wrong cluster, program or mint. Display “Devnet • Test tokens only” throughout. No mainnet configuration, deposits of SOL, real prizes, exchange, yield, fees on the pot, second currency or cash-out. Network fees and account rent are separate from the pot. This is escrow, not validator staking.

## 1 / Player journey

| Screen | What the player sees and does | Exit condition |
|---|---|---|
| Start | Full-screen office at 5:59 PM, Clock Out title and one primary Connect Wallet button. Offer a small practice link. | Wallet connected and server verifies a fresh signed challenge. Reuse a valid session on reload. |
| Lock stake | Wallet balance, free test-token faucet, stake 10 CLOCK, opponent 10, winner receives 20, refund deadline and disconnect rules. Primary action Lock 10 CLOCK. | Wallet approves an exact transfer into the named match vault. Reject insufficient funds and show how to recover. |
| Waiting | Show match code, copy invite link, locked amount, opponent status, countdown and Cancel & refund. | Second wallet funds the same match. No extra acceptance from host. |
| Ready | Show both deposits and resolving ER connection. Host is Developer, guest is CEO. Both press Ready in game. | Both sessions live, deposits finalized, delegated state readable and start acknowledged. |
| Fight | Brief overtime message, countdown, HP, timer, score and small pot indicator. | First to 3 KOs or higher score after 90 seconds. No wallet prompts in combat. |
| Result | Winner, score, gross payout, net token change and status. Show ER result, returning to Solana, paid or refunded as separate states. | Verify finalized base payout or refund. Link the signature and match account. Rematch creates a fresh match with fresh consent. |

Use a single fixed amount initially. Opening an invite lands on the same stake screen with the existing match ID after wallet connection. Show the actual amount read from the chain. Never auto-sign. No random queue is necessary for the first two-player demo. A small server-funded faucet sends free devnet CLOCK to the authenticated wallet. Rate-limit requests. Document devnet SOL needed for signing fees and rent, or explicitly sponsor them. Wallet changes invalidate the current session and reload that wallet's open matches.

## 2 / Architecture

- **Browser** — reuse Vite and Three.js. Keep existing bindings and renderer. Send input intent. Predict local movement, interpolate remote actors and reconcile against authoritative snapshots. Show verified base account balances and subscribed ER score independently of the game socket. Preserve offline sprite tooling. Do not block networking on baking all characters.
- **Rust** — one Tokio service, HTTP lobby and a QUIC/WebTransport endpoint. Browser clients use unreliable datagrams for state and reliable streams for ready, reconnect and terminal signals. Offer WSS with the same codec when UDP is blocked. Use TLS and test the actual host with both TCP and UDP 443. Avoid a raw UDP-only browser endpoint.
- **Simulation** — one owner per room. Start at 60 ticks/s, 30 input batches/s and 20 snapshots/s. Validate session, sequence, movement, cooldowns, reach, hits and props. Never accept damage, scores or a winner from clients. Deduplicate button edges. Do not await RPC in the game loop.
- **MagicBlock** — delegate only the gameplay PDA. The Anchor program on the Ephemeral Rollup accepts ordered referee reports, derives both scores, enforces match phases and determines the winner. Subscribe from both clients. A final HTTP report alone must never authorize a transfer.
- **Solana devnet** — keep the escrow record, vault and token transfers on base. Read the canonical gameplay result only after commit and undelegation. A background worker submits settlement and refunds. Provide a permissionless fallback button if the worker is offline.

**Trust disclosure** — The server is a trusted combat referee. It can misreport hits or disconnects, or withhold settlement until timeout. The program constrains the recipient, amount, sequencing and payout rules. It cannot prove the physical fight was honest. This demo is unsuitable for real-value wagers.

## 3 / Account contract

| Account | Derivation and constraints |
|---|---|
| Config | Program PDA with approved mint, authorized referee and rules version. Snapshot these into each match. No retroactive changes. |
| Escrow | PDA from escrow, host pubkey and unique nonce. Stores host, optional guest, stake units, vault, gameplay key, deadlines, state, refund flags and confirmed outcome. Retain terminal marker to prevent reuse. |
| Vault | Canonical associated token account for the escrow PDA and approved mint. The PDA signs outgoing checked transfers. No server withdrawal authority. |
| Duel | PDA from duel and escrow address. Immutable roster, rules, referee and escrow link. Mutable phase, last sequence, last tick, two scores and outcome. Only this account is delegated. |

Validate seeds, ownership, signers, token program, actual mint and decimals, bound account addresses and destination ATAs on every applicable instruction. Use checked integer arithmetic and transfer_checked. No floats. A third party can send unsolicited tokens to a vault. Account for credited deposits only. Never let a donation alter the prize or block settlement. Leave unsolicited dust out of the game and skip closing nonempty accounts.

### Instruction sequence

1. **create_and_lock** — host signs. Initialize escrow and vault and transfer exactly 10 from host atomically. Set Open with a proposed 120-second join window using the base clock.
2. **join_and_lock** — distinct guest signer, Open and before expiry. Transfer the same stake, freeze both seats and create the bound Duel in the same transaction. Set Funded with a proposed hard resolution deadline 10 minutes after funding. Simultaneous join and cancel must serialize on Escrow. A losing transaction takes no tokens.
3. **cancel_open / expire_open** — host may cancel while Open. After join expiry anyone may trigger return to the host ATA. A funded match cannot be unilaterally cancelled.
4. **delegate_duel** — verify funded state and roster on base and delegate to one approved ER validator. Confirm delegation and ER read. Keep the vault and escrow undelegated. Do not assume the ER can read fresh base-only state. Use the frozen duel fields.
5. **start / report_kos / finish** — referee only. Enforce state transitions and strict next sequence. Batch simultaneous KOs in one tick, no repeated victim or invalid seat. Derive scores from accepted events. At timer expiry compare scores. On tie allow 20 seconds sudden death, then draw if still tied. Validate timing against a tested ER clock or document server timing trust. Terminal results are immutable.
6. **commit and undelegate** — use the pinned current MagicBlock SDK example. Retry by reading status first. Require the expected account back under the original program on base. Verify its binding, roster, rules, referee and terminal state.
7. **resolve** — before the hard deadline, any payer may submit the bound result on base. Validate the canonical returned Duel. Record the outcome in Escrow. For a winner, atomically transfer exactly twice the stake to that seat's canonical ATA and mark Paid. For a draw or verified void mark Refunding. Never accept a caller-supplied winner. Allow ATA recreation by a payer if closed.
8. **expire_funded / refund_seat** — at or after the hard deadline, anyone may move an unresolved Funded escrow to Refunding using only base accounts. This must work even if Duel is stuck on the ER. Refund exactly the original stake once per funded seat to that seat's ATA. Mark Refunded when complete. No later result can override a refund. Paid excludes all refund paths. Never silently extend deadlines.

**Deadline tradeoff** — A result still pending on the ER at the hard deadline is void and refunded, even if a client displayed a provisional victory. State this before signing. Do not start a match with insufficient remaining settlement time. Use the same writable Escrow for timeout and payout so exactly one branch wins.

## 4 / Game and failure behavior

- Authenticate each wallet with a single-use challenge bound to domain, cluster, expiry and nonce. Issue a short-lived room ticket after verifying funded membership. Room codes identify a match, never authorize a seat. Reject duplicate active controllers and stale connection epochs.
- Match starts only after both clients load. Missing player before kickoff means no victory. Use an authenticated void path if available, otherwise the base timeout. Mid-fight give 15 seconds to reconnect. A sole verified disconnect after grace forfeits. Both absent, server crash without recovery or ambiguous infrastructure failure means void. Never treat wallet UI disconnect alone as a combat forfeit.
- Persist ordered ER submissions in a durable outbox. Store match, sequence, status and transaction references. On ambiguous submission read the canonical account before retrying. Resume settlement after restart. Freeze at a potential match-ending event until the accepted score arrives. Never fabricate a payout when RPC is slow.
- Preserve the 0.84 scale, existing contact timing, C throw and Q smash. First prove a network duel on the existing terrace with the Developer's two punches, the CEO's boxing and a shared throwable. Then enable the connected cubicle office, meeting room and restrooms. No paired E teleport online. Roof visibility follows each local player. Keep other maps, team play, faction voting and random incidents out of this milestone.
- Separate financial state from socket state. A browser reload restores escrow status from chain even when the room no longer exists. Surface pending signatures with a retry that checks state first. Show net CLOCK change separately from SOL costs.

## 5 / Agent work order

| Gate | Deliver | Acceptance evidence |
|---|---|---|
| A | Inspect checkout, preserve local changes, pin working SDK and verify current hackathon rules. | Baseline and missing prerequisites recorded. No re-scaffolding or destructive reset. |
| B | Anchor escrow with deterministic program tests. | Two test balances 100/100 become 90/90 with 20 locked, then 110/90 or 90/110 after a win. Draw restores 100/100. |
| C | Devnet ER round trip with scripted referee and actual program. | Both joins, delegation, live KO, terminal ER result, base return and exactly one payout independently verified. Also run timeout with ER unavailable. |
| D | Wallet UI, free faucet, invite, cancel, history and receipt. | Two wallets can fund one match, recover after refresh and verify refunds. |
| E | Rust room, WebTransport and WSS, shared game state. | Two browsers on different networks finish a duel. Only one client can own the mug. A reconnect receives a full snapshot. |
| F | Bind live referee to ER and automatic settlement. | One normal win, a draw, a forfeit and a failed settlement rehearsal. Confirm no duplicate outflow after worker restart. |
| G | Polish one office plus roof and rehearse. | Devnet evidence, README, exact launch commands, environment template, trust disclosure and outstanding limitations. |

### Required negative tests

Reject self-join, third player, wrong mint, substituted vault, forged referee, wrong match result, skipped or duplicate sequence, premature payout, wrong recipient, closed destination without recreation and repeat refunds. Exercise concurrent join/cancel, two settlement callers, deposit after expiry, timeout versus late return, missing ER, unexpected vault donations, stale room tickets and rematch replay. Verify token conservation after every branch. Test refund recovery without the Rust service using a documented client command.

### Local execution limits

Do not run automatic Chromium, Playwright, captures, recordings, browser benchmarks, full npm test or bulk sprite baking in WSL. Inspect scripts before invoking them. Run lightweight browser-free tests serially. Keep manual Windows browser checks or explicit CI separate. Do not print secrets, commit keypairs, alter WSL configuration or spend real assets. Keep paid hosting and public deployment separate from local implementation. Record skipped checks accurately.

### Submission proof

Show two wallets, both transfers into one named vault, live ER updates during a real duel and the final Solana devnet payout. Expose the match PDA and finalized transaction link. Show the refund path in a separate test. Confirm actual event eligibility and judging requirements before submission.

### References for the agent

- [MagicBlock integration examples](https://github.com/magicblock-labs/magicblock-engine-examples)
- [Solana token transfers](https://solana.com/docs/tokens/basics/transfer-tokens)
- [Program-derived addresses](https://solana.com/docs/core/pda)
- [Solana devnet](https://solana.com/docs/references/clusters)
- [WebTransport](https://developer.mozilla.org/en-US/docs/Web/API/WebTransport)
