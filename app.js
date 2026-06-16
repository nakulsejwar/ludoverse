// ==========================================
// LUDO PLAYABLE GAME LOGIC
// ==========================================

// --- SOUND SYNTHESIS (WEB AUDIO API) ---
let audioCtx = null;
let soundEnabled = true;

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
}

function playSound(type) {
  if (!soundEnabled) return;
  initAudio();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  
  try {
    const now = audioCtx.currentTime;
    
    if (type === 'roll') {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(120, now);
      osc.frequency.exponentialRampToValueAtTime(10, now + 0.35);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.35);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.35);
    } else if (type === 'move') {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(500, now);
      osc.frequency.exponentialRampToValueAtTime(700, now + 0.1);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.1);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (type === 'capture') {
      const osc1 = audioCtx.createOscillator();
      const osc2 = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      
      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(160, now);
      osc1.frequency.linearRampToValueAtTime(30, now + 0.45);
      
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(90, now);
      osc2.frequency.linearRampToValueAtTime(20, now + 0.45);
      
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.45);
      
      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(audioCtx.destination);
      
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.45);
      osc2.stop(now + 0.45);
    } else if (type === 'home') {
      const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
      notes.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(0.15, now + idx * 0.08);
        gain.gain.linearRampToValueAtTime(0, now + idx * 0.08 + 0.12);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.12);
      });
    } else if (type === 'victory') {
      const fanfare = [
        { f: 523.25, d: 0.12 },
        { f: 523.25, d: 0.12 },
        { f: 523.25, d: 0.12 },
        { f: 659.25, d: 0.35 },
        { f: 587.33, d: 0.12 },
        { f: 659.25, d: 0.12 },
        { f: 783.99, d: 0.50 }
      ];
      let t = now;
      fanfare.forEach((n) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(n.f, t);
        gain.gain.setValueAtTime(0.2, t);
        gain.gain.linearRampToValueAtTime(0, t + n.d - 0.02);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(t);
        osc.stop(t + n.d);
        t += n.d;
      });
    }
  } catch (e) {
    console.error("Sound Synth failed:", e);
  }
}

// --- BOARD COORDINATE MATH ---

// The 52 track cells starting from Red's start at Row 6, Col 1 clockwise
const TRACK_COORDINATES = [
  { r: 6, c: 1 }, { r: 6, c: 2 }, { r: 6, c: 3 }, { r: 6, c: 4 }, { r: 6, c: 5 }, // Left arm top row (0-4)
  { r: 5, c: 6 }, { r: 4, c: 6 }, { r: 3, c: 6 }, { r: 2, c: 6 }, { r: 1, c: 6 }, { r: 0, c: 6 }, // Top arm left col (5-10)
  { r: 0, c: 7 }, // Top center (11)
  { r: 0, c: 8 }, { r: 1, c: 8 }, { r: 2, c: 8 }, { r: 3, c: 8 }, { r: 4, c: 8 }, { r: 5, c: 8 }, // Top arm right col (12-17)
  { r: 6, c: 9 }, { r: 6, c: 10 }, { r: 6, c: 11 }, { r: 6, c: 12 }, { r: 6, c: 13 }, { r: 6, c: 14 }, // Right arm top row (18-23)
  { r: 7, c: 14 }, // Right center (24)
  { r: 8, c: 14 }, { r: 8, c: 13 }, { r: 8, c: 12 }, { r: 8, c: 11 }, { r: 8, c: 10 }, { r: 8, c: 9 }, // Right arm bottom row (25-30)
  { r: 9, c: 8 }, { r: 10, c: 8 }, { r: 11, c: 8 }, { r: 12, c: 8 }, { r: 13, c: 8 }, { r: 14, c: 8 }, // Bottom arm right col (31-36)
  { r: 14, c: 7 }, // Bottom center (37)
  { r: 14, c: 6 }, { r: 13, c: 6 }, { r: 12, c: 6 }, { r: 11, c: 6 }, { r: 10, c: 6 }, { r: 9, c: 6 }, // Bottom arm left col (38-43)
  { r: 8, c: 5 }, { r: 8, c: 4 }, { r: 8, c: 3 }, { r: 8, c: 2 }, { r: 8, c: 1 }, { r: 8, c: 0 }, // Left arm bottom row (44-49)
  { r: 7, c: 0 }, // Left center (50)
  { r: 6, c: 0 }  // Left arm top-left corner (51)
];

const START_TRACK_INDICES = {
  red: 0,
  green: 13,
  yellow: 26,
  blue: 39
};

const HOME_PATHS = {
  red: [
    { r: 7, c: 1 }, { r: 7, c: 2 }, { r: 7, c: 3 }, { r: 7, c: 4 }, { r: 7, c: 5 }
  ],
  green: [
    { r: 1, c: 7 }, { r: 2, c: 7 }, { r: 3, c: 7 }, { r: 4, c: 7 }, { r: 5, c: 7 }
  ],
  yellow: [
    { r: 7, c: 13 }, { r: 7, c: 12 }, { r: 7, c: 11 }, { r: 7, c: 10 }, { r: 7, c: 9 }
  ],
  blue: [
    { r: 13, c: 7 }, { r: 12, c: 7 }, { r: 11, c: 7 }, { r: 10, c: 7 }, { r: 9, c: 7 }
  ]
};

