/* ============================================
   Pixel Slots — UI Layer (all DOM interaction)
   ============================================ */

// --- Symbol Display Map ---
var SYMBOL_DISPLAY = {
  cherry: '🍒',
  lemon:  '🍋',
  orange: '🍊',
  plum:   '🍑',
  bar:    'BAR',
  seven:  '7'
};

// --- DOM References ---
var DOM = {};

function cacheDom() {
  DOM.machine      = document.getElementById('machine');
  DOM.balance      = document.getElementById('balance');
  DOM.betButtons   = document.getElementById('bet-buttons');
  DOM.winPercent   = document.getElementById('win-percent');
  DOM.resultDisplay = document.getElementById('result-display');
  DOM.leverArea    = document.getElementById('lever-area');
  DOM.leverShaft   = document.getElementById('lever-shaft');
  DOM.leverKnob    = document.getElementById('lever-knob');
  DOM.gameOverOverlay = document.getElementById('game-over-overlay');
  DOM.resetBtn     = document.getElementById('reset-btn');
  DOM.reels        = [];
  DOM.symbols      = [[], [], []];

  for (var r = 0; r < 3; r++) {
    DOM.reels[r] = document.querySelector('.reel[data-reel="' + r + '"]');
    DOM.symbols[r][0] = DOM.reels[r].querySelector('[data-row="top"]');
    DOM.symbols[r][1] = DOM.reels[r].querySelector('[data-row="mid"]');
    DOM.symbols[r][2] = DOM.reels[r].querySelector('[data-row="bot"]');
  }
}

// --- Rendering ---
var animatedBalance = null;
var balanceAnimFrame = null;

function renderBalance(animate) {
  var target = gameState.playerBalance;

  if (animate && animatedBalance !== null && animatedBalance !== target) {
    // Animate from current displayed value to target
    var start = animatedBalance;
    var diff = target - start;
    var startTime = performance.now();
    var duration = 400;

    if (balanceAnimFrame) cancelAnimationFrame(balanceAnimFrame);

    function tick(now) {
      var elapsed = now - startTime;
      var progress = Math.min(elapsed / duration, 1);
      // Ease-out quad
      var eased = 1 - (1 - progress) * (1 - progress);
      var current = Math.round(start + diff * eased);
      DOM.balance.textContent = '$' + current;
      animatedBalance = current;

      if (progress < 1) {
        balanceAnimFrame = requestAnimationFrame(tick);
      } else {
        animatedBalance = target;
        DOM.balance.textContent = '$' + target;
      }
    }

    balanceAnimFrame = requestAnimationFrame(tick);
  } else {
    animatedBalance = target;
    DOM.balance.textContent = '$' + target;
  }
}

function renderBetButtons() {
  var btns = DOM.betButtons.querySelectorAll('.bet-btn');
  for (var i = 0; i < btns.length; i++) {
    var amount = parseInt(btns[i].getAttribute('data-bet'), 10);
    btns[i].classList.toggle('active', amount === gameState.currentBet);
    btns[i].disabled = amount > gameState.playerBalance;
  }
}

function renderWinPercent() {
  var pct = (getEffectiveWinPercent() * 100).toFixed(1);
  DOM.winPercent.textContent = 'Win Rate: ' + pct + '%';
}

function setSymbol(reelIndex, rowIndex, symbolName) {
  var display = SYMBOL_DISPLAY[symbolName] || symbolName;
  DOM.symbols[reelIndex][rowIndex].textContent = display;
}

function renderReels(grid) {
  for (var r = 0; r < 3; r++) {
    for (var row = 0; row < 3; row++) {
      setSymbol(r, row, grid[r][row]);
    }
  }
}

function setControlsEnabled(enabled) {
  if (enabled) {
    DOM.machine.classList.remove('controls-disabled');
    DOM.leverArea.classList.remove('disabled');
  } else {
    DOM.machine.classList.add('controls-disabled');
    DOM.leverArea.classList.add('disabled');
  }
}

// --- Reel Animation ---
var SPIN_SYMBOL_COUNT = 14; // Number of random symbols in the strip before final 3
var REEL_DELAYS = [0, 400, 800]; // Staggered stop times (ms)

function randomDisplaySymbol() {
  var sym = SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];
  return SYMBOL_DISPLAY[sym] || sym;
}

function animateReels(grid) {
  return new Promise(function(resolve) {
    var completed = 0;

    for (var r = 0; r < 3; r++) {
      (function(reelIdx) {
        // Hide existing symbols during animation
        DOM.reels[reelIdx].classList.add('spinning');

        // Build strip
        var strip = document.createElement('div');
        strip.className = 'reel-strip';

        // Random symbols
        for (var i = 0; i < SPIN_SYMBOL_COUNT; i++) {
          var cell = document.createElement('div');
          cell.className = 'strip-symbol';
          cell.textContent = randomDisplaySymbol();
          strip.appendChild(cell);
        }

        // Final 3 symbols (what the reel actually lands on)
        for (var row = 0; row < 3; row++) {
          var cell = document.createElement('div');
          cell.className = 'strip-symbol';
          cell.textContent = SYMBOL_DISPLAY[grid[reelIdx][row]] || grid[reelIdx][row];
          strip.appendChild(cell);
        }

        // Position strip so it starts showing from top
        var symbolHeight = DOM.symbols[reelIdx][0].offsetHeight || 70;
        var totalSymbols = SPIN_SYMBOL_COUNT + 3;
        var scrollDist = -(symbolHeight * SPIN_SYMBOL_COUNT);

        strip.style.setProperty('--scroll-distance', scrollDist + 'px');
        strip.style.setProperty('--spin-duration', (1.2 + reelIdx * 0.3) + 's');

        DOM.reels[reelIdx].appendChild(strip);

        // Start animation after delay
        setTimeout(function() {
          strip.classList.add('spinning');

          strip.addEventListener('animationend', function onEnd() {
            strip.removeEventListener('animationend', onEnd);
            // Remove strip and show final symbols
            strip.remove();
            DOM.reels[reelIdx].classList.remove('spinning');

            // Set final symbols
            for (var row = 0; row < 3; row++) {
              setSymbol(reelIdx, row, grid[reelIdx][row]);
            }

            completed++;
            if (completed === 3) {
              resolve();
            }
          });
        }, REEL_DELAYS[reelIdx]);

      })(r);
    }
  });
}

