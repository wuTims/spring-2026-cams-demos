// ── Wheel Rendering & Animation ─────────────────────────────────────
const Wheel = (function () {
  const wheelEl    = () => document.getElementById('wheel');
  const ballEl     = () => document.getElementById('ball');
  const resultEl   = () => document.getElementById('result-display');
  const containerEl = () => document.getElementById('wheel-container');

  let currentRotation = 0;

  // ── Render conic-gradient wheel ───────────────────────────────────
  function render() {
    const w = wheelEl();
    const segDeg = DEGREES_PER_SLOT;
    const colorMap = { red: '#C62828', black: '#212121', green: '#2E7D32' };

    // Build conic-gradient stops
    let stops = [];
    WHEEL_ORDER.forEach((num, i) => {
      const color = colorMap[SLOT_COLOR[num]];
      const start = (i * segDeg).toFixed(4);
      const end   = ((i + 1) * segDeg).toFixed(4);
      stops.push(`${color} ${start}deg ${end}deg`);
    });

    w.style.background = `conic-gradient(from 0deg, ${stops.join(', ')})`;

    // Place number labels
    w.querySelectorAll('.wheel-number').forEach(el => el.remove());
    const radius = 155; // distance from center for labels
    WHEEL_ORDER.forEach((num, i) => {
      const midAngle = (i + 0.5) * segDeg;
      const rad = (midAngle - 90) * (Math.PI / 180);
      const x = 175 + radius * Math.cos(rad); // 175 = half of 350px wheel
      const y = 175 + radius * Math.sin(rad);

      const span = document.createElement('span');
      span.className = 'wheel-number';
      span.textContent = num;
      span.style.left = x + 'px';
      span.style.top  = y + 'px';
      span.style.transform = `translate(-50%, -50%) rotate(${midAngle}deg)`;
      w.appendChild(span);
    });
  }

  // ── Spin to a winning number ──────────────────────────────────────
  function spin(winningNumber) {
    return new Promise((resolve) => {
      const w = wheelEl();
      const b = ballEl();

      // Find the index of the winning number in WHEEL_ORDER
      const winIdx = WHEEL_ORDER.indexOf(String(winningNumber));
      if (winIdx === -1) { resolve(); return; }

      // The pointer is at the top (0°/360°). To land on slot winIdx,
      // the wheel must rotate so that slot's midpoint aligns with 0°.
      const slotMidAngle = (winIdx + 0.5) * DEGREES_PER_SLOT;
      // Wheel rotates clockwise; to bring slotMidAngle to 0° (top), we need
      // totalRotation such that totalRotation mod 360 = 360 - slotMidAngle
      const targetOffset = 360 - slotMidAngle;

      // Add 5-8 extra full rotations for visual effect
      const extraSpins = (5 + Math.floor(Math.random() * 4)) * 360;

      // Calculate the target: must be greater than currentRotation
      let target = currentRotation + extraSpins + targetOffset;
      // Adjust so the offset portion is correct
      const currentMod = currentRotation % 360;
      target = currentRotation + extraSpins + ((targetOffset - currentMod + 360) % 360);
      if (target <= currentRotation) target += 360;

      currentRotation = target;

      // Trigger spin
      w.style.transform = `rotate(${currentRotation}deg)`;

      // Ball animation: starts 1.5s after spin, takes ~2.5s
      setTimeout(() => animateBall(winIdx), 1500);

      // Listen for transition end
      const onEnd = () => {
        w.removeEventListener('transitionend', onEnd);
        // Show result after a brief delay for the ball to settle
        setTimeout(() => {
          showResult(winningNumber);
          resolve();
        }, 500);
      };
      w.addEventListener('transitionend', onEnd);

      // Fallback timeout in case transitionend doesn't fire
      setTimeout(() => {
        w.removeEventListener('transitionend', onEnd);
        showResult(winningNumber);
        resolve();
      }, 5000);
    });
  }

  // ── Ball animation ────────────────────────────────────────────────
  function animateBall(winIdx) {
    const b = ballEl();
    const container = containerEl();
    const containerSize = container.offsetWidth;
    const center = containerSize / 2;

    // Start: ball appears at the rim (top)
    b.style.transition = 'none';
    b.style.left = (center - 6) + 'px'; // 6 = half ball width
    b.style.top  = '8px';
    b.classList.add('visible');

    // After a frame, transition to final position
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        // Final position: near the rim at the winning slot's current visual angle
        // The wheel has rotated, so the winning slot is at the top (pointer).
        // The ball should land at the top area (the pointer position).
        const finalRadius = (containerSize / 2) - 30; // slightly inside rim
        // The winning slot is at the top after spin, so angle ≈ -90° (top)
        const finalAngle = -90 * (Math.PI / 180);
        const finalX = center + finalRadius * Math.cos(finalAngle) - 6;
        const finalY = center + finalRadius * Math.sin(finalAngle) - 6;

        b.style.transition = 'top 1.5s cubic-bezier(0.25, 0.46, 0.45, 0.94), left 1.5s cubic-bezier(0.25, 0.46, 0.45, 0.94), opacity 0.3s ease';
        b.style.left = finalX + 'px';
        b.style.top  = finalY + 'px';
      });
    });
  }

  // ── Show result ───────────────────────────────────────────────────
  function showResult(winningNumber) {
    const r = resultEl();
    const color = SLOT_COLOR[String(winningNumber)];
    r.innerHTML = `<span class="result-number ${color}">${winningNumber}</span>`;
  }

  // ── Reset for next round ──────────────────────────────────────────
  function reset() {
    const b = ballEl();
    b.classList.remove('visible');
    b.style.transition = 'opacity 0.3s ease';
    b.style.opacity = '0';
    setTimeout(() => {
      b.style.transition = '';
      b.style.opacity = '';
      b.classList.remove('visible');
    }, 300);
  }

  return { render, spin, reset };
})();
