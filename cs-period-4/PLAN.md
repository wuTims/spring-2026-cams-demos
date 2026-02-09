# Sea Turtle Snake Game — Design Plan

## Overview

A snake game themed as a sea turtle swimming through the ocean, eating seaweed to grow. Built on a 10x10 blue water grid with visible grid lines.

---

## Grid & Environment

- **Size:** 10x10 (100 total cells)
- **Background:** Blue water
- **Grid lines:** Visible
- **No wrapping:** Hitting a wall kills the turtle

---

## The Turtle (Snake)

- **Head:** Pink turtle emoji/sprite
- **Body segments (babies):** Smaller pink turtles with bigger eyes than the head
- **Starting position:** Left side of the grid, facing right
- **Starting length:** 2 cells (head + 1 baby)
- **Movement speed:** ~4 cells per second (constant, single speed)
- **No reverse:** Pressing the opposite direction of current travel is ignored

---

## Seaweed (Food)

- **Appearance:** Seaweed emoji
- **Spawn rules:**
  - Appears at random positions that are NOT occupied by the turtle
  - Number of seaweed on the grid at once is controlled by the difficulty slider
  - Default: 1 seaweed at a time
- **On eat:** Turtle grows by 1 segment; a new seaweed spawns immediately to maintain count

---

## Difficulty

- **Control:** Slider UI element
- **What it changes:** Number of seaweeds present on the grid at once
- **Range:** 1–5 (default: 1)
- **When adjustable:** Before starting a game (on the start/menu screen)

---

## Controls

- **Movement:** Arrow keys only (no touch/swipe, no WASD)
- **Pause:** Pause button in the top-right corner of the game area (click only)

---

## Game States

### 1. Ready
- Grid is shown with turtle in starting position
- Difficulty slider is visible and adjustable
- Game begins on first arrow key press

### 2. Playing
- Turtle moves continuously at constant speed
- Scoreboard HUD is visible
- Pause button is active

### 3. Paused
- Game freezes in place
- Visual indicator that game is paused
- Click pause button again to resume

### 4. Win
- **Trigger:** Turtle reaches max length (100 cells — the full grid)
- **Display:** Confetti animation + win message
- Play Again button shown
- Score submitted to leaderboard

### 5. Game Over (Death)
- **Triggers:**
  - Turtle hits a wall
  - Turtle collides with its own body
- **Display:** Death screen with "Game Over" message
- Play Again button shown
- Score submitted to leaderboard

---

## Scoreboard (In-Game HUD)

Displayed during gameplay:

| Field           | Description                          |
|-----------------|--------------------------------------|
| Seaweed Eaten   | Count of seaweed consumed this game  |
| Timer           | Elapsed time since game started (counts up) |

---

## Leaderboard (Persistent)

- **Storage:** Browser localStorage
- **Entries:** Top 5, anonymous (no name entry)
- **Fields per entry:**
  - Seaweed eaten
  - Time survived
- **Displayed:** On the win/game-over screen alongside the Play Again button
- **Sorting:** Primary sort by seaweed eaten (descending), tiebreak by time survived (ascending = faster is better)

---

## Visual Summary

| Element         | Appearance                                      |
|-----------------|------------------------------------------------|
| Grid            | Blue water background with visible grid lines   |
| Turtle head     | Pink turtle emoji                               |
| Baby turtles    | Smaller pink turtles with bigger eyes           |
| Seaweed         | Seaweed emoji                                   |
| Win screen      | Confetti animation + message + leaderboard      |
| Death screen    | Game over screen + message + leaderboard        |

---

## Tech Decisions (TBD)

- Framework / vanilla JS
- Canvas vs DOM-based rendering
- Confetti library choice
