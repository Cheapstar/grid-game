# Versus — After Hours completion plan

Review of desktop build `c7e48fc` for Solana Blitz v11, **18 December 2026**

**Free Training is playable. Night Market is still a proposal.** Keep training open without a wallet. First, demonstrate a verifiable draw on Solana devnet and let the player equip and transfer a winning necktie. Then add two-player bidding.

## What works today

| Area | Verified in the current build | Current limits |
| --- | --- | --- |
| Stage and movement | The 3D Office Worker runs, jumps, slides, climbs all three crates and drops back down. | Neon Alley is the only arena. Upper floors are scenery. |
| Combat | Punch, high kick, spinning hook follow-up, Overtime and Reject hit the bag. Attacks miss at a distance. | No opponent, health, round timer or match result. Reset clears hits. |
| Controls and physics | Pause, half speed, resize, rig overlay, impact and recovery pass in desktop Chrome. | Other browsers, touch controls and sustained frame rates remain unverified. |
| Market | Local tests cover 120 boards, 36 bid pairings and 12 move sequences. | Wallet connection, onchain play, private rooms and prize claims are missing. |

## What the tests exposed

Punch → Kick → Reject scored three hits at spawn and zero farther up the alley. The shared cooldown blocked a second special. Both behaviors make sense in training. Start each market replay beside the bag with a fresh cooldown. Only the program’s bid comparison decides prizes.

**Passed locally.** `npm run build`, `npm test` and `node docs/check-blitz.mjs`. Vite flagged a 2.88 MB bundle before gzip. Load wallet code only in Night Market.

## The v11 game loop

