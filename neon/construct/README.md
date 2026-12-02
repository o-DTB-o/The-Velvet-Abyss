# The Construct

Build with `python neon/build.py`. Open the result and choose **The Construct** from the Casino Floor. Features cost fictional chips. The engine and UI are separate. Render frames carry the board, evaluated wins, remaining spins and conversion state, and game input stays locked until the animation settles or the player selects **Show result**.

To build with Feature Buys disabled, run `python neon/build.py --disable-construct-buys --output Neon-No-Feature-Buys.html`. This build flag hides the menu and guards the transaction path. It is a product control, not a statement of legal compliance.

## Math

- `engine.js` holds the symbol pays, per-reel virtual weighted stops and evaluators. Each cell samples its reel's weighted stops independently. Base Hardlines use a separate one-per-reel draw on the first drop, which makes the natural trigger odds calculable. A natural trigger is 1 in 328, and Overclock is about 1 in 55.16, or 5.95× as frequent per round. Echo Ban on floor seven suppresses bonus triggers.
- The prototype pays the longest contiguous match per symbol. An all-wild path does not pay on its own. Within the matching reels, full-reel Override multipliers sum. Winning wilds purge with the rest of the cascade. An expanded reel outside the win keeps the multiplier it earned during the nudge.
- Caches share one reveal for the spin. When a reel runs out of space, excess clones are dropped. An Override takes priority on its own reel. A conversion round with an Anomaly win increments the Anomaly multiplier instead of the meter, including when other symbols also pay.
- The cap applies across the base round and all awarded spins. A trigger on the cap-reaching drop does not start a bonus. The Velvet Abyss ledger can apply relics and curses to the engine's raw payout, but the credited payout is also capped.
- `simulation.json` records 1.4 million rounds per profile and Overclock, plus 75,000 purchases for each tier. Run `node neon/construct/simulate.cjs 1400000 75000` to repeat it. RTP labels are tuning targets. The default sample was 92.62% (62.53% base and 30.09% bonus), with a 24.78% paid base hit rate and an approximate 4.41-point 95% sampling interval half-width. The alternate profiles are unverified targets and their sampled estimates overlap. The upper two buy tiers averaged more than their price in this simulation, so they need separate balancing before economy sign-off.
- `check.cjs` tests ways, additive factors, real expansion and nudge frames, bonus Cache placement, conversion progress and an exact forced cap. The random sample did not establish a natural cap frequency.

## Presentation

The six portraits and bunker art were made for this slot. **Caretaker**, **Seer** and the **Hardline** handset replace the more directly referential terms in the brief. The animated cabinet uses CSS, with procedural audio through Velvet Abyss's Web Audio controls.

Each recorded frame carries tile identities and reel-relative movement. The cabinet retains surviving nodes and drops replacement tiles from above. Run `python neon/construct/tumble_test.py` with Playwright and `CHROMIUM_BIN` set to check matching settlement across playback modes.
