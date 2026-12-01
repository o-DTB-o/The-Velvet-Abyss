# The Velvet Abyss · Neon Edition

Run `python neon/build.py` from the repository and open `neon/Velvet-Abyss-Neon-Edition.html`. The output embeds the artwork and existing game code without a network dependency. It uses the V15 browser save format and key. Rewired v1 has its own save key.

The presentation layer mirrors the supplied reference sheets with a violet Navigator window, compact run HUD, relics and consumables, an illustrated casino floor, specialist playfields, and a docked Abyss Log. The art combines an original generated illustration and custom reel sprites. The reel art retains the original symbol indices. The paytable, wins, timers, bonuses and run settlement all use the V15 engines.

The casino includes all ten rooms, including the two Satin Wire tables. V15 has the 5×5 slot, 25 paylines, its three-crate armory and bonus wheel, 5×5 Mines, Hi-Lo streaks, timed Crash, selectable Plinko rows and risk, blackjack insurance and splitting, and the unlockable roulette grid.

The optional Playwright scripts `smoke.py` and `rounds.py` exercise the browser interface. Set `CHROMIUM_BIN` if using a locally supplied Chromium executable.
