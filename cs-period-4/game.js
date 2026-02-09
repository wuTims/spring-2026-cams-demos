(function () {
  'use strict';

  // ── Constants ──────────────────────────────────
  const GRID_SIZE = 10;
  const TOTAL_CELLS = GRID_SIZE * GRID_SIZE;
  const TICK_MS = 250;

  const STATES = {
    READY: 'READY',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    GAME_OVER: 'GAME_OVER',
    WIN: 'WIN',
  };

  const DIRECTIONS = {
    ArrowUp: { dx: 0, dy: -1 },
    ArrowDown: { dx: 0, dy: 1 },
    ArrowLeft: { dx: -1, dy: 0 },
    ArrowRight: { dx: 1, dy: 0 },
  };

  const OPPOSITES = {
    ArrowUp: 'ArrowDown',
    ArrowDown: 'ArrowUp',
    ArrowLeft: 'ArrowRight',
    ArrowRight: 'ArrowLeft',
  };

  // ── DOM Refs ───────────────────────────────────
  const gridEl = document.getElementById('grid');
  const hudEl = document.getElementById('hud');
  const scoreEl = document.getElementById('score');
  const timerEl = document.getElementById('timer');
  const pauseBtn = document.getElementById('pause-btn');

  const overlayReady = document.getElementById('overlay-ready');
  const overlayPaused = document.getElementById('overlay-paused');
  const overlayGameover = document.getElementById('overlay-gameover');
  const overlayWin = document.getElementById('overlay-win');

  const difficultySlider = document.getElementById('difficulty-slider');
  const difficultyLabel = document.getElementById('difficulty-label');

  const goScoreEl = document.getElementById('go-score');
  const goTimeEl = document.getElementById('go-time');
  const goLeaderboardEl = document.getElementById('go-leaderboard');

  const winScoreEl = document.getElementById('win-score');
  const winTimeEl = document.getElementById('win-time');
  const winLeaderboardEl = document.getElementById('win-leaderboard');

  const playAgainBtns = document.querySelectorAll('.play-again-btn');

  // ── Grid Init ──────────────────────────────────
  const cells = [];
  for (let i = 0; i < TOTAL_CELLS; i++) {
    const cell = document.createElement('div');
    cell.className = 'cell';
    gridEl.appendChild(cell);
    cells.push(cell);
  }

  // ── Game State ─────────────────────────────────
  let gameState = STATES.READY;
  let turtle = [];          // Array of {x, y}, head at index 0
  let direction = null;     // Current applied direction key
  let nextDirection = null;  // Buffered direction key
  let seaweeds = [];        // Array of {x, y}
  let seaweedEaten = 0;
  let intervalId = null;

  // Timer
  let startTime = 0;
  let pauseStartTime = 0;
  let pauseAccumulated = 0;

  // ── Helpers ────────────────────────────────────
  function coordToIndex(x, y) {
    return y * GRID_SIZE + x;
  }

  function coordKey(x, y) {
    return `${x},${y}`;
  }

  function formatTime(ms) {
    const totalSec = Math.floor(ms / 1000);
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    return `${min}:${sec.toString().padStart(2, '0')}`;
  }

  function getElapsedMs() {
    if (gameState === STATES.PAUSED) {
      return pauseStartTime - startTime - pauseAccumulated;
    }
    return Date.now() - startTime - pauseAccumulated;
  }

  // ── State Machine ──────────────────────────────
  function setState(newState) {
    gameState = newState;

    overlayReady.classList.toggle('hidden', newState !== STATES.READY);
    overlayPaused.classList.toggle('hidden', newState !== STATES.PAUSED);
    overlayGameover.classList.toggle('hidden', newState !== STATES.GAME_OVER);
    overlayWin.classList.toggle('hidden', newState !== STATES.WIN);

    hudEl.classList.toggle('hidden', newState === STATES.READY);
  }

  // ── Reset / Init ───────────────────────────────
  function resetGame() {
    clearInterval(intervalId);
    intervalId = null;

    // Turtle starts facing right at row 4, columns 0-1
    turtle = [
      { x: 1, y: 4 },  // head
      { x: 0, y: 4 },  // body
    ];

    direction = 'ArrowRight';
    nextDirection = 'ArrowRight';
    seaweeds = [];
    seaweedEaten = 0;
    startTime = 0;
    pauseStartTime = 0;
    pauseAccumulated = 0;

    scoreEl.textContent = '0';
    timerEl.textContent = '0:00';
    pauseBtn.textContent = '⏸️';

    render();
    setState(STATES.READY);
  }

  // ── Rendering ──────────────────────────────────
  function render() {
    // Clear all cells
    for (let i = 0; i < TOTAL_CELLS; i++) {
      cells[i].className = 'cell';
      cells[i].textContent = '';
    }

    // Draw seaweed
    for (const sw of seaweeds) {
      const idx = coordToIndex(sw.x, sw.y);
      cells[idx].classList.add('seaweed');
      cells[idx].textContent = '🌿';
    }

    // Draw turtle body (tail to neck, skip head)
    for (let i = turtle.length - 1; i >= 1; i--) {
      const seg = turtle[i];
      const idx = coordToIndex(seg.x, seg.y);
      cells[idx].className = 'cell turtle-body';
      cells[idx].textContent = '🐢';
    }

    // Draw turtle head
    if (turtle.length > 0) {
      const head = turtle[0];
      const idx = coordToIndex(head.x, head.y);
      cells[idx].className = 'cell turtle-head';
      cells[idx].textContent = '🐢';
    }
  }

  // ── Seaweed Spawning ───────────────────────────
  function spawnSeaweed() {
    const occupied = new Set();

    for (const seg of turtle) {
      occupied.add(coordKey(seg.x, seg.y));
    }
    for (const sw of seaweeds) {
      occupied.add(coordKey(sw.x, sw.y));
    }

    const available = [];
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        if (!occupied.has(coordKey(x, y))) {
          available.push({ x, y });
        }
      }
    }

    if (available.length === 0) return;

    const pick = available[Math.floor(Math.random() * available.length)];
    seaweeds.push(pick);
  }

  // ── HUD Update ─────────────────────────────────
  function updateHUD() {
    scoreEl.textContent = seaweedEaten;
    timerEl.textContent = formatTime(getElapsedMs());
  }

  // ── Game Tick ──────────────────────────────────
  function tick() {
    // Apply buffered direction
    direction = nextDirection;

    const head = turtle[0];
    const dir = DIRECTIONS[direction];
    const newHead = { x: head.x + dir.dx, y: head.y + dir.dy };

    // Wall collision
    if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
      endGame(false);
      return;
    }

    // Self-collision: check against all segments except the tail
    // (tail will move away unless we're growing, handled below)
    const newHeadKey = coordKey(newHead.x, newHead.y);
    for (let i = 0; i < turtle.length - 1; i++) {
      if (coordKey(turtle[i].x, turtle[i].y) === newHeadKey) {
        endGame(false);
        return;
      }
    }

    // Also check the tail — but only if we're about to grow
    // (if growing, tail stays, so it's a collision)
    const ateSeaweed = seaweeds.findIndex(sw => sw.x === newHead.x && sw.y === newHead.y);
    const growing = ateSeaweed !== -1;

    if (growing) {
      const tail = turtle[turtle.length - 1];
      if (coordKey(tail.x, tail.y) === newHeadKey) {
        endGame(false);
        return;
      }
    }

    // Move: add new head
    turtle.unshift(newHead);

    if (growing) {
      // Eat the seaweed
      seaweeds.splice(ateSeaweed, 1);
      seaweedEaten++;

      // Check win
      if (turtle.length >= TOTAL_CELLS) {
        endGame(true);
        return;
      }

      // Spawn replacement seaweed
      spawnSeaweed();
    } else {
      // Not growing: remove tail
      turtle.pop();
    }

    render();
    updateHUD();
  }

  // ── Start Game ─────────────────────────────────
  function startGame(initialDirection) {
    nextDirection = initialDirection;
    direction = initialDirection;
    startTime = Date.now();
    pauseAccumulated = 0;

    // Spawn initial seaweeds based on difficulty
    const count = parseInt(difficultySlider.value, 10);
    for (let i = 0; i < count; i++) {
      spawnSeaweed();
    }

    render();
    setState(STATES.PLAYING);
    intervalId = setInterval(tick, TICK_MS);
  }

  // ── Pause / Resume ─────────────────────────────
  function togglePause() {
    if (gameState === STATES.PLAYING) {
      clearInterval(intervalId);
      intervalId = null;
      pauseStartTime = Date.now();
      pauseBtn.textContent = '▶️';
      setState(STATES.PAUSED);
    } else if (gameState === STATES.PAUSED) {
      pauseAccumulated += Date.now() - pauseStartTime;
      pauseBtn.textContent = '⏸️';
      setState(STATES.PLAYING);
      intervalId = setInterval(tick, TICK_MS);
    }
  }

  // ── End Game ───────────────────────────────────
  function endGame(isWin) {
    clearInterval(intervalId);
    intervalId = null;

    const elapsed = getElapsedMs();
    const finalTime = formatTime(elapsed);

    // Save to leaderboard
    const entry = { score: seaweedEaten, time: elapsed };
    saveToLeaderboard(entry);

    if (isWin) {
      winScoreEl.textContent = seaweedEaten;
      winTimeEl.textContent = finalTime;
      winLeaderboardEl.innerHTML = renderLeaderboardHTML(entry);
      setState(STATES.WIN);

      // Fire confetti
      if (typeof confetti === 'function') {
        confetti({
          particleCount: 150,
          spread: 80,
          origin: { y: 0.6 },
        });
      }
    } else {
      goScoreEl.textContent = seaweedEaten;
      goTimeEl.textContent = finalTime;
      goLeaderboardEl.innerHTML = renderLeaderboardHTML(entry);
      setState(STATES.GAME_OVER);
    }
  }

  // ── Leaderboard ────────────────────────────────
  const LB_KEY = 'seaTurtleSnake_leaderboard';

  function getLeaderboard() {
    try {
      const data = localStorage.getItem(LB_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  function saveToLeaderboard(entry) {
    try {
      const lb = getLeaderboard();
      lb.push(entry);
      // Sort: score desc, then time asc
      lb.sort((a, b) => b.score - a.score || a.time - b.time);
      // Keep top 5
      const trimmed = lb.slice(0, 5);
      localStorage.setItem(LB_KEY, JSON.stringify(trimmed));
    } catch {
      // localStorage unavailable — silently fail
    }
  }

  function renderLeaderboardHTML(currentEntry) {
    const lb = getLeaderboard();
    if (lb.length === 0) return '';

    let html = '<div class="leaderboard"><h3>Leaderboard</h3><table>';
    html += '<tr><th>#</th><th>Score</th><th>Time</th></tr>';

    for (let i = 0; i < lb.length; i++) {
      const e = lb[i];
      const isCurrent = e.score === currentEntry.score && e.time === currentEntry.time;
      const cls = isCurrent ? ' class="highlight"' : '';
      html += `<tr${cls}><td>${i + 1}</td><td>${e.score}</td><td>${formatTime(e.time)}</td></tr>`;
    }

    html += '</table></div>';
    return html;
  }

  // ── Input Handling ─────────────────────────────
  document.addEventListener('keydown', function (e) {
    const key = e.key;

    // Arrow key pressed
    if (DIRECTIONS[key]) {
      e.preventDefault(); // Prevent page scroll

      if (gameState === STATES.READY) {
        startGame(key);
        return;
      }

      if (gameState === STATES.PLAYING) {
        // Reject reverse direction (compare against current direction, not nextDirection)
        if (OPPOSITES[key] === direction) return;
        nextDirection = key;
      }
      return;
    }

    // P key for pause
    if (key === 'p' || key === 'P') {
      if (gameState === STATES.PLAYING || gameState === STATES.PAUSED) {
        togglePause();
      }
    }
  });

  // ── Pause Button ───────────────────────────────
  pauseBtn.addEventListener('click', function () {
    if (gameState === STATES.PLAYING || gameState === STATES.PAUSED) {
      togglePause();
    }
  });

  // ── Play Again Buttons ─────────────────────────
  playAgainBtns.forEach(function (btn) {
    btn.addEventListener('click', resetGame);
  });

  // ── Difficulty Slider ──────────────────────────
  difficultySlider.addEventListener('input', function () {
    difficultyLabel.textContent = difficultySlider.value;
  });

  // ── Bootstrap ──────────────────────────────────
  resetGame();
})();
