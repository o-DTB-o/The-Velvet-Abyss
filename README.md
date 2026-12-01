# The Velvet Abyss

**V15 · The Satin Wire** brings the Mirage Exchange casino to the original 1990s browser shell. Open `The Velvet Abyss.html` in a modern browser to play. The two new tables, Signal Sic Bo and Ghost Baccarat, share the run economy, action log, relic scoring and floor contracts with the existing eight games. The CSS 3D dice and pixel marquee run offline.

See [Development workspace and release workflow](dev-workspace/README.md) for build publishing and the Site source.

## First Iteration notes

The following overview documents the earlier build.

### 1. Game Overview

**The Velvet Abyss** is a browser-based, retro-futuristic casino roguelike built as a single-file HTML, CSS and JavaScript game.

Set inside a neon-lit underground digital casino, the player must gamble, manage resources, collect upgrades and survive increasingly demanding debt quotas while progressing through eight themed floors.

The game combines casino-style mini-games with roguelike progression, risk-versus-reward decisions, upgrade combinations and a limited-turn economy.

Its visual identity mixes dark cyberpunk aesthetics, glowing neon colours, pixel art, CRT effects and nostalgic Windows 95-style interface elements.

**The central objective:** Reach the Architect Core by meeting the required debt quota on every floor before running out of turns or money.

---

### 2. Core Gameplay & Progression

A new run begins with:

- Starting bankroll: $20,000
- Initial debt quota: $15,000
- Starting turns: 12
- Initial charm capacity: 3
- Eight floors to complete

Each floor introduces a new curse that modifies or complicates the player's run.

The player must earn enough money to meet the current quota before their turns run out. Successful progression unlocks the next floor, increases the quota and provides additional bankroll.

The eight floors are:

1. Neon Basement
2. Static Alley
3. Chrome Lounge
4. The Glitch Syndicate
5. Vault Row
6. Zero Day Suite
7. Null Penthouse
8. Architect Core

Each floor has its own associated curse, including:
- Tax Skimmer — repeating the same game reduces its payout.
- Reel Lock — freezes a slot reel.
- Static Fog — reduces Plinko payouts.
- Gravity Tax — increases the risk from Wheel of Misfortune.
- Debt Spiral — charges interest each turn.
- Cold Dealer — disables cash bonuses.
- Echo Ban — disables bonus rounds.
- Architect — caps payouts.

The player must adapt their strategy as these restrictions change.

---

### 3. Available Casino Games

The current version contains eight main casino games.

#### Cyber-Slots
The main slot machine has evolved into a 5×5 grid with nine paylines.

Features include:
- Multiple reel symbols.
- Wild symbols and expanding wilds.
- Scatter symbols.
- Free-spin bonuses.
- Sticky wilds during bonus rounds.
- Animated reels and win effects.
- A bonus wheel feature.
- Adjustable betting amounts.
- Autoplay.
- The ability to purchase a bonus round for 32 times the selected bet.

#### Neon Plinko
A physics-inspired Plinko game in which a ball falls through a field of pegs into multiplier slots.

Features include:
- Adjustable board configuration.
- Different risk settings.
- Multiplier-based payouts.
- Animated balls and particle trails.
- Glowing pegs and landing effects.
- Autoplay.

#### Wheel of Misfortune
A large animated prize wheel with positive and negative outcomes.

Possible rewards include:
- Multipliers.
- Additional turns.
- Extra bankroll.
- Free spins.
- Meter boosts.
- Jackpots.

Negative outcomes can include losing money, losing turns or increasing the debt quota.

#### Blackjack
A dedicated blackjack table featuring:
- Animated card dealing.
- Hit.
- Stand.
- Double down.
- Dealer card reveal.
- Win, loss and push outcomes.

The game displays blackjack payout and dealer rules on the table.

#### Packet Crash
A rising-multiplier risk game.

The multiplier increases continuously until the connection crashes. The player must cash out before the crash point to secure their winnings.

Features include:
- Live multiplier display.
- Historical crash results.
- Animated graph.
- Simulated competing players.
- Adjustable automatic cash-out.
- Cash-out controls.

#### Ice Mines
A 5×5 grid-based mine-avoidance game.

The player reveals tiles to uncover gems while avoiding hidden mines.

Features include:
- Hidden mines.
- Safe gem discoveries.
- Increasing potential multipliers.
- Cash-out functionality.
- Animated tile reveals.
- Different mine counts depending on floor progression.

#### Hi-Lo
A card-based prediction game-show experience.

The player predicts whether the next card will be higher or lower than the current card.

Features include:
- Higher and lower predictions.
- Odds-based multipliers.
- Consecutive correct guesses increase the potential reward.
- The ability to cash out.
- Losing a prediction ends the round.
- Animated cards and a game-show presentation.

#### VIP Cyber-Roulette
A European-style roulette game that must first be unlocked through the Black Market for $5,000.