const HOME_TRIANGLES = {
  red: { r: 7, c: 6 },
  green: { r: 6, c: 7 },
  yellow: { r: 7, c: 8 },
  blue: { r: 8, c: 7 }
};

const YARD_POCKETS = {
  red: [
    { r: 1.5, c: 1.5 }, { r: 1.5, c: 3.5 },
    { r: 3.5, c: 1.5 }, { r: 3.5, c: 3.5 }
  ],
  green: [
    { r: 1.5, c: 10.5 }, { r: 1.5, c: 12.5 },
    { r: 3.5, c: 10.5 }, { r: 3.5, c: 12.5 }
  ],
  yellow: [
    { r: 10.5, c: 10.5 }, { r: 10.5, c: 12.5 },
    { r: 12.5, c: 10.5 }, { r: 12.5, c: 12.5 }
  ],
  blue: [
    { r: 10.5, c: 1.5 }, { r: 10.5, c: 3.5 },
    { r: 12.5, c: 1.5 }, { r: 12.5, c: 3.5 }
  ]
};

const STAR_CELLS = [
  { r: 6, c: 2 },
  { r: 2, c: 8 },
  { r: 8, c: 12 },
  { r: 12, c: 6 }
];

function isCellSafe(r, c) {
  // Check if cell is a star safe space
  if (STAR_CELLS.some(cell => cell.r === r && cell.c === c)) return true;
  // Check if cell is any starting space
  if (Object.values(START_TRACK_INDICES).some(idx => {
    const coord = TRACK_COORDINATES[idx];
    return coord.r === r && coord.c === c;
  })) return true;
  return false;
}

// --- GAME STATE ---
let state = {
  gameMode: '1v1', // 1v1, 1v1v1, 1v1v1v1, 2v2
  players: {
    red: { type: 'human', tokens: [-1, -1, -1, -1], team: 'A' },
    green: { type: 'computer', tokens: [-1, -1, -1, -1], team: 'B' },
    yellow: { type: 'computer', tokens: [-1, -1, -1, -1], team: 'A' },
    blue: { type: 'computer', tokens: [-1, -1, -1, -1], team: 'B' }
  },
  currentPlayer: 'red',
  diceValue: 1,
  diceRolled: false,
  consecutiveSixes: 0,
  gameState: 'setup', // setup, rolling, moving, finished
  logs: []
};

// Colors order clockwise
const COLOR_ORDER = ['red', 'green', 'yellow', 'blue'];

// --- UI DOM ELEMENTS ---
const setupScreen = document.getElementById('setup-screen');
const gameScreen = document.getElementById('game-screen');
const startMatchBtn = document.getElementById('start-game-btn');
const boardContainer = document.getElementById('board-container');
const rollDiceBtn = document.getElementById('roll-dice-btn');
const diceEl = document.getElementById('dice');
const turnMessageEl = document.getElementById('turn-message');
const rollResultBadge = document.getElementById('roll-result-badge');
const messageLogEl = document.getElementById('message-log');
const rulesModal = document.getElementById('rules-modal');
const toggleRulesBtn = document.getElementById('toggle-rules-btn');
const closeRulesBtn = document.getElementById('close-rules-btn');
const winModal = document.getElementById('win-modal');
const winMessageEl = document.getElementById('win-message');
const winPlayAgainBtn = document.getElementById('win-play-again-btn');
const toggleSoundBtn = document.getElementById('toggle-sound-btn');
const soundOnIcon = toggleSoundBtn.querySelector('.sound-on-icon');
const soundOffIcon = toggleSoundBtn.querySelector('.sound-off-icon');

const resetGameBtn = document.getElementById('reset-game-btn');
const exitGameBtn = document.getElementById('exit-game-btn');

// --- SETUP CONFIG LOGIC ---
const modeButtons = document.querySelectorAll('.mode-btn');
const playerConfigCards = document.querySelectorAll('.player-config-card');

modeButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    modeButtons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const mode = btn.dataset.mode;
    state.gameMode = mode;
    applyModeConfig(mode);
  });
});

