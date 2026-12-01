# The Velvet Abyss · Rewired v1

A fictional-chip casino roguelike in a 1999 browser shell. The Satin Wire lobby leads to ten rooms. Pay eight ransoms before running out of turns or affordable wagers.

## Play and build

From this directory, run `npm ci`, `npm test`, then `npm run build`. Open `dist/Velvet-Abyss-Rewired-v1.html` directly in a current browser. Three.js, the art, CSS, audio synthesis, and the rules are bundled in that file. Desktop users can reach all ten rooms from the rail. On a phone, use Directory. The game saves to this browser after each decision. File-origin storage behavior varies across browsers.

## How a turn works

1. The run engine checks phase, balance, available turns, stake, and table choice. A valid wager gets one receipt ID and consumes its stake and turn once.
2. The rules module advances a saved xorshift generator. An interactive game holds its pending decision on the run. Blackjack, Hi-Lo, Crash, Mines and the footage feature can all resume from that state.
3. Settlement returns the recovered stake, then applies ordered relics, the armed consumable and the floor modifier to profit. Contract and route-diversity awards are separately itemized. The receipt records the final bank change and remaining turns.
4. Three.js presents the result using one renderer, a shared material palette and scene-specific geometry. Animation has no access to the rules generator. Quick reels and reduced motion affect presentation. The HTML controls and results remain available without WebGL.
5. A paid floor transfer opens the Black Market. After the eighth ransom the dispatcher closes the run with a victory report.

## Intentional changes from V15

| Mechanic | Rewired decision |
| --- | --- |
| Save and source | Separate modular source, a standalone bundle, and a new save key. V15 remains independently playable. |
| Slot cabinet | Reelity Check uses 25 explicit lines and an original symbol set. Line inspection and settlement read the same line definitions. Film scatters offer a bank-or-decrypt choice in place of the previous free-spin sequence. |
| Floor economy | Start with 5,000 chips and 12 turns. The first ransom is 6,500, subsequent ransoms increase by 1,400. The reserve is 1,500 until the final floor. Each successful transfer issues the next floor float. |
| Run equipment | This first edition uses three stackable, reorderable relic types, two consumables, and three optional contracts. The V15 cartridge, meter and expanded relic catalogs are outside this iteration. |
| Blackjack and roulette | Hit/stand blackjack and single-zero colour/zero roulette form the initial rule sets. Split hands, insurance, double-down and the full roulette betting layout are omitted in v1. Roulette is available from the first floor. |
| Other tables | Crash advances on a player command. Hi-Lo posts a single prediction. Mines uses 16 tiles with three hazards. Signal Sic Bo and Ghost Baccarat retain the three bet choices and the baccarat third-card tableau. |
| Bonus progression | The footage decision is built into the new slot. The three-table variety reward and floor contracts give a run objectives beyond the slot. Completing a contract unlocks a rebuilt Glitch Circuit. Players may bank a chip pot or risk it for up to three seeded dice hops. |

## Source guide

- `src/rules.mjs` owns random draws, slot lines and pay values, table setup, and player decisions.
- `src/run.mjs` owns money, turns, settlement, contracts, shops, and the save schema.
- `src/scene.mjs` owns the procedural atrium, slot symbols, cards, dice, wheels, and pegboard.
- `src/app.mjs` connects the browser shell, save/load, input, synthesized audio and accessible HTML controls.
- `qa/check.mjs` contains repeatable rules checks and two seeded balance simulations. `qa/browser.py` is an optional Playwright smoke test for the desktop and mobile layouts.

## Verification and balance

At 100 chips per spin, 100,000 seeded spins produced a 100.61% base return with every footage award banked. 68.67% of spins hit at least one line and 6,403 triggered footage. This measures the fictional run economy before relics and floor effects. It is a sample, not an exact theoretical expectation.

In 2,000 seeded runs, a fixed strategy rotated Sic Bo, Wheel and Baccarat, bought Prism when affordable and transferred as soon as eligible. It cleared the first floor in 1,014 runs and finished all eight in 270. These figures describe that strategy only. Human testing should focus on whether floor transfers feel earned and whether decrypting footage is a meaningful choice.

## Credits

Three.js 0.180.0 by the Three.js authors, MIT, is distributed through npm and bundled into the playable HTML. The license is embedded in the build and included in `vendor/THREE-LICENSE.txt`. esbuild 0.25.12 by Evan Wallace, MIT, is the build tool. Package versions and integrity hashes are recorded in the lockfile.

The atrium, low-poly bust, architectural meshes, symbol art, table geometry, dice faces, new table thumbnails, writing, and synthesized sounds were created for this iteration. Legacy room thumbnails and the lobby fallback image come from this game's V14/V15 workspace under `dev-workspace/web/`. No third-party game artwork, fonts, sound recordings, or franchise assets are used.
