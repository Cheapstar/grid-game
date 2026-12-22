# Versus — After Hours | Solana Blitz v11

**18 December 2026 · Design review.** The current build is a local training game. It lacks a qualifying integration. Keep Free Training and add one optional contest called **Night Market**. Two workers secretly bid for three wearable neckties using the moves they already know. One MagicBlock VRF draw sets the stock. Private bids determine who takes each item home.

## What Blitz asks for

| Published guidance | Where grid-game stands |
| --- | --- |
| The [v11 eligibility and judging criteria](https://build.magicblock.app/?stage=blitz) specify a MagicBlock Ephemeral Rollup **or** MagicBlock VRF. Judges consider originality, implementation depth and the use of Solana. | [Dependencies](../package.json) and [startup](../frontend/src/main.js) show a browser game with no wallet, program or MagicBlock requests. Either integration can meet the technical requirement. Privacy is optional. |
| The [organizer’s theme](https://luma.com/9psgd8hp), *Play the Market*, centers on competition and ownership of assets. | The worker, bag and three crates give the contest its setting. Hits reset locally. The missing piece is something the winner can keep, transfer and use. |
| The [submission form](https://build.magicblock.app/?stage=blitz#submit) asks for a wallet, project site, accessible GitHub repo, pitch/demo and Explorer proof. Additional onchain addresses are optional. | Prepare a playable URL and link the actual VRF request and fulfillment, then show a prize transfer. The form checks devnet and mainnet activity. A plain transfer alone does not demonstrate MagicBlock. |

The listing shows **15–22 December 2026**. The indexed listing and static form returned different availability states. I could not verify the exact cutoff or whether the form was accepting entries. Target 21 December for submission.

## How a round plays

1. Two wallets join by invite. The program fixes the participants, rules and available inventory. Three crates light up with different neckties drawn from six colors.
2. Each player assigns Punch (1), Kick (2) and one finisher (3) to different crates. Overtime and Reject are two animations for the same bid. These ranks apply only to the auction. Spend the finisher on the color you need or concede a popular color and try to win both others.
3. Each player locks the whole order once. The rival sees only a ready indicator. When both orders lock, the worker performs the combo against the bag and the three results appear. A higher bid takes that item. Equal bids leave it unsold. Identical orders earn nothing and can replay on the same board.
4. The winner of each lot can equip that color or transfer it. Recheck ownership on transfer and reload. Keep entry free and use test assets on [Solana devnet](https://solana.com/docs/references/clusters). Devnet demonstrates the ownership flow and has no real monetary value.

Example shown with both orders for clarity. The live results screen can omit the rival’s column.

| Crate | Your bid | Rival bid | Award |
| --- | --- | --- | --- |
| Low · Cyan | Punch 1 | Kick 2 | Rival |
| Upper · Gold | Kick 2 | Reject 3 | Rival |
| Right · Violet | Overtime 3 | Punch 1 | You |

## Why secrecy changes the game

If the rival can read your order, they can answer every 1 with 2, every 2 with 3 and every 3 with 1. That guarantees **two items** against every legal order. With independent uniform orders each side averages **one item**. This is a count of items, independent of how much players prefer particular colors.

I enumerated all 36 ordered pairs. Twelve split 2–1 either way, 18 split 1–1 with one unsold, and six leave all three unsold. Those six mirror matches are the main playtest risk. A replay should keep the stock fixed to prevent fishing for a better draw.

I also ran the [60 Hz game controller](../frontend/src/character/controller.js#L232) from spawn, triggering each move when the previous move ended. All six orders worked with both finishers. Each landed three hits in 176 ticks (2.93 s) with Reject or 181 ticks (3.02 s) with Overtime. The [shared 2.8 s recharge](../frontend/src/character/rig.js#L163) blocks immediate consecutive specials. Reproduce the checks with `node docs/check-blitz.mjs`. The [script](check-blitz.mjs) models draws and bids locally and tests playback. It makes no network calls.

## What to build

### Public draw on Solana

Reserve inventory before requesting randomness. For a demo, fund one room at a time with one unit of each of six approved zero-decimal [SPL mints](https://solana.com/docs/tokens). Fix their order and the draw algorithm in the rules. Use one [MagicBlock VRF request](https://docs.magicblock.gg/pages/verifiable-randomness-functions-vrfs/how-to-guide/quickstart) per board. This keeps the [per-request cost](https://docs.magicblock.gg/pages/verifiable-randomness-functions-vrfs/introduction/pricing) and the oracle wait outside combat.

Enumerate the 120 ways to place three distinct colors on the low, upper and right crates in catalog order. Take the first output byte below 240 and reduce it modulo 120. Each board gets two equally likely byte values and every color has a 1-in-6 chance at each crate. If all bytes are rejected, deterministically expand the same output using a versioned hash and counter. Show the draw receipt and selected colors.

Bind the request to a unique room, rules version and program-controlled nonce. Pin the queue, verify the program-scoped callback signer and accept only the matching pending request once. Reject late callbacks after expiry. A reload resumes the same room. A timeout cancels the room and releases its inventory. Follow [VRF best practices](https://docs.magicblock.gg/pages/verifiable-randomness-functions-vrfs/how-to-guide/best-practices) and the [security guide](https://docs.magicblock.gg/pages/verifiable-randomness-functions-vrfs/introduction/security).

### Private choices

A public VRF result is reproducible. Anyone can derive every “secret” made solely from it. If the stock itself should be a surprise, show three categories first and request VRF for the exact variants **after** both bids are irreversible. That delays discovery until fulfillment. It gives no secrecy after the callback.

Put the orders in separate permissioned accounts on a [Private Ephemeral Rollup](https://docs.magicblock.gg/pages/private-ephemeral-rollups-pers/how-to-guide/quickstart), following MagicBlock’s [hidden-move example](https://docs.magicblock.gg/pages/templates/rock-paper-scissors). Delegate empty accounts to the trusted execution environment (TEE), verify its attestation, authenticate each wallet and set [private access](https://docs.magicblock.gg/pages/private-ephemeral-rollups-pers/how-to-guide/access-control) before writing. Send one fixed-size order directly to the private endpoint. Per-strike messages and animation timings could give the order away.

Validate the signer, room, round, deadline and permutation. Refuse edits and duplicate locks. Resolve on the second lock. Return only winners and unsold lots to Solana. Keep raw choices out of public commits, transaction logs, analytics and debug snapshots. Clean up private state on expiry and settlement. Prove this with an opponent and an unrelated wallet, including through any automatic commits. This design trusts the TEE. Wallets and prizes remain public, and results can reveal choices after play.

### Settlement and display

Release each lot once to the recorded winner’s token account after the result commits. Validate its mint and owner. Return unselected and unsold stock. A disconnected player can resume a claim. Keep a per-lot claim flag and test duplicates. Treat a missing second order as an expired round with no award. One person can control both wallets, so cap test stock and avoid cash prizes.

The browser animates the result. [Strike checks](../frontend/src/game.js#L116), [hit counts](../frontend/src/character/controller.js#L297) and [time controls](../frontend/src/main.js#L132) all run locally and cannot authorize a prize. Leave rain, noise and physics local. The [tie material](../frontend/src/character/humanoid3d.js#L75) already uses palette colors. Update its uniforms on equip because [the renderer](../frontend/src/render.js#L198) caches by character ID.

## Delivery order

The smallest solo demo could stop at the draw and let a wallet claim one of the three colors per shift. It shows collection and ownership. The second player gives bid secrecy its purpose.

1. Prove a devnet draw, show its Explorer links, then award and equip one transferable color. Keep wallet code out of the initial training bundle.
2. Add private orders, test unauthorized reads, stale callbacks, disconnects and duplicate claims. If the rollup slips, keep VRF and use salted commitment hashes on Solana. Bind the room, round, wallet and order to a fresh 32-byte random salt. Reveal only after both commit. A missing reveal voids the round. This fallback exposes orders after reveal and allows a player to force cancellation.
3. Record two wallets playing one round. Show the blocked read before lock, the winning strike, the claim and a transfer that moves the wearable to the other worker. Submission proof should match the features actually deployed.
