// ── Betting Grid & Click Detection ──────────────────────────────────
const Table = (function () {
  const EDGE_THRESHOLD = 0.22; // 22% from edge = edge/corner zone

  // ── Render the number grid ────────────────────────────────────────
  function render() {
    const grid = document.getElementById('number-grid');
    grid.innerHTML = '';

    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 12; col++) {
        const num = TABLE_LAYOUT[row][col];
        const cell = document.createElement('div');
        cell.className = 'number-cell ' + SLOT_COLOR[String(num)];
        cell.textContent = num;
        cell.dataset.number = num;
        cell.dataset.row = row;
        cell.dataset.col = col;
        grid.appendChild(cell);
      }
    }

    // Delegated click handler for number cells
    grid.addEventListener('click', handleCellClick);

    // Right-click to remove bet
    grid.addEventListener('contextmenu', handleRightClick);
  }

  // ── Handle click on a number cell ─────────────────────────────────
  // TABLE_LAYOUT reminder:
  //   col 0..11 corresponds to roulette "rows" (1-2-3), (4-5-6), ... (34-35-36)
  //   row 0..2  corresponds to the 3 numbers within each roulette row
  //   Street = all 3 numbers sharing a col → getStreetNumbers(col)
  //   Line   = all 6 numbers from two adjacent cols → getLineNumbers(col)
  //   Split horizontal = same row, adjacent cols
  //   Split vertical = same col, adjacent rows
  //   Corner = 2×2 block at (row, col), (row+1, col), (row, col+1), (row+1, col+1)
  function handleCellClick(e) {
    const cell = e.target.closest('.number-cell');
    if (!cell) return;

    const row = parseInt(cell.dataset.row, 10);
    const col = parseInt(cell.dataset.col, 10);
    const rect = cell.getBoundingClientRect();

    // Calculate click position as percentage within the cell
    const xPct = (e.clientX - rect.left) / rect.width;
    const yPct = (e.clientY - rect.top) / rect.height;

    const nearLeft   = xPct < EDGE_THRESHOLD;
    const nearRight  = xPct > (1 - EDGE_THRESHOLD);
    const nearTop    = yPct < EDGE_THRESHOLD;
    const nearBottom = yPct > (1 - EDGE_THRESHOLD);

    let betType, numbers, positionInfo;

    // ── Corner zones (all four corners of the cell) ─────────────────
    if (nearLeft && nearTop) {
      if (col > 0 && row > 0) {
        // Corner bet: 4 numbers at the intersection above-left
        numbers = getCornerNumbers(row - 1, col - 1);
        betType = 'corner';
        positionInfo = { parentEl: getCellAt(row - 1, col - 1), direction: 'corner' };
      } else if (col > 0 && row === 0) {
        // Line bet: left edge between this col and previous col, at top
        numbers = getLineNumbers(col - 1);
        betType = 'line';
        positionInfo = { parentEl: getCellAt(row, col - 1), direction: 'line' };
      } else if (col === 0 && row > 0) {
        // Street bet on this col (left edge, but at top boundary with row above)
        numbers = getStreetNumbers(col);
        betType = 'street';
        positionInfo = { parentEl: cell, direction: 'street' };
      } else {
        // col === 0, row === 0: top-left of entire grid → street on col 0
        numbers = getStreetNumbers(col);
        betType = 'street';
        positionInfo = { parentEl: cell, direction: 'street' };
      }
    } else if (nearRight && nearTop) {
      if (col < 11 && row > 0) {
        // Corner bet: 4 numbers at the intersection above-right
        numbers = getCornerNumbers(row - 1, col);
        betType = 'corner';
        positionInfo = { parentEl: cell, direction: 'corner' };
      } else if (col < 11 && row === 0) {
        // Line bet: right edge between this col and next col, at top
        numbers = getLineNumbers(col);
        betType = 'line';
        positionInfo = { parentEl: cell, direction: 'line' };
      } else if (col === 11 && row > 0) {
        // Split with cell above
        numbers = getSplitNumbersV(row - 1, col);
        betType = 'split';
        positionInfo = { parentEl: getCellAt(row - 1, col), direction: 'vertical' };
      } else {
        // col === 11, row === 0: straight
        numbers = [getNumberAt(row, col)];
        betType = 'straight';
        positionInfo = { parentEl: cell };
      }
    } else if (nearLeft && nearBottom) {
      if (col > 0 && row < 2) {
        // Corner bet: 4 numbers at the intersection below-left
        numbers = getCornerNumbers(row, col - 1);
        betType = 'corner';
        positionInfo = { parentEl: cell, direction: 'corner' };
      } else if (col > 0 && row === 2) {
        // Line bet: left edge between this col and previous col, at bottom
        numbers = getLineNumbers(col - 1);
        betType = 'line';
        positionInfo = { parentEl: getCellAt(row, col - 1), direction: 'line' };
      } else if (col === 0 && row < 2) {
        // Street bet on this col
        numbers = getStreetNumbers(col);
        betType = 'street';
        positionInfo = { parentEl: cell, direction: 'street' };
      } else {
        // col === 0, row === 2: bottom-left of entire grid → street on col 0
        numbers = getStreetNumbers(col);
        betType = 'street';
        positionInfo = { parentEl: cell, direction: 'street' };
      }
    } else if (nearRight && nearBottom) {
      if (col < 11 && row < 2) {
        // Corner bet: 4 numbers at the intersection below-right
        numbers = getCornerNumbers(row, col);
        betType = 'corner';
        positionInfo = { parentEl: cell, direction: 'corner' };
      } else if (col < 11 && row === 2) {
        // Line bet: right edge between this col and next col, at bottom
        numbers = getLineNumbers(col);
        betType = 'line';
        positionInfo = { parentEl: cell, direction: 'line' };
      } else if (col === 11 && row < 2) {
        // Split with cell below
        numbers = getSplitNumbersV(row, col);
        betType = 'split';
        positionInfo = { parentEl: cell, direction: 'vertical' };
      } else {
        // col === 11, row === 2: straight
        numbers = [getNumberAt(row, col)];
        betType = 'straight';
        positionInfo = { parentEl: cell };
      }

    // ── Edge zones (not corners) ────────────────────────────────────
    } else if (nearLeft) {
      if (col === 0) {
        // Left edge of leftmost column → street bet
        numbers = getStreetNumbers(col);
        betType = 'street';
        positionInfo = { parentEl: cell, direction: 'street' };
      } else {
        // Left edge → split with left neighbor
        numbers = getSplitNumbersH(row, col - 1);
        betType = 'split';
        positionInfo = { parentEl: getCellAt(row, col - 1), direction: 'horizontal' };
      }
    } else if (nearRight) {
      if (col < 11) {
        // Right edge → split with right neighbor
        numbers = getSplitNumbersH(row, col);
        betType = 'split';
        positionInfo = { parentEl: cell, direction: 'horizontal' };
      } else {
        // Right edge of rightmost column → straight
        numbers = [getNumberAt(row, col)];
        betType = 'straight';
        positionInfo = { parentEl: cell };
      }
    } else if (nearTop) {
      if (row > 0) {
        // Top edge → split with cell above
        numbers = getSplitNumbersV(row - 1, col);
        betType = 'split';
        positionInfo = { parentEl: getCellAt(row - 1, col), direction: 'vertical' };
      } else {
        numbers = [getNumberAt(row, col)];
        betType = 'straight';
        positionInfo = { parentEl: cell };
      }
    } else if (nearBottom) {
      if (row < 2) {
        // Bottom edge → split with cell below
        numbers = getSplitNumbersV(row, col);
        betType = 'split';
        positionInfo = { parentEl: cell, direction: 'vertical' };
      } else {
        numbers = [getNumberAt(row, col)];
        betType = 'straight';
        positionInfo = { parentEl: cell };
      }

    // ── Center of cell ──────────────────────────────────────────────
    } else {
      numbers = [getNumberAt(row, col)];
      betType = 'straight';
      positionInfo = { parentEl: cell };
    }

    Bets.placeBet(betType, numbers, positionInfo);
  }

  // ── Right-click: remove a bet ─────────────────────────────────────
  function handleRightClick(e) {
    e.preventDefault();
    const cell = e.target.closest('.number-cell');
    if (!cell) return;

    const bet = Bets.findBetByParent(cell);
    if (bet) {
      Bets.removeChipAt(bet.key);
    }
  }

  // ── Helper: get number at grid position ───────────────────────────
  function getNumberAt(row, col) {
    if (row < 0 || row > 2 || col < 0 || col > 11) return null;
    return TABLE_LAYOUT[row][col];
  }

  // ── Helper: get cell DOM element at position ──────────────────────
  function getCellAt(row, col) {
    return document.querySelector(
      `.number-cell[data-row="${row}"][data-col="${col}"]`
    );
  }

  // ── Split: two horizontal neighbors (same row, adjacent cols) ─────
  function getSplitNumbersH(row, col) {
    return [getNumberAt(row, col), getNumberAt(row, col + 1)];
  }

  // ── Split: two vertical neighbors (same col, adjacent rows) ──────
  function getSplitNumbersV(row, col) {
    return [getNumberAt(row, col), getNumberAt(row + 1, col)];
  }

  // ── Street: 3 numbers in one TABLE_LAYOUT column ─────────────────
  // col 0 = (1,2,3), col 1 = (4,5,6), etc.
  function getStreetNumbers(col) {
    return [TABLE_LAYOUT[0][col], TABLE_LAYOUT[1][col], TABLE_LAYOUT[2][col]];
  }

  // ── Corner: 4 numbers at intersection of (row,col) ───────────────
  function getCornerNumbers(row, col) {
    return [
      getNumberAt(row, col),
      getNumberAt(row, col + 1),
      getNumberAt(row + 1, col),
      getNumberAt(row + 1, col + 1)
    ];
  }

  // ── Line: 6 numbers from two adjacent TABLE_LAYOUT columns ───────
  // Combines street at col and street at col+1
  function getLineNumbers(col) {
    return [
      ...getStreetNumbers(col),
      ...getStreetNumbers(col + 1)
    ];
  }

  return { render };
})();
