// renderer.js — Canvas drawing (grid, snake, apple, walls, bird, death animation)

const Renderer = (() => {
  const GRID_SIZE = 15;
  const CELL_SIZE = 30;
  const WALL_SIZE = 16;
  const CANVAS_SIZE = GRID_SIZE * CELL_SIZE + WALL_SIZE * 2;

  const RAINBOW = ['#e74c3c', '#e67e22', '#f1c40f', '#2ecc71', '#3498db', '#8e44ad', '#9b59b6'];

  const GRASS_LIGHT = '#4a8c3f';
  const GRASS_DARK = '#3d7a33';

  let canvas, ctx;

  function init(canvasEl) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    canvas.width = CANVAS_SIZE;
    canvas.height = CANVAS_SIZE;
  }

  function clear() {
    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
  }

  function drawGrass() {
    for (let row = 0; row < GRID_SIZE; row++) {
      for (let col = 0; col < GRID_SIZE; col++) {
        ctx.fillStyle = (row + col) % 2 === 0 ? GRASS_LIGHT : GRASS_DARK;
        ctx.fillRect(
          WALL_SIZE + col * CELL_SIZE,
          WALL_SIZE + row * CELL_SIZE,
          CELL_SIZE,
          CELL_SIZE
        );
      }
    }
  }

  function drawWalls() {
    const brickW = 16;
    const brickH = 8;
    const colors = ['#8B4513', '#A0522D', '#6B3410', '#7B3F00'];
    const mortarColor = '#C0A080';

    // Fill entire canvas with mortar color first, then draw bricks on walls
    ctx.fillStyle = mortarColor;
    // Top wall
    ctx.fillRect(0, 0, CANVAS_SIZE, WALL_SIZE);
    // Bottom wall
    ctx.fillRect(0, CANVAS_SIZE - WALL_SIZE, CANVAS_SIZE, WALL_SIZE);
    // Left wall
    ctx.fillRect(0, 0, WALL_SIZE, CANVAS_SIZE);
    // Right wall
    ctx.fillRect(CANVAS_SIZE - WALL_SIZE, 0, WALL_SIZE, CANVAS_SIZE);

    // Draw brick pattern on all four walls
    const drawBrickRow = (startX, startY, width, height, isOffset) => {
      const offsetX = isOffset ? brickW / 2 : 0;
      for (let x = startX - offsetX; x < startX + width; x += brickW + 1) {
        const drawX = Math.max(x, startX);
        const drawW = Math.min(x + brickW, startX + width) - drawX;
        if (drawW <= 0) continue;
        const colorIdx = Math.abs(Math.floor(x / brickW) + Math.floor(startY / brickH)) % colors.length;
        ctx.fillStyle = colors[colorIdx];
        ctx.fillRect(drawX, startY, drawW, brickH - 1);
      }
    };

    // Top and bottom walls
    for (let y = 0; y < WALL_SIZE; y += brickH) {
      const isOffset = (y / brickH) % 2 === 1;
      drawBrickRow(0, y, CANVAS_SIZE, brickH, isOffset);
      drawBrickRow(0, CANVAS_SIZE - WALL_SIZE + y, CANVAS_SIZE, brickH, isOffset);
    }
    // Left and right walls (only the middle part, corners already covered)
    for (let y = WALL_SIZE; y < CANVAS_SIZE - WALL_SIZE; y += brickH) {
      const isOffset = (y / brickH) % 2 === 1;
      drawBrickRow(0, y, WALL_SIZE, brickH, isOffset);
      drawBrickRow(CANVAS_SIZE - WALL_SIZE, y, WALL_SIZE, brickH, isOffset);
    }

    // Inner border highlight
    ctx.strokeStyle = '#5a2d0c';
    ctx.lineWidth = 2;
    ctx.strokeRect(WALL_SIZE - 1, WALL_SIZE - 1, GRID_SIZE * CELL_SIZE + 2, GRID_SIZE * CELL_SIZE + 2);
  }

  function cellToPixel(x, y) {
    return {
      px: WALL_SIZE + x * CELL_SIZE,
      py: WALL_SIZE + y * CELL_SIZE
    };
  }

  function drawApple(apple) {
    const { px, py } = cellToPixel(apple.x, apple.y);
    const cx = px + CELL_SIZE / 2;
    const cy = py + CELL_SIZE / 2;
    const r = CELL_SIZE * 0.4;

    // Apple body
    ctx.beginPath();
    ctx.arc(cx, cy + 2, r, 0, Math.PI * 2);
    ctx.fillStyle = '#e74c3c';
    ctx.fill();

    // Shine
    ctx.beginPath();
    ctx.arc(cx - r * 0.3, cy - r * 0.2 + 2, r * 0.25, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.fill();

    // Stem
    ctx.beginPath();
    ctx.moveTo(cx, cy - r + 2);
    ctx.quadraticCurveTo(cx + 2, cy - r - 4, cx + 1, cy - r - 6);
    ctx.strokeStyle = '#5D4037';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Leaf
    ctx.beginPath();
    ctx.ellipse(cx + 4, cy - r - 2, 5, 3, Math.PI / 4, 0, Math.PI * 2);
    ctx.fillStyle = '#27ae60';
    ctx.fill();
  }

  function drawSnakeSegment(x, y, colorIndex, isHead, direction, prevDir, nextDir, isTail) {
    const { px, py } = cellToPixel(x, y);
    const cx = px + CELL_SIZE / 2;
    const cy = py + CELL_SIZE / 2;
    const segR = CELL_SIZE * 0.45;

    if (isHead) {
      drawSnakeHead(cx, cy, segR, direction);
      return;
    }

    // Body segment — rounded rectangle with rainbow color
    const color = RAINBOW[colorIndex % RAINBOW.length];
    ctx.fillStyle = color;

    const r = 4; // corner radius
    const size = CELL_SIZE * 0.9;
    const offset = (CELL_SIZE - size) / 2;

    ctx.beginPath();
    roundRect(ctx, px + offset, py + offset, size, size, r);
    ctx.fill();

    // Subtle inner highlight
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.beginPath();
    ctx.arc(cx - 2, cy - 2, segR * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawSnakeHead(cx, cy, r, direction) {
    ctx.save();
    ctx.translate(cx, cy);

    // Rotate based on direction
    const angles = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 };
    ctx.rotate(angles[direction] || 0);

    // Head shape (facing up by default)
    const headR = r * 1.1;
    ctx.beginPath();
    ctx.arc(0, 0, headR, 0, Math.PI * 2);
    ctx.fillStyle = '#2ecc71';
    ctx.fill();
    ctx.strokeStyle = '#27ae60';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Eyes
    const eyeOffsetX = headR * 0.4;
    const eyeOffsetY = -headR * 0.25;
    const eyeR = headR * 0.28;
    const pupilR = eyeR * 0.55;

    // Left eye white
    ctx.beginPath();
    ctx.arc(-eyeOffsetX, eyeOffsetY, eyeR, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Left pupil
    ctx.beginPath();
    ctx.arc(-eyeOffsetX + 1, eyeOffsetY - 1, pupilR, 0, Math.PI * 2);
    ctx.fillStyle = '#111';
    ctx.fill();

    // Left eye shine
    ctx.beginPath();
    ctx.arc(-eyeOffsetX - 1, eyeOffsetY - 2, pupilR * 0.4, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();

    // Right eye white
    ctx.beginPath();
    ctx.arc(eyeOffsetX, eyeOffsetY, eyeR, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Right pupil
    ctx.beginPath();
    ctx.arc(eyeOffsetX + 1, eyeOffsetY - 1, pupilR, 0, Math.PI * 2);
    ctx.fillStyle = '#111';
    ctx.fill();

    // Right eye shine
    ctx.beginPath();
    ctx.arc(eyeOffsetX - 1, eyeOffsetY - 2, pupilR * 0.4, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();

    // Goofy smile
    ctx.beginPath();
    ctx.arc(0, headR * 0.15, headR * 0.4, 0.1, Math.PI - 0.1);
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Tongue sticking out
    ctx.beginPath();
    ctx.moveTo(2, headR * 0.35);
    ctx.quadraticCurveTo(4, headR * 0.9, 0, headR * 1.05);
    ctx.quadraticCurveTo(-4, headR * 0.9, -2, headR * 0.35);
    ctx.fillStyle = '#e74c3c';
    ctx.fill();

    // Tongue line
    ctx.beginPath();
    ctx.moveTo(0, headR * 0.5);
    ctx.lineTo(0, headR * 0.95);
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    ctx.restore();
  }

  function drawSnake(snake, direction) {
    // Draw body segments from tail to head so head is on top
    for (let i = snake.length - 1; i >= 0; i--) {
      const seg = snake[i];
      const isHead = i === 0;
      const colorIndex = i;
      drawSnakeSegment(seg.x, seg.y, colorIndex, isHead, direction);
    }
  }

  // ── Bird Death Animation ──

  function drawBird(birdX, birdY, flapPhase) {
    ctx.save();
    ctx.translate(birdX, birdY);

    const bodyW = 40;
    const bodyH = 24;

    // Body
    ctx.beginPath();
    ctx.ellipse(0, 0, bodyW / 2, bodyH / 2, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#2c3e50';
    ctx.fill();

    // Head
    ctx.beginPath();
    ctx.arc(bodyW / 2 - 4, -6, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#2c3e50';
    ctx.fill();

    // Eye
    ctx.beginPath();
    ctx.arc(bodyW / 2 + 2, -8, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bodyW / 2 + 3, -8, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = '#111';
    ctx.fill();

    // Beak
    ctx.beginPath();
    ctx.moveTo(bodyW / 2 + 8, -6);
    ctx.lineTo(bodyW / 2 + 18, -4);
    ctx.lineTo(bodyW / 2 + 8, -2);
    ctx.closePath();
    ctx.fillStyle = '#e67e22';
    ctx.fill();

    // Wings — flap using sin wave
    const wingAngle = Math.sin(flapPhase) * 0.6;

    // Left wing
    ctx.save();
    ctx.translate(-4, -bodyH / 2 + 4);
    ctx.rotate(-wingAngle - 0.3);
    ctx.beginPath();
    ctx.ellipse(0, -14, 10, 18, -0.2, 0, Math.PI * 2);
    ctx.fillStyle = '#34495e';
    ctx.fill();
    ctx.restore();

    // Right wing
    ctx.save();
    ctx.translate(4, -bodyH / 2 + 4);
    ctx.rotate(wingAngle + 0.3);
    ctx.beginPath();
    ctx.ellipse(0, -14, 10, 18, 0.2, 0, Math.PI * 2);
    ctx.fillStyle = '#34495e';
    ctx.fill();
    ctx.restore();

    // Talons
    ctx.strokeStyle = '#555';
    ctx.lineWidth = 2;
    // Left talon
    ctx.beginPath();
    ctx.moveTo(-6, bodyH / 2);
    ctx.lineTo(-8, bodyH / 2 + 10);
    ctx.lineTo(-12, bodyH / 2 + 14);
    ctx.moveTo(-8, bodyH / 2 + 10);
    ctx.lineTo(-4, bodyH / 2 + 14);
    ctx.stroke();
    // Right talon
    ctx.beginPath();
    ctx.moveTo(6, bodyH / 2);
    ctx.lineTo(8, bodyH / 2 + 10);
    ctx.lineTo(12, bodyH / 2 + 14);
    ctx.moveTo(8, bodyH / 2 + 10);
    ctx.lineTo(4, bodyH / 2 + 14);
    ctx.stroke();

    ctx.restore();
  }

  function drawDeathAnimation(snake, direction, progress, flapPhase) {
    // Bird flies from right side to snake head, grabs it, then carries it up-right off screen
    const headPos = cellToPixel(snake[0].x, snake[0].y);
    const headCx = headPos.px + CELL_SIZE / 2;
    const headCy = headPos.py + CELL_SIZE / 2;

    const enterPhase = Math.min(progress / 0.35, 1); // 0-35%: bird flies in
    const grabPhase = Math.max(0, Math.min((progress - 0.35) / 0.15, 1)); // 35-50%: grab
    const carryPhase = Math.max(0, Math.min((progress - 0.5) / 0.5, 1)); // 50-100%: carry away

    // Bird position
    let birdX, birdY;
    if (progress < 0.35) {
      // Flying in from top-right
      const startX = CANVAS_SIZE + 60;
      const startY = -60;
      birdX = startX + (headCx - startX) * easeOutCubic(enterPhase);
      birdY = startY + (headCy - 40 - startY) * easeOutCubic(enterPhase);
    } else if (progress < 0.5) {
      // Hovering over snake head
      birdX = headCx;
      birdY = headCy - 40 + Math.sin(grabPhase * Math.PI * 4) * 3;
    } else {
      // Carrying snake away up-right
      const ex = easeInCubic(carryPhase);
      birdX = headCx + (CANVAS_SIZE + 100 - headCx) * ex;
      birdY = (headCy - 40) + (-120 - (headCy - 40)) * ex;
    }

    // Draw snake being carried (only during carry phase)
    if (progress >= 0.5) {
      drawCarriedSnake(snake, direction, birdX, birdY + 40, carryPhase);
    } else {
      // Draw stationary snake
      drawSnake(snake, direction);
    }

    drawBird(birdX, birdY, flapPhase);
  }

  function drawCarriedSnake(snake, direction, attachX, attachY, carryProgress) {
    // Snake dangles from bird's talons, swaying
    const sway = Math.sin(carryProgress * Math.PI * 6) * 8;

    ctx.save();
    ctx.translate(attachX, attachY);
    ctx.rotate(Math.sin(carryProgress * Math.PI * 3) * 0.15);

    // Draw segments dangling down
    for (let i = 0; i < snake.length; i++) {
      const segY = i * (CELL_SIZE * 0.7);
      const segX = sway * Math.sin(i * 0.5 + carryProgress * Math.PI * 4) * 0.5;
      const color = i === 0 ? '#2ecc71' : RAINBOW[i % RAINBOW.length];

      ctx.beginPath();
      ctx.arc(segX, segY, CELL_SIZE * 0.4, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();

      if (i === 0) {
        // Simple head with X eyes (dead)
        ctx.fillStyle = '#333';
        ctx.font = 'bold 8px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('X X', segX, segY + 3);
      }
    }

    ctx.restore();
  }

  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInCubic(t) { return t * t * t; }

  // ── Main render function ──

  function render(state) {
    clear();
    drawGrass();
    drawWalls();

    if (state.deathAnimating) {
      drawApple(state.apple);
      drawDeathAnimation(state.snake, state.direction, state.deathProgress, state.deathFlapPhase);
    } else {
      drawApple(state.apple);
      drawSnake(state.snake, state.direction);
    }
  }

  return { init, render, CANVAS_SIZE, CELL_SIZE, WALL_SIZE, GRID_SIZE };
})();
