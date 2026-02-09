// ── Bet Tracking & Payout Resolution ────────────────────────────────
const Bets = (function () {
  let bets = [];            // { type, numbers, amount, key, element }
  let selectedChip = 1;     // default denomination

  // ── Canonical key for dedup ───────────────────────────────────────
  function betKey(type, numbers) {
    if (Array.isArray(numbers)) {
      return type + '-' + numbers.slice().sort((a, b) => {
        return String(a).localeCompare(String(b), undefined, { numeric: true });
      }).join('-');
    }
    return type + '-' + numbers;
  }

  // ── Place a bet ───────────────────────────────────────────────────
  function placeBet(type, numbers, positionInfo) {
    const amount = selectedChip;
    if (window.getBalance() < amount) return false;

    const key = betKey(type, numbers);

    // Find existing bet to stack
    let existing = bets.find(b => b.key === key);
    if (existing) {
      existing.amount += amount;
      updateChipLabel(existing);
    } else {
      const bet = { type, numbers, amount, key, element: null, positionInfo };
      bets.push(bet);
      existing = bet;
      renderChipOnTable(bet);
    }

    window.deductFromBalance(amount);
    return true;
  }

  // ── Render chip visual on the table ───────────────────────────────
  function renderChipOnTable(bet) {
    const chip = document.createElement('div');
    chip.className = 'placed-chip';
    chip.dataset.betKey = bet.key;
    chip.style.background = CHIP_COLORS[selectedChip] || CHIP_COLORS[1];
    chip.textContent = '$' + bet.amount;

    // Position the chip based on bet type and position info
    const pos = bet.positionInfo;
    if (pos && pos.parentEl) {
      pos.parentEl.style.position = 'relative';
      chip.style.position = 'absolute';

      switch (bet.type) {
        case 'straight':
          chip.style.top = '50%';
          chip.style.left = '50%';
          chip.style.transform = 'translate(-50%, -50%)';
          break;
        case 'split':
          if (pos.direction === 'horizontal') {
            chip.style.top = '50%';
            chip.style.right = '-14px';
            chip.style.transform = 'translateY(-50%)';
          } else {
            chip.style.bottom = '-14px';
            chip.style.left = '50%';
            chip.style.transform = 'translateX(-50%)';
          }
          break;
        case 'street':
          chip.style.top = '50%';
          chip.style.left = '-14px';
          chip.style.transform = 'translateY(-50%)';
          break;
        case 'corner':
          chip.style.bottom = '-14px';
          chip.style.right = '-14px';
          break;
        case 'line':
          chip.style.bottom = '-14px';
          chip.style.left = '-14px';
          break;
        default:
          chip.style.top = '50%';
          chip.style.left = '50%';
          chip.style.transform = 'translate(-50%, -50%)';
      }

      pos.parentEl.appendChild(chip);
      bet.element = chip;
    }
  }

  // ── Update chip label when stacking ───────────────────────────────
  function updateChipLabel(bet) {
    if (bet.element) {
      bet.element.textContent = '$' + bet.amount;
    }
  }

  // ── Resolve bets after spin ───────────────────────────────────────
  function resolve(winningNumber) {
    const winStr = String(winningNumber);
    let totalWin = 0;
    const winningBets = [];
    const losingBets = [];

    bets.forEach(bet => {
      if (doesBetWin(bet, winStr)) {
        const payout = bet.amount * PAYOUTS[bet.type];
        totalWin += payout;
        winningBets.push(bet);
      } else {
        losingBets.push(bet);
      }
    });

    return { totalWin, winningBets, losingBets };
  }

  // ── Check if a bet wins ───────────────────────────────────────────
  function doesBetWin(bet, winStr) {
    const winNum = parseInt(winStr, 10); // NaN for '00'

    switch (bet.type) {
      case 'straight':
      case 'split':
      case 'street':
      case 'corner':
      case 'line':
        return bet.numbers.map(String).includes(winStr);

      case 'red':
        return SLOT_COLOR[winStr] === 'red';
      case 'black':
        return SLOT_COLOR[winStr] === 'black';

      case 'even':
        return winStr !== '0' && winStr !== '00' && winNum % 2 === 0;
      case 'odd':
        return winStr !== '0' && winStr !== '00' && winNum % 2 === 1;

      case 'low':
        return winNum >= 1 && winNum <= 18;
      case 'high':
        return winNum >= 19 && winNum <= 36;

      case 'dozen':
        if (winStr === '0' || winStr === '00') return false;
        const dozen = bet.numbers; // [1..12], [13..24], or [25..36]
        return dozen.map(String).includes(winStr);

      case 'column':
        if (winStr === '0' || winStr === '00') return false;
        return bet.numbers.map(String).includes(winStr);

      default:
        return false;
    }
  }

  // ── Clear all bets (refund) ───────────────────────────────────────
  function clearAll() {
    let refund = 0;
    bets.forEach(bet => {
      refund += bet.amount;
      if (bet.element) bet.element.remove();
    });
    bets = [];
    window.addToBalance(refund);
  }

  // ── Remove bets after a round ─────────────────────────────────────
  function removeAfterRound() {
    bets.forEach(bet => {
      if (bet.element) bet.element.remove();
    });
    bets = [];
  }

  // ── Chip selection ────────────────────────────────────────────────
  function setSelectedChip(value) {
    selectedChip = value;
  }

  function getSelectedChip() {
    return selectedChip;
  }

  // ── Remove chip at position (right-click) ─────────────────────────
  function removeChipAt(key) {
    const idx = bets.findIndex(b => b.key === key);
    if (idx === -1) return;
    const bet = bets[idx];
    window.addToBalance(bet.amount);
    if (bet.element) bet.element.remove();
    bets.splice(idx, 1);
  }

  // ── Has any bets? ─────────────────────────────────────────────────
  function hasBets() {
    return bets.length > 0;
  }

  // ── Find bet at a given element (for right-click removal) ─────────
  function findBetByParent(el) {
    return bets.find(b => b.positionInfo && b.positionInfo.parentEl === el);
  }

  return {
    placeBet,
    resolve,
    clearAll,
    removeAfterRound,
    setSelectedChip,
    getSelectedChip,
    removeChipAt,
    hasBets,
    findBetByParent
  };
})();