// --- Feedback ---
function showWinFeedback(payout) {
  // Flash middle row
  for (var r = 0; r < 3; r++) {
    DOM.symbols[r][1].classList.add('win-flash');
  }

  // Machine shake
  DOM.machine.classList.add('shake');

  // Result text
  DOM.resultDisplay.textContent = 'WIN! +$' + payout;
  DOM.resultDisplay.className = 'result-display win';

  // Clean up after animation
  setTimeout(function() {
    for (var r = 0; r < 3; r++) {
      DOM.symbols[r][1].classList.remove('win-flash');
    }
    DOM.machine.classList.remove('shake');
  }, 2000);
}

function showLossFeedback() {
  DOM.resultDisplay.textContent = '';
  DOM.resultDisplay.className = 'result-display';
}

function showGameOver() {
  DOM.gameOverOverlay.classList.add('visible');
}

function hideGameOver() {
  DOM.gameOverOverlay.classList.remove('visible');
}

// --- Lever Interaction ---
var leverPulled = false;

function onLeverDown(e) {
  if (gameState.phase !== 'idle') return;
  e.preventDefault();
  leverPulled = true;
  DOM.leverShaft.classList.remove('spring-back');
  DOM.leverShaft.classList.add('pulled');
}

function onLeverUp(e) {
  if (!leverPulled) return;
  if (e.cancelable) e.preventDefault();
  leverPulled = false;
  DOM.leverShaft.classList.remove('pulled');
  DOM.leverShaft.classList.add('spring-back');

  // Remove spring-back class after animation
  setTimeout(function() {
    DOM.leverShaft.classList.remove('spring-back');
  }, 400);

  handleSpin();
}

// --- Spin Flow ---
function handleSpin() {
  // Phase guard
  if (gameState.phase !== 'idle') return;

  var spinResult = placeBet();
  if (!spinResult) return;

  // Disable controls
  setControlsEnabled(false);

  // Update balance immediately (bet deducted)
  renderBalance(true);
  renderWinPercent();

  // Clear any previous result
  DOM.resultDisplay.textContent = '';
  DOM.resultDisplay.className = 'result-display';

  // Animate reels
  animateReels(spinResult.grid).then(function() {
    // Resolve the result
    var result = resolveResult(spinResult);

    if (result.isWin) {
      renderBalance(true);
      showWinFeedback(result.payout);
    } else {
      showLossFeedback();
    }

    renderBetButtons();
    renderWinPercent();

    if (result.phase === 'gameover') {
      setTimeout(showGameOver, 800);
    } else {
      // Return to idle after a beat
      setTimeout(function() {
        returnToIdle();
        setControlsEnabled(true);
      }, result.isWin ? 1500 : 500);
    }
  });
}

// --- Event Handlers ---
function onBetClick(e) {
  var btn = e.target.closest('.bet-btn');
  if (!btn || btn.disabled) return;
  var amount = parseInt(btn.getAttribute('data-bet'), 10);
  if (setBet(amount)) {
    renderBetButtons();
  }
}

function onResetClick() {
  resetGame();
  hideGameOver();
  animatedBalance = null;
  renderBalance(false);
  renderBetButtons();
  renderWinPercent();
  setControlsEnabled(true);

  // Show initial random symbols
  var initialGrid = generateReelSymbols(false);
  renderReels(initialGrid);

  DOM.resultDisplay.textContent = '';
  DOM.resultDisplay.className = 'result-display';
}

// --- Initialization ---
function initGame() {
  cacheDom();
  loadState();

  animatedBalance = gameState.playerBalance;
  renderBalance(false);
  renderBetButtons();
  renderWinPercent();

  // Initial symbols
  var initialGrid = generateReelSymbols(false);
  renderReels(initialGrid);

  // Wire events
  DOM.betButtons.addEventListener('click', onBetClick);

  // Lever — mouse
  DOM.leverArea.addEventListener('mousedown', onLeverDown);
  document.addEventListener('mouseup', onLeverUp);

  // Lever — touch
  DOM.leverArea.addEventListener('touchstart', onLeverDown, { passive: false });
  document.addEventListener('touchend', onLeverUp);

  // Reset
  DOM.resetBtn.addEventListener('click', onResetClick);

  // Check if game-over state on load
  if (gameState.phase === 'gameover') {
    showGameOver();
    setControlsEnabled(false);
  }
}

// Boot
document.addEventListener('DOMContentLoaded', initGame);