Features include:
- A numbered 0–36 roulette wheel.
- Full betting table.
- Red, black, odd, even, high and low bets.
- Dozens and columns.
- Individual number bets.
- Adjustable chip values.
- Undo, clear and rebet controls.
- Special lightning numbers with enhanced payouts.
- Animated wheel and ball.

---

### 4. Roguelike Upgrade System

The game includes a collection of passive charms and consumable items.

**Charms** provide persistent benefits during a run, such as:
- Additional chips on wins.
- Increased payout multipliers.
- Flat multiplier bonuses.
- Interest on the player's bankroll.
- Other game-specific bonuses.

Charms can also receive enhancements, including Phosphor, Holo, Polychrome and Corrupted effects.

The player can:
- Purchase charms.
- Sell unwanted charms.
- Increase charm capacity.
- Arrange charms in a particular order.

Charm order matters because scoring effects are applied sequentially.

**Consumables** provide temporary advantages, including:
- Additional turns.
- Doubled next-win rewards.
- Meter boosts.
- Other tactical effects introduced by later game systems.

The player has to decide whether to spend money on immediate advantages or save it towards the next debt quota.

---

### 5. Scoring & Meter System

The game has four progression meters:

- V
- E
- P
- O

These meters charge as the player interacts with different games and systems.

When a win is calculated, the scoring system can combine:
- The original base payout.
- Additional chips.
- Flat multiplier bonuses.
- Multiplicative bonuses.
- Charged meter bonuses.
- Charm effects.
- Temporary bonuses.

This creates opportunities for powerful combinations and increasingly valuable payouts.

The scoring system also interacts with floor-specific curses and restrictions.

---

### 6. Bonus Round: The Glitch Circuit

The game includes a dedicated bonus-board mode called **The Glitch Circuit**.

The player moves around a board by rolling a virtual die.

Possible board spaces include:
- Fixed cash rewards.
- Multiplier increases.
- Mystery rewards.
- Glitch penalties.
- An end-of-round space.

Glitch spaces can wipe accumulated bonus winnings, while mystery spaces can increase or reduce the player's rewards.

A safety-die option provides an additional movement advantage.

The player can collect their winnings or leave the bonus round.

---

### 7. Black Market & Economy

Between floors, the player visits the Black Market.

The shop offers:
- Passive charms.
- Consumables.
- Charm capacity upgrades.
- Shop rerolls.
- VIP Roulette access.
- Additional cartridge-related upgrades.

Players must balance their spending against the increasing debt quota.

The shop creates an important strategic decision: invest in upgrades that improve future earnings, or preserve money to survive the next floor.

---

### 8. Presentation & Visual Features

The game has a distinctive retro-cyberpunk visual style.

Current presentation features include:

- Dark backgrounds and neon green, red, purple, blue and yellow accents.
- Retro browser-window interface.
- Windows 95-inspired draggable pop-up dialogs.
- CRT scanline effect.
- Glitch animations.
- Pixel-art symbols and sprites.
- Animated casino reels.
- Canvas-based game graphics.
- Glowing game panels.
- Particle effects.
- Screen shake.
- Floating win notifications.
- Animated multipliers and score displays.
- Responsive layouts for smaller screens.

The game also includes three presentation/audio toggles:

- **CRT** — toggles the scanline effect.
- **SFX** — toggles sound effects.
- **CHIPTUNE** — provides a separate music-related toggle in the interface.

---

### 9. Saving & Loading

The game includes basic save/load functionality using browser local storage.

Players can:
- Save their current run.
- Load a previously saved run.
- Return to the casino floor.
- Restart after a game over.

The save system stores the game state in the browser rather than using an online account or server.

---

### 10. End Conditions

There are two main outcomes.

**Victory:** Successfully progress through all eight floors and reach the Architect Core.

**Game Over:** Run out of turns without meeting the required debt quota.

A game over triggers a dramatic system-failure sequence, including warning dialogs, screen glitches and a restart option.

---

### 11. Current Technical Structure

The current game is built as a single HTML file containing:

- HTML for the interface and game structure.
- CSS for styling, animations and responsive layouts.
- JavaScript for game logic, progression, scoring, audio, rendering and interactions.
- Canvas rendering for several of the more visually complex games.

The JavaScript is organised into sequential version layers, from the original foundation through v2, v3, v4, v5, v6, v7 and v8.

Later layers intentionally replace or wrap earlier functions to extend the game without restructuring the entire project.

The current committed version is named **First Iteration**.

---

### 12. Overall Identity

The Velvet Abyss is more than a collection of casino mini-games. Its defining gameplay concept is the combination of gambling mechanics, limited turns, escalating debt quotas and roguelike upgrade choices.

The player is constantly balancing risk, reward, progression and survival.

Its strongest existing foundations are:

- Eight-floor progression.
- Eight playable casino games.
- A substantial upgrade and scoring system.
- Multiple risk-versus-reward mechanics.
- A dedicated bonus-board mode.
- A shop and resource economy.
- A cohesive retro-cyberpunk visual identity.

**The Velvet Abyss — Eight floors. One debt. Zero mercy.**
