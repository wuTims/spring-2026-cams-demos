// ── American Roulette: Static Game Data ──────────────────────────────

// Physical wheel order (clockwise), 38 slots. '00' is a string.
const WHEEL_ORDER = [
  '0', '28', '9', '26', '30', '11', '7', '20', '32', '17',
  '5', '22', '34', '15', '3', '24', '36', '13', '1', '00',
  '27', '10', '25', '29', '12', '8', '19', '31', '18', '6',
  '21', '33', '16', '4', '23', '35', '14', '2'
];

// Color of every slot
const SLOT_COLOR = {
  '0':  'green', '00': 'green',
  '1':  'red',   '2':  'black', '3':  'red',   '4':  'black',
  '5':  'red',   '6':  'black', '7':  'red',   '8':  'black',
  '9':  'red',   '10': 'black', '11': 'black', '12': 'red',
  '13': 'black', '14': 'red',   '15': 'black', '16': 'red',
  '17': 'black', '18': 'red',   '19': 'red',   '20': 'black',
  '21': 'red',   '22': 'black', '23': 'red',   '24': 'black',
  '25': 'red',   '26': 'black', '27': 'red',   '28': 'black',
  '29': 'black', '30': 'red',   '31': 'black', '32': 'red',
  '33': 'black', '34': 'red',   '35': 'black', '36': 'red'
};

// Table layout: 12 columns × 3 rows (landscape). Row 0 = top (numbers 3,6,9,...),
// Row 2 = bottom (numbers 1,4,7,...). Column 0 = leftmost (1-2-3).
const TABLE_LAYOUT = [
  [ 3,  6,  9, 12, 15, 18, 21, 24, 27, 30, 33, 36],  // row 0 (top)
  [ 2,  5,  8, 11, 14, 17, 20, 23, 26, 29, 32, 35],  // row 1 (middle)
  [ 1,  4,  7, 10, 13, 16, 19, 22, 25, 28, 31, 34]   // row 2 (bottom)
];

// Payout multipliers (bet amount × multiplier = total return including original bet)
const PAYOUTS = {
  straight: 36,
  split:    18,
  street:   12,
  corner:    9,
  line:      6,
  dozen:     3,
  column:    3,
  red:       2,
  black:     2,
  even:      2,
  odd:       2,
  low:       2,
  high:      2
};

const CHIP_DENOMINATIONS = [1, 5, 25, 100];

const CHIP_COLORS = {
  1:   '#FFFFFF',
  5:   '#E53935',
  25:  '#43A047',
  100: '#212121'
};

const STARTING_BALANCE = 1000;

const DEGREES_PER_SLOT = 360 / WHEEL_ORDER.length; // ~9.4737°
