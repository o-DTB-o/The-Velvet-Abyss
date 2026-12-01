# The Velvet Abyss · Neon Edition

Run `python neon/build.py` from the repository and open `neon/Velvet-Abyss-Neon-Edition.html`. The output embeds the artwork and existing game code without a network dependency. It uses the V15 browser save format and key. Rewired v1 has its own save key.

The presentation layer mirrors the supplied reference sheets with a violet Navigator window, compact run HUD, relics and consumables, an illustrated casino floor, specialist playfields, and a docked Abyss Log. The art combines an original generated illustration and custom reel sprites. The reel art retains the original symbol indices. The paytable, wins, timers, bonuses and run settlement all use the V15 engines.

The casino includes all ten rooms, including the two Satin Wire tables. V15 has the 5×5 slot, 25 paylines, its three-crate armory and bonus wheel, 5×5 Mines, Hi-Lo streaks, timed Crash, selectable Plinko rows and risk, blackjack insurance and splitting, and the unlockable roulette grid.

The optional Playwright scripts `smoke.py` and `rounds.py` exercise the browser interface. Set `CHROMIUM_BIN` if using a locally supplied Chromium executable.

## Casino floor interface

The floor owns persistent navigation, the run HUD and the Abyss Log. Switching rooms changes the play surface. Each table receives its own rules, a round receipt and controls in the same part of the page. Expand table gives the play surface more space. The Preferences window stores trim, slot cabinet accents, card backs, text size, CRT intensity, transitions, chiptune and table sound independently of the run. Quick reels changes the duration of paid spins. Bonus timing continues to follow the existing sequence.

Design references used for this pass

- [Hacksaw Gaming’s Wanted Dead or a Wild](https://www.hacksawgaming.com/games/wanted-dead-or-a-wild) for the visual hierarchy of a five-reel cabinet and a distinct bonus phase.
- [Stake Plinko](https://stake.com/casino/games/plinko), [Mines](https://stake.com/casino/games/mines), [Crash](https://stake.com/casino/games/crash), [Hi-Lo](https://stake.com/casino/games/hilo) and [Wheel](https://stake.com/casino/games/wheel) for board layout, upfront controls, and visible results.
- [Evolution First Person Blackjack](https://games.evolution.com/first-person/first-person-blackjack/), [Roulette](https://games.evolution.com/first-person/first-person-roulette/), [Baccarat](https://games.evolution.com/first-person/first-person-baccarat/) and [Super Sic Bo](https://games.evolution.com/live-casino/live-baccarat/super-sic-bo/) for chip and bet placement, card and dice reveals, and previous outcomes.

These references informed presentation and interaction. The source uses Velvet Abyss artwork and the original fictional-chip rules, including the wheel’s run rewards and the roulette VIP unlock.
