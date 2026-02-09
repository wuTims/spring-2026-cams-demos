# Roulette Game — Design Plan

## Tech & Setup

- **Stack:** Vanilla HTML, CSS, JavaScript — single-page app, no frameworks
- **Variant:** American roulette — 38 slots: 0, 00, 1–36
- **Deployment:** Static files, runs in any modern browser

---

## Wheel

- Standard American wheel layout (non-sequential number order: 0-28-9-26-30-11-7-20-32-17-5-22-34-15-3-24-36-13-1-00-27-10-25-29-12-8-19-31-18-6-21-33-16-4-23-35-14-2)
- Standard color mapping:
  - **Red:** 1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36
  - **Black:** 2, 4, 6, 8, 10, 11, 13, 15, 17, 20, 22, 24, 26, 28, 29, 31, 33, 35
  - **Green:** 0, 00
- Checker pattern visual on the wheel segments
- CSS spin animation with easing (deceleration curve)
- Ball drops a few seconds after spin starts, animates to landing on the winning number
- "Spin" button triggers the round

---

## Betting Grid (Table Layout)

- Standard roulette table layout:
  - 0 and 00 at the top/left
  - 3 columns × 12 rows for numbers 1–36
  - Outside bet areas surrounding the number grid
- Full bet types supported:

### Inside Bets

| Bet Type | Description                  | Payout |
|----------|------------------------------|--------|
| Straight | Single number                | 36x    |
| Split    | 2 adjacent numbers           | 18x    |
| Street   | 3 numbers in a row           | 12x    |
| Corner   | 4 numbers forming a square   | 9x     |
| Line     | 6 numbers (two adjacent rows)| 6x     |

### Outside Bets

| Bet Type   | Description          | Payout |
|------------|----------------------|--------|
| Red/Black  | Color bet            | 2x     |
| Even/Odd   | Parity bet           | 2x     |
| High/Low   | 1–18 or 19–36       | 2x     |
| Dozen      | 1–12, 13–24, 25–36  | 3x     |
| Column     | Column of 12 numbers | 3x     |

### Bet Placement Mechanics

- Click on a grid cell center → Straight bet on that number
- Click on the edge between two cells → Split bet
- Click on the left edge of a row → Street bet
- Click on the intersection of four cells → Corner bet
- Click on the edge between two rows (left side) → Line bet
- Click on labeled outside areas → Outside bets (color, parity, dozen, column, high/low)

---

## Chip System

- **Starting balance:** $1,000
- **Chip denominations:** $1, $5, $25, $100
- Player selects a chip denomination from a chip tray
- Player clicks grid spaces to place bets (each click adds one chip of the selected denomination)
- Visual chip stacks displayed on the table at bet locations
- Multiple bets allowed per round across different positions
- "Clear Bets" button to remove all bets before spinning
- Right-click or secondary action to remove a single chip from a position

---

## Game Flow

1. Player selects a chip denomination from the chip tray
2. Player clicks on the betting grid to place one or more bets
3. Player clicks the "Spin" button
4. Wheel spins with CSS rotation animation (easing deceleration)
5. Ball drops onto the wheel a few seconds after spin starts
6. Ball lands on the winning number/slot
7. Winning number is announced/highlighted
8. Winning bets on the table are highlighted; payouts calculated and added to balance
9. Losing bets are removed from the table
10. Table resets for the next round
11. If balance reaches $0 → "Game Over" screen with a "Play Again" button to reset to $1,000

---

## Visual Design

- Wheel rendered with CSS (circular layout of colored segments)
- Checker pattern alternating on wheel segments
- Different colors for numbers: red, black, green
- Smooth CSS spin animation using `transform: rotate()` with `transition` or `@keyframes`
- Ball animation: appears after spin starts, arcs inward, settles on winning slot
- Betting table styled to resemble a real roulette felt layout (green background)
- Chip visuals: colored circles with denomination labels ($1=white, $5=red, $25=green, $100=black)
- Responsive layout: wheel on one side, betting table on the other (stacked on mobile)

---

## File Structure

```
cs-a-3/
├── PLAN.md
├── index.html        # Page structure, layout
├── css/
│   └── style.css     # All styling, animations, table/wheel layout
└── js/
    ├── main.js        # App initialization, game loop, event wiring
    ├── wheel.js       # Wheel rendering, spin animation, ball animation
    ├── table.js       # Betting grid rendering, click detection for bet placement
    ├── bets.js        # Bet logic: tracking bets, resolving payouts
    └── constants.js   # Wheel layout, color map, payout table, chip denominations
```

---

## Key Implementation Notes

- **Randomness:** Winning number determined by `Math.random()` selecting from the 38 slots; the wheel animation rotates to match the result (animation is cosmetic, result is pre-determined)
- **Bet detection:** Use position-based click detection on the grid to determine if a click lands on a cell center, edge, or intersection — this determines the bet type
- **0 and 00 handling:** These are green, not red or black. Outside bets on color, even/odd, and high/low all lose when 0 or 00 hits
- **No server needed:** All game logic runs client-side in the browser