function applyModeConfig(mode) {
  // Reset all team badges first
  document.querySelectorAll('.team-badge').forEach(badge => badge.classList.add('hidden'));

  if (mode === '1v1') {
    // Red vs Yellow (opposites) by default as requested!
    setPlayerStatus('red', 'human', false);
    setPlayerStatus('green', 'disabled', false);
    setPlayerStatus('yellow', 'computer', false);
    setPlayerStatus('blue', 'disabled', false);
  } else if (mode === '1v1v1') {
    // Red, Green, Yellow active. Blue disabled.
    setPlayerStatus('red', 'human', false);
    setPlayerStatus('green', 'computer', false);
    setPlayerStatus('yellow', 'computer', false);
    setPlayerStatus('blue', 'disabled', false);
  } else if (mode === '1v1v1v1') {
    // All active
    setPlayerStatus('red', 'human', false);
    setPlayerStatus('green', 'computer', false);
    setPlayerStatus('yellow', 'computer', false);
    setPlayerStatus('blue', 'computer', false);
  } else if (mode === '2v2') {
    // All active with Teams
    setPlayerStatus('red', 'human', false);
    setPlayerStatus('green', 'computer', false);
    setPlayerStatus('yellow', 'computer', false);
    setPlayerStatus('blue', 'computer', false);

    // Show team badges
    document.querySelectorAll('.team-badge').forEach(badge => badge.classList.remove('hidden'));
  }
}

function setPlayerStatus(color, type, isHardLocked) {
  state.players[color].type = type;
  const card = document.querySelector(`.player-config-card[data-color="${color}"]`);
  const typeButtons = card.querySelectorAll('.type-btn');
  
  typeButtons.forEach(btn => {
    btn.classList.remove('active');
    if (btn.dataset.type === type) {
      btn.classList.add('active');
    }
    
    if (btn.dataset.type === 'disabled') {
      // Hide/disable "Disabled" option in 4-player and team modes
      if (state.gameMode === '1v1v1v1' || state.gameMode === '2v2') {
        btn.classList.add('hidden');
        btn.disabled = true;
      } else {
        btn.classList.remove('hidden');
        btn.disabled = false;
      }
    } else {
      // For Player and Computer buttons
      if (isHardLocked) {
        btn.disabled = true;
        btn.classList.add('hidden');
      } else {
        btn.disabled = false;
        btn.classList.remove('hidden');
      }
    }
  });

  if (type === 'disabled') {
    card.classList.add('disabled-card');
  } else {
    card.classList.remove('disabled-card');
  }
}

// Enforces exact active player counts for 1v1 and 1v1v1 formats dynamically
function handlePlayerTypeChange(color, newType) {
  const mode = state.gameMode;
  
  if (mode === '1v1v1v1' || mode === '2v2') {
    if (newType === 'disabled') return; // Cannot disable in 4-player/team modes
    setPlayerStatus(color, newType, false);
    return;
  }
  
  if (mode === '1v1') {
    // Strictly Red vs Yellow or Blue vs Green opposite pairings
    if (color === 'red' || color === 'yellow') {
      if (newType === 'disabled') {
        // Disabling Red or Yellow switches active pair to Blue vs Green
        const prevBlueType = state.players.blue.type === 'disabled' ? 'computer' : state.players.blue.type;
        const prevGreenType = state.players.green.type === 'disabled' ? 'computer' : state.players.green.type;
        setPlayerStatus('blue', prevBlueType, false);
        setPlayerStatus('green', prevGreenType, false);
        setPlayerStatus('red', 'disabled', false);
        setPlayerStatus('yellow', 'disabled', false);
      } else {
        // Enabling Red or Yellow ensures Red & Yellow are active, Green & Blue are disabled
        const otherColor = color === 'red' ? 'yellow' : 'red';
        const otherPrevType = state.players[otherColor].type === 'disabled' ? 'computer' : state.players[otherColor].type;
        setPlayerStatus(color, newType, false);
        setPlayerStatus(otherColor, otherPrevType, false);
        setPlayerStatus('green', 'disabled', false);
        setPlayerStatus('blue', 'disabled', false);
      }
    } else if (color === 'green' || color === 'blue') {
      if (newType === 'disabled') {
        // Disabling Green or Blue switches active pair to Red vs Yellow
        const prevRedType = state.players.red.type === 'disabled' ? 'human' : state.players.red.type;
        const prevYellowType = state.players.yellow.type === 'disabled' ? 'computer' : state.players.yellow.type;
        setPlayerStatus('red', prevRedType, false);
        setPlayerStatus('yellow', prevYellowType, false);
        setPlayerStatus('green', 'disabled', false);
        setPlayerStatus('blue', 'disabled', false);
      } else {
        // Enabling Green or Blue ensures Green & Blue are active, Red & Yellow are disabled
        const otherColor = color === 'green' ? 'blue' : 'green';
        const otherPrevType = state.players[otherColor].type === 'disabled' ? 'computer' : state.players[otherColor].type;
        setPlayerStatus(color, newType, false);
        setPlayerStatus(otherColor, otherPrevType, false);
        setPlayerStatus('red', 'disabled', false);
        setPlayerStatus('yellow', 'disabled', false);
      }
    }
    return;
  }
  
  // 1v1v1 Mode (exactly 3 active)
  const targetActiveCount = 3;
  if (newType === 'disabled') {
    // Attempting to disable an active slot. Enable another one.
    const disabledColor = COLOR_ORDER.find(c => state.players[c].type === 'disabled' && c !== color);
    if (disabledColor) {
      setPlayerStatus(disabledColor, 'computer', false);
      setPlayerStatus(color, 'disabled', false);
    }
  } else {
    // Attempting to enable a slot. Disable another active slot.
    const activeColors = COLOR_ORDER.filter(c => state.players[c].type !== 'disabled' && c !== color);
    if (activeColors.length >= targetActiveCount) {
      let toDisable = activeColors.find(c => c !== 'red');
      if (!toDisable) toDisable = activeColors[0];
      setPlayerStatus(toDisable, 'disabled', false);
    }
    setPlayerStatus(color, newType, false);
  }
}

