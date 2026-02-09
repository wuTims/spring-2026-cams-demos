# Slot Machine Game — Design Document

## Overview

A browser-based pixel-art slot machine game built with HTML, CSS, and JavaScript. The player pulls a lever to spin 3 reels, betting money for a chance to win. A "house" entity manages the economy with a dynamic win-rate system.

---

## Gameplay

- Player pulls a lever (click/drag interaction) to spin the reels
- Each spin costs the player's chosen bet amount
- 3 reels spin independently and stop one at a time (left → right) for suspense
- Each reel displays 3 rows of symbols (top, middle, bottom)
- **Only the middle row is the payline** — if all 3 middle symbols match, the player wins
- One win maximum per spin
- Win/lose outcome is determined first (based on current win %), then symbols are generated to match that outcome

---

## Symbols

6 classic symbols:

| Symbol  | Icon |
|---------|------|
| Cherry  | 🍒   |
| Lemon   | 🍋   |
| Orange  | 🍊   |
| Plum    | 🍑   |
| Bar     | BAR  |
| Seven   | 7️⃣   |

> Final pixel art representations will replace emoji placeholders.

---

## Economy

### Player
- Starts with a configurable starting balance (default: $100)
- Selects a bet amount from: **$1, $5, $10, $25**
- Cannot bet more than current balance
- Winning pays **2x the bet amount** (net gain = 1x bet)
- Losing forfeits the bet amount
- Balance of $0 = **Game Over** (cannot spin)
- Balance is persisted to **localStorage**

### House
- Starts with a large configurable balance (default: $10,000)
- Collects all bets from the player
- Pays out winnings to the player
- **Never reaches $0** — win % decreases exponentially as house balance drops

### Win Percentage System
- Base win % is configurable (default: 30%)
- As house balance decreases, the effective win % decreases **exponentially**
- **No floor** — win % can approach 0% but the house never fully runs out
- Formula:

```
effectiveWinPercent = baseWinPercent * (currentHouseBalance / startingHouseBalance) ^ k
```

Where `k` is an exponent controlling decay aggressiveness (e.g., `k = 2`).

| House Balance | Effective Win % (base 30%, k=2) |
|---------------|-------------------------------|
| 100%          | 30.0%                         |
| 75%           | 16.9%                         |
| 50%           | 7.5%                          |
| 25%           | 1.9%                          |
| 10%           | 0.3%                          |

---

## UI / Visual Design

### Style
- **Pixel art** aesthetic throughout
- Full slot machine visible (body, reels, lever, coin slot area)

### Layout
- Slot machine centered on screen
- Player balance displayed prominently (top or bottom)
- Current bet amount shown with selection buttons
- Lever on the right side of the machine

### Reel Animation
- Reels spin vertically (symbols scroll top-to-bottom)
- Reels stop one at a time: left → middle → right
- Brief delay between each reel stopping
- Middle row (payline) visually highlighted

### States
- **Idle** — waiting for player to pull lever
- **Spinning** — reels are in motion, lever/bet controls disabled
- **Result** — reels stopped, win/loss displayed
- **Game Over** — balance is $0, spin disabled, show reset option

### Win/Loss Feedback
- Win: visual flash/highlight on the matching row, balance animates up
- Loss: subtle indication, balance updates

---

## Persistence

- **localStorage** used to save:
  - Player balance
  - House balance
- Reset/New Game option available to clear saved state

---

## Tech Stack

- **HTML** — structure
- **CSS** — styling, pixel-art aesthetic, animations
- **JavaScript** — game logic, DOM manipulation, localStorage
- No frameworks or libraries — vanilla only

---

## File Structure

```
/
├── index.html        # Page structure
├── style.css         # All styling and animations
├── game.js           # Game logic (economy, win %, outcomes)
├── ui.js             # DOM manipulation, animations, lever interaction
├── PLAN.md           # This document
```

---

## Configuration (constants in game.js)

| Constant              | Default   | Description                          |
|-----------------------|-----------|--------------------------------------|
| `STARTING_BALANCE`    | 100       | Player's initial money               |
| `HOUSE_BALANCE`       | 10000     | House's initial money                |
| `BASE_WIN_PERCENT`    | 0.30      | Base probability of winning (30%)    |
| `DECAY_EXPONENT`      | 2         | How aggressively win % drops         |
| `BET_OPTIONS`         | [1,5,10,25] | Available bet amounts              |
| `PAYOUT_MULTIPLIER`   | 2         | Winnings = bet * this value          |
| `SYMBOLS`             | [cherry, lemon, orange, plum, bar, seven] | Reel symbols |

---

## Game Flow

```
1. Page loads → restore state from localStorage (or init defaults)
2. Player selects bet amount
3. Player pulls lever
4. Bet deducted from player → added to house
5. Determine win/lose (roll against effective win %)
6. Generate symbols:
   - Win: pick random symbol, set all 3 middle positions to it, randomize others
   - Lose: ensure middle row does NOT have 3 matching, randomize all
7. Animate reels stopping left → middle → right
8. Display result (win flash or loss)
9. If win: house pays player (bet * PAYOUT_MULTIPLIER)
10. Save state to localStorage
11. If balance = 0 → Game Over screen with reset option
12. Return to step 2
```
