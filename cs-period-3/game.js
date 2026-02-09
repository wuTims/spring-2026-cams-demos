// game.js — Main game loop, state management, input handling

const Game = (() => {
  const GRID_SIZE = 15;
  const TICK_MS = 150;
  const DEATH_ANIM_DURATION = 2000; // 2 seconds

  let state;
  let tickInterval = null;
  let deathAnimFrame = null;
  let directionQueue = [];

  function createInitialState() {
    return {
      snake: [
        { x: 7, y: 7 },  // head
        { x: 7, y: 8 },  // body
        { x: 7, y: 9 },  // tail
      ],
      direction: 'up',
      alive: true,
      score: 0,
      apple: null,
      deathAnimating: false,
      deathProgress: 0,
      deathFlapPhase: 0,
      started: false,
    };
  }

  function init() {
    const canvas = document.getElementById('game-canvas');
    Renderer.init(canvas);

    state = createInitialState();
    spawnApple();
    updateScoreDisplay();
    updateLeaderboardDisplay();
    Renderer.render(state);

    document.addEventListener('keydown', handleKeydown);
    document.getElementById('restart-btn').addEventListener('click', restart);

    // Show start hint
    document.getElementById('start-hint').style.display = 'block';
  }

  function handleKeydown(e) {
    const keyMap = {
      ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
      w: 'up', W: 'up', s: 'down', S: 'down', a: 'left', A: 'left', d: 'right', D: 'right',
    };

    const newDir = keyMap[e.key];
    if (!newDir) return;

    e.preventDefault();

    if (!state.alive || state.deathAnimating) return;

    // Start game on first key press
    if (!state.started) {
      state.started = true;
      document.getElementById('start-hint').style.display = 'none';
      startGameLoop();
    }

    // Queue direction change — prevent multiple per tick
    // Use the last queued direction (or current) to validate
    const lastDir = directionQueue.length > 0 ? directionQueue[directionQueue.length - 1] : state.direction;

    // Allow 180° reversal per spec
    if (newDir !== lastDir) {
      directionQueue.push(newDir);
    }
  }

  function startGameLoop() {
    if (tickInterval) return;
    tickInterval = setInterval(tick, TICK_MS);
  }

  function stopGameLoop() {
    if (tickInterval) {
      clearInterval(tickInterval);
      tickInterval = null;
    }
  }

  function tick() {
    if (!state.alive) return;

    // Apply queued direction
    if (directionQueue.length > 0) {
      state.direction = directionQueue.shift();
    }

    moveSnake();
    Renderer.render(state);
    updateScoreDisplay();
  }

  function moveSnake() {
    const head = state.snake[0];
    const deltas = {
      up: { x: 0, y: -1 },
      down: { x: 0, y: 1 },
      left: { x: -1, y: 0 },
      right: { x: 1, y: 0 },
    };
    const d = deltas[state.direction];
    const newHead = { x: head.x + d.x, y: head.y + d.y };

    // Check wall collision
    if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
      die();
      return;
    }

    // Check self collision (check against current body, excluding tail which will move)
    const willGrow = newHead.x === state.apple.x && newHead.y === state.apple.y;
    const bodyToCheck = willGrow ? state.snake : state.snake.slice(0, -1);
    for (const seg of bodyToCheck) {
      if (seg.x === newHead.x && seg.y === newHead.y) {
        die();
        return;
      }
    }

    // Move: add new head
    state.snake.unshift(newHead);

    // Check apple
    if (willGrow) {
      state.score++;
      spawnApple();
    } else {
      state.snake.pop();
    }
  }

  function spawnApple() {
    const occupied = new Set(state.snake.map(s => `${s.x},${s.y}`));
    const emptyCells = [];
    for (let x = 0; x < GRID_SIZE; x++) {
      for (let y = 0; y < GRID_SIZE; y++) {
        if (!occupied.has(`${x},${y}`)) {
          emptyCells.push({ x, y });
        }
      }
    }
    if (emptyCells.length === 0) return; // Board full — win condition (unlikely)
    state.apple = emptyCells[Math.floor(Math.random() * emptyCells.length)];
  }

  function die() {
    state.alive = false;
    stopGameLoop();
    startDeathAnimation();
  }

  function startDeathAnimation() {
    state.deathAnimating = true;
    state.deathProgress = 0;
    state.deathFlapPhase = 0;
    const startTime = performance.now();

    function animate(now) {
      const elapsed = now - startTime;
      state.deathProgress = Math.min(elapsed / DEATH_ANIM_DURATION, 1);
      state.deathFlapPhase = elapsed * 0.015; // Wing flap speed

      Renderer.render(state);

      if (state.deathProgress < 1) {
        deathAnimFrame = requestAnimationFrame(animate);
      } else {
        state.deathAnimating = false;
        showDeathScreen();
      }
    }

    deathAnimFrame = requestAnimationFrame(animate);
  }

  function showDeathScreen() {
    // Update leaderboard
    if (Leaderboard.isHighScore(state.score) || state.score > 0) {
      Leaderboard.addScore(state.score);
    }
    updateLeaderboardDisplay();

    // Show overlay
    document.getElementById('final-score').textContent = state.score;
    updateDeathLeaderboard();
    document.getElementById('death-overlay').classList.add('visible');
  }

  function updateDeathLeaderboard() {
    const scores = Leaderboard.getScores();
    const list = document.getElementById('death-leaderboard');
    list.innerHTML = '';
    if (scores.length === 0) {
      list.innerHTML = '<li class="empty">No scores yet</li>';
      return;
    }
    scores.forEach((s, i) => {
      const li = document.createElement('li');
      li.textContent = `${s}`;
      const rank = document.createElement('span');
      rank.className = 'rank';
      rank.textContent = `#${i + 1}`;
      li.prepend(rank);
      if (s === state.score) {
        li.classList.add('current');
      }
      list.appendChild(li);
    });
  }

  function restart() {
    // Cancel any ongoing animation
    if (deathAnimFrame) {
      cancelAnimationFrame(deathAnimFrame);
      deathAnimFrame = null;
    }

    // Hide death overlay
    document.getElementById('death-overlay').classList.remove('visible');

    // Reset state
    state = createInitialState();
    directionQueue = [];
    spawnApple();
    updateScoreDisplay();
    updateLeaderboardDisplay();
    Renderer.render(state);

    // Show start hint again
    document.getElementById('start-hint').style.display = 'block';
  }

  function updateScoreDisplay() {
    document.getElementById('current-score').textContent = state.score;
  }

  function updateLeaderboardDisplay() {
    const scores = Leaderboard.getScores();
    const list = document.getElementById('leaderboard-list');
    list.innerHTML = '';
    if (scores.length === 0) {
      list.innerHTML = '<li class="empty">No scores yet</li>';
      return;
    }
    scores.forEach((s, i) => {
      const li = document.createElement('li');
      li.textContent = `${s}`;
      const rank = document.createElement('span');
      rank.className = 'rank';
      rank.textContent = `#${i + 1}`;
      li.prepend(rank);
      list.appendChild(li);
    });
  }

  return { init };
})();

// Start when DOM is ready
document.addEventListener('DOMContentLoaded', Game.init);