// Config Card Button Listeners
playerConfigCards.forEach(card => {
  const color = card.dataset.color;
  const typeButtons = card.querySelectorAll('.type-btn');
  
  typeButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const newType = btn.dataset.type;
      const currentType = state.players[color].type;
      if (newType === currentType) return;
      
      handlePlayerTypeChange(color, newType);
    });
  });
});

// --- RENDER BOARD CELLS DYNAMICALLY ---
function buildBoardLayout() {
  boardContainer.innerHTML = '';

  // Append Base Yards
  COLOR_ORDER.forEach(color => {
    const yard = document.createElement('div');
    yard.className = `base-yard base-${color}`;
    const innerPanel = document.createElement('div');
    innerPanel.className = 'base-inner-panel';
    
    for (let i = 0; i < 4; i++) {
      const pocket = document.createElement('div');
      pocket.className = 'base-pocket';
      innerPanel.appendChild(pocket);
    }
    
    yard.appendChild(innerPanel);
    boardContainer.appendChild(yard);
  });

  // Append Center Home Triangle Area
  const homeArea = document.createElement('div');
  homeArea.className = 'home-area';
  COLOR_ORDER.forEach(color => {
    const tri = document.createElement('div');
    tri.className = `home-triangle triangle-${color}`;
    homeArea.appendChild(tri);
  });
  boardContainer.appendChild(homeArea);

  // Render 52 track cells
  TRACK_COORDINATES.forEach((coord, idx) => {
    const cell = document.createElement('div');
    cell.className = 'cell';
    cell.style.left = `${(coord.c / 15) * 100}%`;
    cell.style.top = `${(coord.r / 15) * 100}%`;
    
    // Designate starting cells
    if (idx === START_TRACK_INDICES.red) cell.classList.add('cell-red-start');
    else if (idx === START_TRACK_INDICES.green) cell.classList.add('cell-green-start');
    else if (idx === START_TRACK_INDICES.yellow) cell.classList.add('cell-yellow-start');
    else if (idx === START_TRACK_INDICES.blue) cell.classList.add('cell-blue-start');
    else if (STAR_CELLS.some(sc => sc.r === coord.r && sc.c === coord.c)) {
      cell.classList.add('cell-safe');
    }

    cell.dataset.index = idx;
    boardContainer.appendChild(cell);
  });

  // Render Home Paths (20 cells total)
  Object.keys(HOME_PATHS).forEach(color => {
    HOME_PATHS[color].forEach((coord, idx) => {
      const cell = document.createElement('div');
      cell.className = `cell cell-${color}-home`;
      cell.style.left = `${(coord.c / 15) * 100}%`;
      cell.style.top = `${(coord.r / 15) * 100}%`;
      boardContainer.appendChild(cell);
    });
  });
}

// Get absolute grid cell coordinate for token based on step position
function getTokenCoordinates(color, tokenId, position) {
  if (position === -1) {
    // In Yard Pocket
    return YARD_POCKETS[color][tokenId];
  }
  
  if (position === 56) {
    // Home Triangle
    return HOME_TRIANGLES[color];
  }

  if (position >= 51 && position <= 55) {
    // Home Path
    const homeIdx = position - 51;
    return HOME_PATHS[color][homeIdx];
  }

  // On common track
  const startIdx = START_TRACK_INDICES[color];
  const trackIdx = (startIdx + position) % 52;
  return TRACK_COORDINATES[trackIdx];
}

