/* ============================================
   Pixel Slots — Game Engine (no DOM interaction)
   ============================================ */

// --- Configuration ---
const STARTING_BALANCE = 100;
const STARTING_HOUSE_BALANCE = 10000;
const BASE_WIN_PERCENT = 0.30;
const DECAY_EXPONENT = 2;
const BET_OPTIONS = [1, 5, 10, 25];
const PAYOUT_MULTIPLIER = 2;
const SYMBOLS = ['cherry', 'lemon', 'orange', 'plum', 'bar', 'seven'];

const STORAGE_KEY = 'pixelSlots_state';

// --- State ---
var gameState = {
  playerBalance: STARTING_BALANCE,
  houseBalance: STARTING_HOUSE_BALANCE,
  currentBet: BET_OPTIONS[0],
  phase: 'idle' // idle | spinning | result | gameover
};

// --- Win Percentage ---
function getEffectiveWinPercent() {
  var ratio = gameState.houseBalance / STARTING_HOUSE_BALANCE;
  if (ratio <= 0) return 0;
  return BASE_WIN_PERCENT * Math.pow(ratio, DECAY_EXPONENT);
}

// --- Outcome Determination ---
function determineOutcome() {
  var roll = Math.random();
  return roll < getEffectiveWinPercent();
}

// --- Symbol Generation ---
function randomSymbol() {
  return SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];
}

function generateReelSymbols(isWin) {
  // Returns a 3x3 grid: grid[reelIndex][rowIndex]
  // Rows: 0=top, 1=mid, 2=bot
  var grid = [[], [], []];

  if (isWin) {
    // All 3 middle symbols match
    var winSymbol = randomSymbol();
    for (var r = 0; r < 3; r++) {
      grid[r][0] = randomSymbol(); // top
      grid[r][1] = winSymbol;       // mid (matching)
      grid[r][2] = randomSymbol(); // bot
    }
  } else {
    // Guarantee middle row does NOT have all 3 matching
    var attempts = 0;
    do {
      for (var r = 0; r < 3; r++) {
        grid[r][0] = randomSymbol();
        grid[r][1] = randomSymbol();
        grid[r][2] = randomSymbol();
      }
      attempts++;
    } while (grid[0][1] === grid[1][1] && grid[1][1] === grid[2][1] && attempts < 100);

    // Fallback: force non-match if somehow all matched
    if (grid[0][1] === grid[1][1] && grid[1][1] === grid[2][1]) {
      var diff = SYMBOLS.find(function(s) { return s !== grid[0][1]; });
      grid[2][1] = diff;
    }
  }

  return grid;
}

// --- Betting ---
function placeBet() {
  if (gameState.phase !== 'idle') return null;
  if (gameState.playerBalance < gameState.currentBet) return null;

  // Deduct bet
  gameState.playerBalance -= gameState.currentBet;
  gameState.houseBalance += gameState.currentBet;
  gameState.phase = 'spinning';

  // Determine outcome
  var isWin = determineOutcome();
  var grid = generateReelSymbols(isWin);

  return {
    isWin: isWin,
    grid: grid,
    bet: gameState.currentBet
  };
}

function resolveResult(spinResult) {
  if (spinResult.isWin) {
    var payout = spinResult.bet * PAYOUT_MULTIPLIER;
    gameState.playerBalance += payout;
    gameState.houseBalance -= payout;
  }

  // Check game over
  if (gameState.playerBalance <= 0) {
    gameState.phase = 'gameover';
  } else {
    gameState.phase = 'result';
    // Auto-downgrade bet if needed
    while (gameState.currentBet > gameState.playerBalance && gameState.currentBet > BET_OPTIONS[0]) {
      var idx = BET_OPTIONS.indexOf(gameState.currentBet);
      gameState.currentBet = idx > 0 ? BET_OPTIONS[idx - 1] : BET_OPTIONS[0];
    }
    if (gameState.currentBet > gameState.playerBalance) {
      gameState.currentBet = BET_OPTIONS[0];
    }
  }

  saveState();

  return {
    isWin: spinResult.isWin,
    payout: spinResult.isWin ? spinResult.bet * PAYOUT_MULTIPLIER : 0,
    playerBalance: gameState.playerBalance,
    phase: gameState.phase
  };
}

function setBet(amount) {
  if (BET_OPTIONS.indexOf(amount) === -1) return false;
  if (amount > gameState.playerBalance) return false;
  gameState.currentBet = amount;
  return true;
}

function returnToIdle() {
  if (gameState.phase === 'result') {
    gameState.phase = 'idle';
  }
}

// --- Persistence ---
function saveState() {
  try {
    var data = {
      playerBalance: gameState.playerBalance,
      houseBalance: gameState.houseBalance,
      currentBet: gameState.currentBet
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    // localStorage may be unavailable
  }
}

function loadState() {
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    var data = JSON.parse(raw);
    if (typeof data.playerBalance === 'number' && typeof data.houseBalance === 'number') {
      gameState.playerBalance = data.playerBalance;
      gameState.houseBalance = data.houseBalance;
      if (BET_OPTIONS.indexOf(data.currentBet) !== -1) {
        gameState.currentBet = data.currentBet;
      }
      // Restore correct phase
      if (gameState.playerBalance <= 0) {
        gameState.phase = 'gameover';
      } else {
        gameState.phase = 'idle';
      }
      return true;
    }
  } catch (e) {
    // Corrupted data — ignore
  }
  return false;
}

function resetGame() {
  gameState.playerBalance = STARTING_BALANCE;
  gameState.houseBalance = STARTING_HOUSE_BALANCE;
  gameState.currentBet = BET_OPTIONS[0];
  gameState.phase = 'idle';
  saveState();
}
