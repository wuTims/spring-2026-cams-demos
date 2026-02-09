// ── Game Loop & Event Wiring ────────────────────────────────────────
(function () {
  let balance = STARTING_BALANCE;
  let spinning = false;

  // ── Balance management (exposed globally for cross-module access) ──
  window.getBalance = function () { return balance; };

  window.deductFromBalance = function (amount) {
    balance -= amount;
    updateBalanceDisplay();
  };

  window.addToBalance = function (amount) {
    balance += amount;
    updateBalanceDisplay();
  };

  function updateBalanceDisplay() {
    document.getElementById('balance-amount').textContent = balance;
  }

  // ── Initialize ────────────────────────────────────────────────────
  document.addEventListener('DOMContentLoaded', function () {
    Wheel.render();
    Table.render();
    wireChipSelection();
    wireActionButtons();
    wireOutsideBets();
    wireZeroCells();
  });

  // ── Chip tray selection ───────────────────────────────────────────
  function wireChipSelection() {
    const chipBtns = document.querySelectorAll('.chip-btn');
    chipBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        chipBtns.forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        Bets.setSelectedChip(parseInt(btn.dataset.value, 10));
      });
    });
  }

  // ── Action buttons ────────────────────────────────────────────────
  function wireActionButtons() {
    document.getElementById('spin-btn').addEventListener('click', handleSpin);
    document.getElementById('clear-btn').addEventListener('click', () => {
      if (!spinning) Bets.clearAll();
    });
    document.getElementById('play-again-btn').addEventListener('click', handlePlayAgain);
  }

  // ── Outside bet handlers ──────────────────────────────────────────
  function wireOutsideBets() {
    document.querySelectorAll('.outside-bet').forEach(el => {
      el.addEventListener('click', () => {
        if (spinning) return;
        const betData = resolveOutsideBet(el.dataset.bet);
        if (betData) {
          Bets.placeBet(betData.type, betData.numbers, { parentEl: el });
        }
      });

      // Right-click removal for outside bets
      el.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        const bet = Bets.findBetByParent(el);
        if (bet) Bets.removeChipAt(bet.key);
      });
    });
  }

  // ── Zero cell handlers ────────────────────────────────────────────
  function wireZeroCells() {
    document.querySelectorAll('.zero-cell').forEach(cell => {
      cell.addEventListener('click', () => {
        if (spinning) return;
        const num = cell.dataset.number; // '0' or '00'
        Bets.placeBet('straight', [num], { parentEl: cell });
      });

      cell.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        const bet = Bets.findBetByParent(cell);
        if (bet) Bets.removeChipAt(bet.key);
      });
    });
  }

  // ── Resolve outside bet type ──────────────────────────────────────
  function resolveOutsideBet(betAttr) {
    switch (betAttr) {
      case 'red':
        return { type: 'red', numbers: Object.keys(SLOT_COLOR).filter(n => SLOT_COLOR[n] === 'red') };
      case 'black':
        return { type: 'black', numbers: Object.keys(SLOT_COLOR).filter(n => SLOT_COLOR[n] === 'black') };
      case 'even':
        return { type: 'even', numbers: range(2, 36, 2) };
      case 'odd':
        return { type: 'odd', numbers: range(1, 36, 2) };
      case 'low':
        return { type: 'low', numbers: range(1, 18) };
      case 'high':
        return { type: 'high', numbers: range(19, 36) };
      case 'dozen-1':
        return { type: 'dozen', numbers: range(1, 12) };
      case 'dozen-2':
        return { type: 'dozen', numbers: range(13, 24) };
      case 'dozen-3':
        return { type: 'dozen', numbers: range(25, 36) };
      case 'column-1':
        return { type: 'column', numbers: TABLE_LAYOUT[0] }; // 3,6,9,...,36
      case 'column-2':
        return { type: 'column', numbers: TABLE_LAYOUT[1] }; // 2,5,8,...,35
      case 'column-3':
        return { type: 'column', numbers: TABLE_LAYOUT[2] }; // 1,4,7,...,34
      default:
        return null;
    }
  }

  // ── Handle spin ───────────────────────────────────────────────────
  async function handleSpin() {
    if (spinning) return;
    if (!Bets.hasBets()) return;

    spinning = true;
    document.getElementById('spin-btn').disabled = true;
    Wheel.reset();

    // Pick a random winning number
    const winIdx = Math.floor(Math.random() * WHEEL_ORDER.length);
    const winningNumber = WHEEL_ORDER[winIdx];

    // Spin the wheel (awaits until animation completes)
    await Wheel.spin(winningNumber);

    // Resolve bets
    const result = Bets.resolve(winningNumber);

    // Highlight winning/losing bets for 2 seconds
    showResults(result);

    await delay(2000);

    // Add winnings to balance
    if (result.totalWin > 0) {
      window.addToBalance(result.totalWin);
    }

    // Clean up
    clearHighlights(result);
    Bets.removeAfterRound();

    spinning = false;
    document.getElementById('spin-btn').disabled = false;

    // Check game over
    if (balance <= 0) {
      document.getElementById('game-over').classList.remove('hidden');
    }
  }

  // ── Show win/loss highlights ──────────────────────────────────────
  function showResults(result) {
    result.winningBets.forEach(bet => {
      if (bet.element) bet.element.classList.add('winner');
      if (bet.positionInfo && bet.positionInfo.parentEl) {
        bet.positionInfo.parentEl.classList.add('winner');
      }
    });
    result.losingBets.forEach(bet => {
      if (bet.element) bet.element.classList.add('loser');
    });
  }

  // ── Clear highlights ──────────────────────────────────────────────
  function clearHighlights(result) {
    result.winningBets.forEach(bet => {
      if (bet.element) bet.element.classList.remove('winner');
      if (bet.positionInfo && bet.positionInfo.parentEl) {
        bet.positionInfo.parentEl.classList.remove('winner');
      }
    });
    result.losingBets.forEach(bet => {
      if (bet.element) bet.element.classList.remove('loser');
    });
  }

  // ── Play again ────────────────────────────────────────────────────
  function handlePlayAgain() {
    balance = STARTING_BALANCE;
    updateBalanceDisplay();
    Bets.removeAfterRound();
    Wheel.reset();
    document.getElementById('result-display').innerHTML = '';
    document.getElementById('game-over').classList.add('hidden');
  }

  // ── Utilities ─────────────────────────────────────────────────────
  function range(start, end, step) {
    step = step || 1;
    const arr = [];
    for (let i = start; i <= end; i += step) arr.push(i);
    return arr;
  }

  function delay(ms) {
    return new Promise(r => setTimeout(r, ms));
  }
})();