// Render all tokens, handling stacking offsets automatically
function renderTokens() {
  // Clear existing tokens
  document.querySelectorAll('.token').forEach(t => t.remove());

  // Group tokens currently on the board by their coordinates (row, col)
  const cellGroups = {};

  COLOR_ORDER.forEach(color => {
    if (state.players[color].type === 'disabled') return;
    
    state.players[color].tokens.forEach((pos, tid) => {
      const coord = getTokenCoordinates(color, tid, pos);
      const key = `${coord.r.toFixed(1)},${coord.c.toFixed(1)}`;
      
      if (!cellGroups[key]) {
        cellGroups[key] = [];
      }
      cellGroups[key].push({ color, id: tid, pos });
    });
  });

  // Render tokens with layout offsets for stacked cells
  Object.keys(cellGroups).forEach(key => {
    const [rStr, cStr] = key.split(',');
    const r = parseFloat(rStr);
    const c = parseFloat(cStr);
    const tokens = cellGroups[key];
    const N = tokens.length;

    tokens.forEach((tData, i) => {
      let dx = 0;
      let dy = 0;
      let scale = 1.0;

      // Yard tokens don't need grouping overlap because they are in separate pockets
      const isYard = tData.pos === -1;

      if (!isYard && N > 1) {
        if (N === 2) {
          dx = i === 0 ? -12 : 12;
          scale = 0.8;
        } else if (N === 3) {
          if (i === 0) { dx = -12; dy = -12; }
          else if (i === 1) { dx = 12; dy = -12; }
          else { dx = 0; dy = 12; }
          scale = 0.75;
        } else {
          // 4 or more tokens
          if (i === 0) { dx = -14; dy = -14; }
          else if (i === 1) { dx = 14; dy = -14; }
          else if (i === 2) { dx = -14; dy = 14; }
          else { dx = 14; dy = 14; }
          scale = 0.65;
        }
      }

      const tokenEl = document.createElement('div');
      tokenEl.className = `token token-${tData.color}`;
      
      // Calculate CSS percentages
      const leftPct = (c / 15) * 100;
      const topPct = (r / 15) * 100;
      
      tokenEl.style.left = `calc(${leftPct}% + ${dx}px)`;
      tokenEl.style.top = `calc(${topPct}% + ${dy}px)`;
      tokenEl.style.transform = `scale(${scale})`;
      
      tokenEl.dataset.color = tData.color;
      tokenEl.dataset.tokenId = tData.id;

      // Movable styling
      if (state.gameState === 'moving' && tData.color === state.currentPlayer) {
        const canMoveThisToken = getMovableTokens().includes(tData.id);
        if (canMoveThisToken && state.players[tData.color].type === 'human') {
          tokenEl.classList.add('movable');
          tokenEl.addEventListener('click', () => {
            handleTokenClick(tData.id);
          });
        }
      }

      boardContainer.appendChild(tokenEl);
    });
  });

  updateHudDisplay();
}

// --- LOGGING ---
function addLog(message, colorClass = 'system') {
  const entry = document.createElement('div');
  entry.className = `log-entry ${colorClass}`;
  entry.innerText = message;
  messageLogEl.appendChild(entry);
  messageLogEl.scrollTop = messageLogEl.scrollHeight;

  state.logs.push({ text: message, color: colorClass });
  if (state.logs.length > 50) state.logs.shift();
  saveGameState();
}

// --- HUD STANDINGS ---
function updateHudDisplay() {
  COLOR_ORDER.forEach(color => {
    const item = document.getElementById(`hud-${color}`);
    if (state.players[color].type === 'disabled') {
      item.classList.add('disabled-player-item');
      item.classList.remove('active-turn-item');
      return;
    }

    item.classList.remove('disabled-player-item');
    if (state.currentPlayer === color && state.gameState !== 'finished') {
      item.classList.add('active-turn-item');
    } else {
      item.classList.remove('active-turn-item');
    }

    // Name text
    const nameSpan = item.querySelector('.hud-name');
    const pType = state.players[color].type === 'human' ? 'Player' : 'Computer';
    nameSpan.innerText = `${color.toUpperCase()} (${pType})`;

    // Calculate Home status
    const tokens = state.players[color].tokens;
    const homeCount = tokens.filter(p => p === 56).length;
    item.querySelector('.hud-home-count').innerText = `${homeCount}/4 Home`;

    // Progress bar fill (based on total steps of active tokens)
    // Max total steps is 56 * 4 = 224
    const totalSteps = tokens.reduce((sum, p) => sum + (p === -1 ? 0 : p), 0);
    const pct = Math.min((totalSteps / 224) * 100, 100);
    item.querySelector('.hud-progress-fill').style.width = `${pct}%`;
  });
}

// --- GAME LOGIC FLOW ---

// Check which tokens are legally allowed to move
function getMovableTokens() {
  if (!state.diceRolled) return [];
  
  const roll = state.diceValue;
  const player = state.players[state.currentPlayer];
  const movable = [];

  player.tokens.forEach((pos, idx) => {
    // Tokens in yard need exactly a 6 to deploy
    if (pos === -1) {
      if (roll === 6) {
        movable.push(idx);
      }
    } else {
      // Must not overshoot home triangle (position 56)
      if (pos + roll <= 56) {
        movable.push(idx);
      }
    }
  });

  return movable;
}

// Start Game from setup screen
startMatchBtn.addEventListener('click', () => {
  initAudio();
  state.gameState = 'rolling';
  state.currentPlayer = 'red';
  
  // Initialize token positions
  COLOR_ORDER.forEach(color => {
    state.players[color].tokens = [-1, -1, -1, -1];
  });
  
  state.diceRolled = false;
  state.consecutiveSixes = 0;
  state.logs = [];
  
  messageLogEl.innerHTML = '';
  
  setupScreen.classList.remove('active');
  gameScreen.classList.add('active');
  
  buildBoardLayout();
  addLog(`Match format: ${state.gameMode.toUpperCase()}. Match started! Red's turn.`, 'system');
  
  renderTokens();
  triggerTurn();
});

