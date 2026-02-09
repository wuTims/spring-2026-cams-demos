# Productivity Unlock App — Design Plan

## Overview

A gamified productivity app where completing class assignments earns coins that can be spent to "unlock" screen time on mocked app tiles. Designed to incentivize homework completion by gating entertainment apps behind earned value.

## Tech Stack

| Layer | Choice |
|-------|--------|
| Frontend | Plain HTML / CSS / JavaScript |
| Storage | localStorage (no backend) |
| Architecture | Single-page app (one `index.html`) |

## File Structure

```
index.html    — single page app layout
style.css     — all styling (locked/unlocked states, drag styles)
app.js        — main logic, localStorage read/write
```

---

## Core Features

### 1. Classes & Assignments

Classes are displayed as an ordered list in the main panel. Each class expands to reveal its assignments.

**Class Widget**
- Name
- Priority order (drag-to-reorder)
- Contains a list of assignments

**Assignment Widget**
- Title
- Description
- Optional image (input/upload)
- Due date and time
- T-shirt size (determines coin value)
- Completion status
- Priority order within its class (drag-to-reorder)

**Priority**
- Both classes and assignments use drag-to-reorder for priority ordering
- Uses the HTML5 Drag and Drop API

### 2. Value System

Assignments earn coins based on estimated effort using T-shirt sizes:

| Size | Coins |
|------|-------|
| S | 10 |
| M | 25 |
| L | 50 |
| XL | 100 |

- Completing an assignment adds its coin value to the user's bank
- Completed assignments cannot be un-completed

### 3. Due Date & Overdue Logic

- Each assignment has a due date and time
- Current date/time (`new Date()`) is compared against the due date
- **Overdue assignments** receive a red visual warning (badge/highlight)
- Overdue assignments still award **full coin value** when completed

### 4. Coin Bank

- Displayed persistently in the header/top bar
- Shows total available (unspent) coins
- Updates immediately when assignments are completed or coins are spent

---

## App Tiles

### Mocked Apps (8 tiles)

1. Instagram
2. TikTok
3. YouTube
4. Twitter / X
5. Snapchat
6. Discord
7. Reddit
8. Netflix

These are visual tiles only — no real app integration.

### Locked State

- Grayscale / desaturated appearance
- Dark overlay
- Lock icon
- Overall "depressing" visual tone to discourage idle browsing

### Unlocked State

- Full color
- Glowing or happy animation/effect
- Active countdown timer displayed on the tile
- Visually rewarding and bright

---

## Purchase Flow

1. User clicks a locked app tile
2. A purchase modal opens showing:
   - The app name and icon
   - The user's current coin balance
   - An input field for how many coins to spend
3. Conversion rate: **1 coin = 1 minute** of unlock time
4. On purchase:
   - Coins are deducted from the bank
   - The app tile transitions to its unlocked state
   - A countdown timer begins on the tile
5. When the timer reaches zero:
   - The app **automatically re-locks**
   - The tile returns to its locked/grayscale state

---

## Data Model (localStorage)

```json
{
  "classes": [
    {
      "id": "uuid",
      "name": "Class Name",
      "order": 0,
      "assignments": [
        {
          "id": "uuid",
          "title": "Assignment Title",
          "description": "Details about the assignment",
          "image": "base64 or data URL",
          "dueDate": "2025-02-14T23:59:00",
          "size": "M",
          "completed": false,
          "order": 0
        }
      ]
    }
  ],
  "bank": 0,
  "unlockedApps": [
    {
      "appId": "instagram",
      "unlockedAt": "2025-02-06T10:30:00",
      "durationMinutes": 30
    }
  ]
}
```

---

## UI Layout (Rough Wireframe)

```
+--------------------------------------------------+
|  [Coin Bank: 150 coins]              Productivity |
+--------------------------------------------------+
|                        |                          |
|  CLASSES & ASSIGNMENTS |      LOCKED APPS         |
|                        |                          |
|  [+] Add Class         |  [IG] [TT] [YT] [X]    |
|                        |                          |
|  > Math (drag handle)  |  [SC] [DC] [RD] [NF]    |
|    - HW #3  S  2/10    |                          |
|    - Exam   XL 2/15    |                          |
|                        |  ---- UNLOCKED ----      |
|  > English             |  [YouTube - 12:34 left]  |
|    - Essay  L  2/12    |                          |
|                        |                          |
+--------------------------------------------------+
```

---

## Key Design Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Stack | Vanilla HTML/CSS/JS | No build tools, simple to run |
| Storage | localStorage | No server needed, instant persistence |
| Priority | Drag-to-reorder | Intuitive, visual ordering |
| Value system | T-shirt sizes | Easy to estimate, avoids decision fatigue |
| Overdue handling | Visual warning only | Encourages completion even when late |
| App tiles | 8 real-world app names | Relatable, recognizable motivation targets |
| Unlock duration | 1 coin = 1 minute | Simple mental math, fair conversion |
| Timer expiry | Auto re-lock | Enforces time limits without honor system |