The [Blitz v11 rules](https://build.magicblock.app/?stage=blitz) require a MagicBlock Ephemeral Rollup (ER) **or** its verifiable random function (VRF). Creativity, technical depth and the use of Solana matter to judging. The [organizer’s theme](https://luma.com/9psgd8hp), *Play the Market*, asks players to compete for assets they can own. For Night Market we propose using both VRF and ER. Bid privacy is our design choice. The original proposal is in `docs/solana-blitz-v11.md`.

### How Night Market plays

1. **Join.** Two distinct wallets enter an invite room. The game reserves six necktie colors and draws three for the low, upper and right crates. Both workers see the same board.
2. **Decide.** Assign Punch (1), Kick (2) and a finisher (3) once each. Overtime and Reject share rank 3. These ranks apply only to bids. Players can edit locally until they lock all three choices together.
3. **Resolve.** Once both orders lock, the higher rank at each crate wins that necktie. Equal ranks leave it unsold. Play the local combo and show the results. If all ranks match, offer a rematch on the same board with a new round number.
4. **Keep or transfer.** Claim the prize, equip it in Free Training or send it to another wallet. Use free entry and [Solana devnet](https://solana.com/docs/references/clusters) test assets with no monetary value.

### One round from the player’s perspective

| Crate and color | Your move | Rival move | Award |
| --- | --- | --- | --- |
| Low, cyan | Punch (1) | Kick (2) | Rival |
| Upper, gold | Kick (2) | Punch (1) | You |
| Right, violet | Reject (3) | Overtime (3) | Unsold |

Here you trade away cyan to win gold. The rival column is for this example only. During play, show whether the rival is ready, then the winner of each crate. Give the winner an **Equip gold** button that returns them to the alley.

### Why the bids need privacy

A player who sees the rival’s order can beat ranks 1 and 2 with 2 and 3, then spend 1 on the remaining crate. This wins **two items every time**. When players pick independently and uniformly, each averages one. Of 36 pairings, 12 split the prizes 2–1, 18 award one each and six award nothing. Test the rematch with players who win nothing.

## How VRF and the rollup work together

**Solana holds inventory and final awards.** VRF selects the stock. The private rollup compares hidden orders. Three.js and Rapier continue to animate locally at the existing 60 Hz simulation rate.

### 1. Reserve stock and draw on Solana

Start with one room at a time. Fund its vault with one unit from each of six approved zero-decimal [SPL token mints](https://solana.com/docs/tokens). Record the players, ordered catalog, rules version, deadline and unique room ID. Refuse a draw if any stock is missing.

Make one [MagicBlock VRF request](https://docs.magicblock.gg/pages/verifiable-randomness-functions-vrfs/how-to-guide/quickstart) per board on Solana. Pin the expected queue. Bind the request to this room, rules version and a program-controlled nonce. The [callback checks](https://docs.magicblock.gg/pages/verifiable-randomness-functions-vrfs/how-to-guide/best-practices) must verify the program-specific signer and matching pending request. Accept one timely response. A reload resumes the original draw.

There are 6 × 5 × 4 = 120 ordered boards. In a fixed enumeration, take the first output byte below 240 and reduce it modulo 120. Each index has two possible byte values. If every byte is rejected, expand the same output with a versioned hash and counter. Publish the result and draw receipt so anyone can reproduce the board.

### 2. Lock and compare orders on a private ER

An [Ephemeral Rollup](https://docs.magicblock.gg/pages/templates/counter) temporarily runs updates to delegated Solana accounts. Use a [Private Ephemeral Rollup (PER)](https://docs.magicblock.gg/pages/private-ephemeral-rollups-pers/how-to-guide/quickstart) so both players can see readiness without exposing either order.

Keep the vault on Solana. Delegate empty bidding and order accounts to a trusted execution environment (TEE). Verify its attestation, authenticate each wallet and configure [private access](https://docs.magicblock.gg/pages/private-ephemeral-rollups-pers/how-to-guide/access-control) before accepting orders. Each wallet sends one fixed-size order directly to the private endpoint. The program checks membership, the fixed board, room, round, deadline and unique ranks 1–3. The second valid lock triggers comparison inside the TEE.

### 3. Settle once and update the worker

Follow the [sealed-bid example](https://docs.magicblock.gg/pages/templates/sealed-bid-auction) for cleanup and settlement. Publish only the room, round and lot outcomes. Clear the orders, commit the results and return control of the accounts to Solana.

After Solana confirms the result, check the claimant against the recorded winner and verify the token mint and destination owner. Transfer each prize and mark it claimed atomically. Return unselected and unsold stock once the match ends. Keep stock reserved during a rematch. Refresh the equipped tie on transfer, wallet change and reload.

**Devnet acceptance test.** Recompute the crate colors from the public draw receipt. Check that changing browser time, hit counts or playback speed leaves the awards unchanged. Reconcile every unit in the vault with an award, a pending claim or returned stock.

## Privacy and failure tests

**Privacy target.** Your rival cannot read your order while choosing theirs. This relies on the attested TEE and the program’s permissions. Wallet activity stays public. A player may infer choices from the final awards. The public random draw provides fairness for stock selection and cannot hide bids.

| Information | Who can see it | Required control |
| --- | --- | --- |
| Wallets, room, colors and draw receipt | Public on Solana | Keep ranks and private payloads out of public accounts. |
| Draft and submitted order | Draft stays on the player’s device. The authorized player and game logic inside the TEE can access the locked order. | One private account per player. Set `is_private` to true and restrict membership. Give the rival only a ready indicator. |
| Results and ownership | Public after settlement | Show the winner or unsold status per crate. Publish no raw orders, wallet secrets or session tokens. |

### Checks that block the full release

- **Prove secrecy first.** Lock A’s order. B and a third wallet must learn no ranks from queries, subscriptions, transaction messages, logs or balance changes. Verify A can still read the order. Inspect automatic commits, cleanup, analytics, browser snapshots and replay data for leaks.
- **Check resolution.** Compare all 36 bid pairs with the offline model. Reject duplicate ranks, a second lock, the wrong wallet, an old round, a late callback and a second claim. Each invalid attempt must leave the board, awards and prize balances unchanged.
- **Recover safely.** Use a program deadline independent of local pause or half speed. On draw timeout, cancel and release stock. If either order is missing at expiry, void the round, clear private state and release stock. A disconnect after resolution must resume the same result and any unclaimed prize. Keep claims pending while settlement is uncertain.
- **Protect training.** A refused signature, wrong network, unavailable rollup or failed attestation must leave Free Training usable. Disable private play on a failed privacy check. Never resend an order to a public endpoint.

**Remaining risk.** One person can control both wallets. Keep inventory capped and rewards cosmetic. An invite code limits entry, but wallets remain identifiable onchain.

## Delivery order and completion criteria

The [submission portal](https://build.magicblock.app/?stage=blitz#submit) lists **15–22 December 2026**. The exact cutoff and live form status remain unconfirmed. Check access immediately. Aim for **21 December**. These checkpoints assume the client and program work can proceed in parallel.

| Target and lead | Work to complete | Evidence to move forward |
| --- | --- | --- |
| 18 Dec, game client | Add a mode selector, wallet connection, room states and labeled crate choices. Keep training independent. | Start training without a wallet. Validate all six possible orders in a local practice room. |
| 19 Dec, Solana program | Reserve inventory, run the VRF draw and deliver a one-player claim and equip flow on devnet. | Reproduce a board from Explorer. Transfer one color and verify the new owner can equip it. |
| 20 Dec, program and client | Add private locks, resolution, timeout, reconnect and settlement. | Two wallets finish a round. All privacy and failure checks pass. |
| 21 Dec, QA and release | Test the hosted build, record the demo and prepare the entry. | A fresh browser can play. The repo, pitch, demo and integration proof open for reviewers. |

**First dependency.** Check the devnet VRF queue and private endpoint on 18 December. Deploy a minimal program and test access with two wallets before building the bidding screen. A local mock can help test the interface. It cannot prove privacy.

**Fallback decision.** If the privacy tests fail, ship the solo draw only if the devnet checks pass. One wallet chooses one of three colors per board. Return the rest to the vault. Label this a solo collection demo. Without a working ER or VRF integration the local prototype falls short of the listed requirement.

### Submission checklist

- **Entry.** Prepare the submitter’s name, email, country, role and wallet. Include the project name, description, category, playable URL, accessible GitHub repo and pitch/demo link.
- **Proof.** Include Explorer links for the MagicBlock request and fulfillment or delegation. An ordinary transfer alone cannot demonstrate the integration. Supply program or app wallet addresses if available.
- **Demo.** Record a two-wallet match, the public draw, a blocked third-party read before resolution, settlement, a duplicate claim refusal and the tie changing owners. For the solo fallback, show only the draw, claim, equip and transfer.

## Finishing the desktop game

The original brief in `concept/Concept.md` calls for a single-player animation and parkour demo. The build already lets a player try those moves. For a finished desktop release, give the player a short challenge they can complete without a wallet and a reason to replay it. This is proposed scope beyond the Blitz entry.

### A complete solo shift

1. **Learn the route.** Start beside the bag. Ask the player to vault onto the low and upper crates, then drop back down. Show a key and a clickable action for the next step.
2. **Complete the combo.** Guide the worker back into range. Count a punch, high kick, spinning follow-up and either special on contact. Explain a miss and keep progress when the player needs to reposition.
3. **Finish and retry.** Show the steps completed, hits and elapsed time. Offer Retry and Free Training. A retry resets the drill, cooldown, timer and pose. It leaves owned cosmetics intact.

### Where to make the changes

| Work | Starting point | Acceptance check |
| --- | --- | --- |
| Modes and progress | Add mode selection in `frontend/src/main.js`. Read hits and landings through `frontend/src/game.js`. | Keyboard and button users can complete, pause, resume and retry without connecting a wallet. |
| Movement and art | Compare the run, kicks, punch and 3D worker with the studies in `concept/`. | Check both facings at full and half speed. Look for foot sliding, clipped silhouettes and a mismatch between impact and contact. |
| Wearable rewards | Update the tie and shadow colors in `frontend/src/character/humanoid3d.js`. `frontend/src/render.js` caches the worker by character ID. | Equip without reloading. After a transfer, the sender loses access and the recipient can equip the color. |
| Desktop release | Extend `tests/browser.mjs` and `tests/motion.mjs`. Test the hosted game on a second desktop. | Repeat at 1280 × 720 and 1440 × 900. Record load time and frame pacing. Check audio, focus, resizing and loss of network access. |

**Release decision.** Ship when a new player can finish a shift unaided, retry it and enter Free Training with the market offline. Treat AI opponents, live combat, extra characters and mobile support as separate decisions. Keep assets on devnet pending a security and economy review.