// Sound Toggle
toggleSoundBtn.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  if (soundEnabled) {
    soundOnIcon.classList.remove('hidden');
    soundOffIcon.classList.add('hidden');
    playSound('move');
  } else {
    soundOnIcon.classList.add('hidden');
    soundOffIcon.classList.remove('hidden');
  }
});

// Rules Modal
toggleRulesBtn.addEventListener('click', () => {
  rulesModal.classList.remove('hidden');
});
closeRulesBtn.addEventListener('click', () => {
  rulesModal.classList.add('hidden');
});

// Exit Match
exitGameBtn.addEventListener('click', () => {
  localStorage.removeItem('ludo_game_state');
  gameScreen.classList.remove('active');
  setupScreen.classList.add('active');
  state.gameState = 'setup';
});

// Restart Match
resetGameBtn.addEventListener('click', () => {
  state.gameState = 'rolling';
  state.currentPlayer = 'red';
  COLOR_ORDER.forEach(color => {
    state.players[color].tokens = [-1, -1, -1, -1];
  });
  state.diceRolled = false;
  state.consecutiveSixes = 0;
  messageLogEl.innerHTML = '';
  addLog("Match restarted! Red's turn.", 'system');
  renderTokens();
  triggerTurn();
});

// Win Play Again
winPlayAgainBtn.addEventListener('click', () => {
  winModal.classList.add('hidden');
  localStorage.removeItem('ludo_game_state');
  gameScreen.classList.remove('active');
  setupScreen.classList.add('active');
  state.gameState = 'setup';
});

// Roll dice button and dice cube click listeners
rollDiceBtn.addEventListener('click', rollDiceAction);
diceEl.addEventListener('click', () => {
  if (state.players[state.currentPlayer].type === 'human' && !rollDiceBtn.disabled) {
    rollDiceAction();
  }
});

function rollDiceAction() {
  if (state.gameState !== 'rolling' || state.diceRolled) return;
  
  // Disable button
  rollDiceBtn.disabled = true;
  diceEl.classList.add('rolling');
  playSound('roll');

  setTimeout(() => {
    diceEl.classList.remove('rolling');
    
    // Generate dice value 1 to 6
    const roll = Math.floor(Math.random() * 6) + 1;
    state.diceValue = roll;
    state.diceRolled = true;

    // Apply correct 3D face transform rotation
    diceEl.className = `dice show-${roll}`;
    
    // Display roll badge
    rollResultBadge.innerText = roll;
    rollResultBadge.classList.remove('hidden');

    addLog(`${state.currentPlayer.toUpperCase()} rolled a ${roll}.`, state.currentPlayer);
    
    processRollResult();
  }, 450);
}

function processRollResult() {
  const roll = state.diceValue;
  
  // Handle consecutive 6s
  if (roll === 6) {
    state.consecutiveSixes++;
    if (state.consecutiveSixes === 3) {
      addLog(`Three consecutive 6s rolled! Turn skipped.`, 'highlight');
      state.consecutiveSixes = 0;
      state.diceRolled = false;
      rollResultBadge.classList.add('hidden');
      nextTurn();
      return;
    }
  } else {
    state.consecutiveSixes = 0;
  }

  const movable = getMovableTokens();

  if (movable.length === 0) {
    addLog(`No valid moves available. Passing turn.`, 'system');
    setTimeout(() => {
      rollResultBadge.classList.add('hidden');
      state.diceRolled = false;
      nextTurn();
    }, 1200);
  } else {
    // Shift state to moving
    state.gameState = 'moving';
    renderTokens(); // Highlights human movable tokens

    if (state.players[state.currentPlayer].type === 'computer') {
      // AI handles its turn
      setTimeout(makeComputerMove, 700);
    }
  }
}

// Handle AI Computer Decision Logic
function makeComputerMove() {
  const movable = getMovableTokens();
  if (movable.length === 0) return;

  const bestTokenId = evaluateBestMove(movable);
  handleTokenMove(bestTokenId);
}

// Compute smart AI heuristics
function evaluateBestMove(movableIds) {
  let bestTokenId = movableIds[0];
  let highestScore = -Infinity;

  const playerColor = state.currentPlayer;
  const roll = state.diceValue;

  movableIds.forEach(tid => {
    let score = 0;
    const currentPos = state.players[playerColor].tokens[tid];
    const nextPos = currentPos === -1 ? 0 : currentPos + roll;

    // 1. Deploy Priority
    if (currentPos === -1 && roll === 6) {
      score += 500;
    }

    // 2. Kill Priority (Capture opponent)
    const nextCoord = getTokenCoordinates(playerColor, tid, nextPos);
    const landingOpponent = getOpponentAtCell(nextCoord, playerColor);
    
    if (landingOpponent && !isCellSafe(nextCoord.r, nextCoord.c)) {
      score += 1000;
    }

    // 3. Goal Entry (reaching 56)
    if (nextPos === 56) {
      score += 850;
    }

    // 4. Enter Home Path (positions 51-55)
    if (currentPos < 51 && nextPos >= 51 && nextPos < 56) {
      score += 350;
    }

    // 5. Escape Danger (if opponent is within 6 cells behind us)
    if (currentPos >= 0 && currentPos < 51) {
      const isVulnerable = isTokenVulnerable(playerColor, tid);
      if (isVulnerable) {
        // Safe cell destination escapes danger completely
        if (isCellSafe(nextCoord.r, nextCoord.c) || nextPos >= 51) {
          score += 450;
        } else {
          score += 180;
        }
      }
    }

    // 6. Leaving Safe Cell (avoid leaving if possible)
    if (currentPos >= 0 && currentPos < 51) {
      const currentCoord = getTokenCoordinates(playerColor, tid, currentPos);
      if (isCellSafe(currentCoord.r, currentCoord.c)) {
        score -= 100;
      }
    }

    // 7. Distance progress weight (favor advancing tokens)
    score += nextPos * 0.4;

    if (score > highestScore) {
      highestScore = score;
      bestTokenId = tid;
    }
  });

  return bestTokenId;
}

