# Snake Game — Implementation Plan

## Overview

A classic snake game built with HTML, CSS, and JavaScript on a 15×15 grid. The snake has a goofy cartoon face, a rainbow body, and a bird carries it away on death.

---

## 1. Game Grid

- **Size:** 15×15 fixed grid
- **Background:** Green grass texture/color
- **Border:** Visually distinct wall (bricks, stone, or fence — designer's choice)
- **Rendering:** HTML5 Canvas
- **No responsive/mobile support** — desktop only

## 2. Snake

- **Initial length:** 3 segments
- **Starting position:** Center of grid (column 7, row 7), facing up
- **Movement:** Constant speed, moves one cell per tick
- **Direction:** 180° reversal is allowed (no restriction)
- **Controls:**
  - Arrow keys (Up, Down, Left, Right)
  - WASD keys (W, A, S, D)
- **Death conditions:**
  - Collides with any wall
  - Collides with its own body

### Snake Visuals

- **Head:** Goofy cartoon face with eyes and a tongue
  - Face rotates to match the snake's current heading (up/down/left/right)
- **Body:** Rainbow gradient — each segment cycles through rainbow colors (red, orange, yellow, green, blue, indigo, violet, then repeats)

## 3. Apples

- **Count:** Exactly 1 apple on the grid at all times
- **Spawn rules:**
  - Random empty cell (not occupied by any snake segment)
  - New apple spawns immediately after the previous one is eaten
- **Visual:** Colorful red apple with a stem/leaf
- **Effect on eat:**
  - Snake grows by 1 segment
  - Score increases by 1

## 4. Scoreboard

- **Always visible** during gameplay (not just on death)
- **Displays:**
  - Current score
  - Leaderboard (top 5 scores)
- **Leaderboard:**
  - Persisted to `localStorage`
  - Top 5 anonymous scores (no name/initials entry)
  - Updated on game over if the score qualifies

## 5. Death Screen

- **Trigger:** Snake dies (wall or self-collision)
- **Sequence:**
  1. Game freezes (snake stops moving)
  2. Bird sprite animates in from off-screen
  3. Bird grabs/carries the snake away off-screen (~1–2 seconds)
  4. Death overlay appears showing:
     - "Game Over" text
     - Final score
     - Updated leaderboard (top 5)
     - "Restart" button
- **Restart:** Clicking the button resets the game to initial state

## 6. Game Loop & Timing

- **Single constant speed** — no acceleration as score increases
- **Tick rate:** ~150ms per move (tunable, roughly 6–7 cells/second)
- **No pause functionality**
- **No sound effects**

## 7. Controls Summary

| Key         | Action     |
|-------------|------------|
| ↑ / W       | Move up    |
| ↓ / S       | Move down  |
| ← / A       | Move left  |
| → / D       | Move right |

## 8. Technical Architecture

### File Structure

```
index.html      — Entry point, canvas element, UI overlay
style.css       — Layout, scoreboard, death screen styling
game.js         — Main game loop, state management, input handling
renderer.js     — Canvas drawing (grid, snake, apple, walls, bird)
leaderboard.js  — localStorage read/write for top 5 scores
```

### Key Components

- **Game State:** Grid data, snake segments array, apple position, current direction, score, alive/dead status
- **Input Handler:** Listens for keydown events, maps arrow/WASD to direction, queues direction changes
- **Game Loop:** `setInterval` or `requestAnimationFrame` with tick accumulator — advances snake, checks collisions, spawns apples
- **Renderer:** Draws each frame to the canvas — grass background, wall border, apple, snake body (rainbow), snake head (cartoon face rotated to heading)
- **Death Animation:** Sprite-based bird that tweens across the canvas carrying the snake, then triggers the death overlay
- **Leaderboard Manager:** Reads/writes a sorted array of top 5 scores from `localStorage`

## 9. Implementation Order

1. **Scaffold** — Create `index.html`, `style.css`, `game.js` with a canvas and basic page layout
2. **Grid & Rendering** — Draw the 15×15 grid with grass background and wall border
3. **Snake Movement** — Implement snake state, movement tick, and keyboard input
4. **Collision Detection** — Wall collision and self-collision → death
5. **Apple Spawning & Eating** — Random placement, growth, score increment
6. **Snake Visuals** — Rainbow body segments, cartoon face head with directional rotation
7. **Scoreboard UI** — Always-visible current score + leaderboard panel
8. **Leaderboard Persistence** — localStorage integration for top 5
9. **Death Screen** — Game over overlay with score, leaderboard, restart button
10. **Bird Death Animation** — Sprite flies in, carries snake away, then shows death screen
11. **Polish & Tuning** — Adjust tick speed, colors, sizes, and overall feel