// Check if an opponent token can capture us on next roll
function isTokenVulnerable(color, tokenId) {
  const currentPos = state.players[color].tokens[tokenId];
  if (currentPos < 0 || currentPos >= 51) return false;
  
  const currentCoord = getTokenCoordinates(color, tokenId, currentPos);
  if (isCellSafe(currentCoord.r, currentCoord.c)) return false;

  // Search other active players
  let vulnerable = false;
  
  COLOR_ORDER.forEach(oppColor => {
    if (oppColor === color || state.players[oppColor].type === 'disabled') return;
    // In 2v2, teammate's tokens are not threats
    if (state.gameMode === '2v2' && state.players[oppColor].team === state.players[color].team) return;

    state.players[oppColor].tokens.forEach(oppPos => {
      if (oppPos < 0 || oppPos >= 51) return;
      const oppCoord = getTokenCoordinates(oppColor, 0, oppPos); // Reference coordinate
      
      // Calculate track distance
      const myTrackIdx = (START_TRACK_INDICES[color] + currentPos) % 52;
      const oppTrackIdx = (START_TRACK_INDICES[oppColor] + oppPos) % 52;
      
      const distance = (myTrackIdx - oppTrackIdx + 52) % 52;
      if (distance > 0 && distance <= 6) {
        vulnerable = true;
      }
    });
  });

  return vulnerable;
}

// Find if any opponent token sits on a given coordinate
function getOpponentAtCell(coord, myColor) {
  let found = null;
  
  COLOR_ORDER.forEach(color => {
    if (color === myColor || state.players[color].type === 'disabled') return;
    // In 2v2, teammates are not enemies
    if (state.gameMode === '2v2' && state.players[color].team === state.players[myColor].team) return;

    state.players[color].tokens.forEach((pos, tid) => {
      if (pos < 0 || pos >= 56) return;
      const oppCoord = getTokenCoordinates(color, tid, pos);
      if (oppCoord.r === coord.r && oppCoord.c === coord.c) {
        found = { color, id: tid };
      }
    });
  });

  return found;
}

// Handle clicking tokens for human players
function handleTokenClick(tokenId) {
  if (state.gameState !== 'moving') return;
  if (state.players[state.currentPlayer].type !== 'human') return;

  const movable = getMovableTokens();
  if (!movable.includes(tokenId)) return;

  handleTokenMove(tokenId);
}

// Run token step-by-step movement animations and check arrivals
async function handleTokenMove(tokenId) {
  state.gameState = 'animating'; // Lock interaction
  
  // Clear highlighting
  document.querySelectorAll('.token').forEach(t => t.classList.remove('movable'));

  const playerColor = state.currentPlayer;
  const roll = state.diceValue;
  const currentPos = state.players[playerColor].tokens[tokenId];

  if (currentPos === -1) {
    // Deploying token to starting space
    state.players[playerColor].tokens[tokenId] = 0;
    playSound('move');
    renderTokens();
    await sleep(250);
  } else {
    // Step by step walking
    for (let step = 1; step <= roll; step++) {
      state.players[playerColor].tokens[tokenId] = currentPos + step;
      playSound('move');
      renderTokens();
      await sleep(180);
    }
  }

  // Arrival checks
  const finalPos = state.players[playerColor].tokens[tokenId];
  const finalCoord = getTokenCoordinates(playerColor, tokenId, finalPos);
  
  let gotExtraTurn = false;

  // 1. Check home arrival
  if (finalPos === 56) {
    playSound('home');
    addLog(`${playerColor.toUpperCase()} got a token Home!`, 'highlight');
    gotExtraTurn = true;
  }
  
  // 2. Check collision capture (outside safe zones)
  if (finalPos < 51) {
    const opp = getOpponentAtCell(finalCoord, playerColor);
    
    if (opp && !isCellSafe(finalCoord.r, finalCoord.c)) {
      playSound('capture');
      addLog(`${playerColor.toUpperCase()} captured ${opp.color.toUpperCase()}'s token!`, 'highlight');
      
      // Return opponent to base yard
      state.players[opp.color].tokens[opp.id] = -1;
      gotExtraTurn = true;
    }
  }

  renderTokens();
  await sleep(400);

  // Check victory condition
  if (checkVictory()) {
    handleVictory();
    return;
  }

  // Clean roll indicators
  rollResultBadge.classList.add('hidden');
  state.diceRolled = false;

  // Decide next turn
  // Rolling a 6, capturing, or getting home awards another roll
  if (gotExtraTurn || roll === 6) {
    addLog(`${playerColor.toUpperCase()} gets to roll again!`, 'system');
    state.gameState = 'rolling';
    triggerTurn();
  } else {
    nextTurn();
  }
}

// Check if game is completed
function checkVictory() {
  if (state.gameMode === '2v2') {
    // Team A is Red + Yellow, Team B is Green + Blue
    const teamAHome = [...state.players.red.tokens, ...state.players.yellow.tokens].every(pos => pos === 56);
    const teamBHome = [...state.players.green.tokens, ...state.players.blue.tokens].every(pos => pos === 56);
    
    if (teamAHome || teamBHome) return true;
  } else {
    // Free-For-All
    // Check if current active player got all tokens home
    const myHome = state.players[state.currentPlayer].tokens.every(pos => pos === 56);
    if (myHome) return true;
  }
  return false;
}

function handleVictory() {
  state.gameState = 'finished';
  playSound('victory');
  
  let victoryText = '';
  if (state.gameMode === '2v2') {
    const teamAHome = [...state.players.red.tokens, ...state.players.yellow.tokens].every(pos => pos === 56);
    victoryText = teamAHome ? 'Team A (Red & Yellow) has won!' : 'Team B (Green & Blue) has won!';
  } else {
    victoryText = `${state.currentPlayer.toUpperCase()} has won the match!`;
  }

  winMessageEl.innerText = victoryText;
  addLog(`🏆 ${victoryText} 🏆`, 'highlight');
  
  winModal.classList.remove('hidden');
  localStorage.removeItem('ludo_game_state');
}

// Move turn indicator clockwise
function nextTurn() {
  let attempts = 0;
  let nextIdx = COLOR_ORDER.indexOf(state.currentPlayer);
  
  do {
    nextIdx = (nextIdx + 1) % 4;
    state.currentPlayer = COLOR_ORDER[nextIdx];
    attempts++;
  } while (state.players[state.currentPlayer].type === 'disabled' && attempts < 4);

  state.gameState = 'rolling';
  state.consecutiveSixes = 0;
  
  addLog(`${state.currentPlayer.toUpperCase()}'s turn.`, state.currentPlayer);
  triggerTurn();
}

// Handles orchestrating turns for player vs computer automatically
function triggerTurn() {
  const currentType = state.players[state.currentPlayer].type;
  
  if (currentType === 'computer') {
    // Lock human roll button
    rollDiceBtn.disabled = true;
    turnMessageEl.innerText = `${state.currentPlayer.toUpperCase()} (CPU) is thinking...`;
    
    // Automatically roll after a natural delay
    setTimeout(rollDiceAction, 1000);
  } else {
    rollDiceBtn.disabled = false;
    turnMessageEl.innerText = `${state.currentPlayer.toUpperCase()}'s Turn - Roll!`;
  }
  
  updateHudDisplay();
  saveGameState();
}

// --- UTILS ---
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// --- LOCAL STORAGE PERSISTENCE ---
function saveGameState() {
  if (state.gameState === 'setup' || state.gameState === 'finished') return;
  localStorage.setItem('ludo_game_state', JSON.stringify(state));
}

function loadGameState() {
  const saved = localStorage.getItem('ludo_game_state');
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      state = parsed;
      
      // Update config panel UI inputs to match loaded state
      applyModeConfig(state.gameMode);
      
      // Rebuild board
      buildBoardLayout();
      gameScreen.classList.add('active');
      setupScreen.classList.remove('active');
      
      // Populate logs
      messageLogEl.innerHTML = '';
      state.logs.forEach(log => {
        const entry = document.createElement('div');
        entry.className = `log-entry ${log.color}`;
        entry.innerText = log.text;
        messageLogEl.appendChild(entry);
      });
      messageLogEl.scrollTop = messageLogEl.scrollHeight;

      renderTokens();
      
      // Resume turn loop
      if (state.gameState === 'rolling' || state.gameState === 'moving') {
        if (state.gameState === 'moving') {
          // If saved mid-move, revert slightly to roll stage for clean flow
          state.gameState = 'rolling';
          state.diceRolled = false;
          rollResultBadge.classList.add('hidden');
        }
        triggerTurn();
      }
    } catch (e) {
      console.error("Failed to parse saved game state:", e);
      localStorage.removeItem('ludo_game_state');
    }
  }
}

// Self init
window.addEventListener('DOMContentLoaded', () => {
  applyModeConfig('1v1'); // Default Setup
  loadGameState(); // Resume if present
});
