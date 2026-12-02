(() => {
  'use strict';

  const GRID_SIZE = 8;
  const STARTING_TIME = 30;
  const TIME_BONUS_PER_SET = 2;
  const SWIPE_THRESHOLD_PX = 20;
  const STORAGE_KEY = 'facet_blitz_records_v1';
  const GEM_COLORS = ['ruby', 'sapphire', 'emerald', 'amber', 'amethyst', 'diamond'];

  const GEM_PALETTES = {
    ruby: { outer: '#9F1239', mid: '#E11D48', inner: '#FB7185', highlight: '#FFE4E6' },
    sapphire: { outer: '#1E3A8A', mid: '#2563EB', inner: '#60A5FA', highlight: '#DBEAFE' },
    emerald: { outer: '#064E3B', mid: '#059669', inner: '#34D399', highlight: '#D1FAE5' },
    amber: { outer: '#78350F', mid: '#D97706', inner: '#FBBF24', highlight: '#FEF3C7' },
    amethyst: { outer: '#581C87', mid: '#9333EA', inner: '#C084FC', highlight: '#F3E8FF' },
    diamond: { outer: '#334155', mid: '#0284C7', inner: '#BAE6FD', highlight: '#F8FAFC' },
  };

  function getGemSvgMarkup(color) {
    const p = GEM_PALETTES[color];
    switch (color) {
      case 'ruby':
        return `<svg viewBox="0 0 64 64" aria-hidden="true">
          <polygon points="20,6 44,6 58,20 58,44 44,58 20,58 6,44 6,20" fill="${p.outer}" stroke="${p.inner}" stroke-width="1.5"/>
          <polygon points="22,12 42,12 52,22 52,42 42,52 22,52 12,42 12,22" fill="${p.mid}"/>
          <polygon points="24,18 40,18 46,24 46,40 40,46 24,46 18,40 18,24" fill="${p.inner}" opacity="0.82"/>
          <polygon points="24,18 40,18 32,29 18,24" fill="${p.highlight}" opacity="0.6"/>
        </svg>`;
      case 'sapphire':
        return `<svg viewBox="0 0 64 64" aria-hidden="true">
          <polygon points="32,6 56,18 50,44 32,58 14,44 8,18" fill="${p.outer}" stroke="${p.inner}" stroke-width="1.5"/>
          <polygon points="32,12 50,21 45,42 32,52 19,42 14,21" fill="${p.mid}"/>
          <polygon points="32,18 43,24 40,39 32,46 24,39 21,24" fill="${p.inner}" opacity="0.85"/>
          <polygon points="32,12 50,21 32,28 14,21" fill="${p.highlight}" opacity="0.52"/>
        </svg>`;
      case 'emerald':
        return `<svg viewBox="0 0 64 64" aria-hidden="true">
          <polygon points="16,8 48,8 56,16 56,48 48,56 16,56 8,48 8,16" fill="${p.outer}" stroke="${p.inner}" stroke-width="1.5"/>
          <rect x="14" y="14" width="36" height="36" rx="4" fill="${p.mid}"/>
          <rect x="20" y="20" width="24" height="24" rx="2" fill="${p.inner}" opacity="0.85"/>
          <polygon points="14,14 50,14 44,20 20,20" fill="${p.highlight}" opacity="0.55"/>
        </svg>`;
      case 'amber':
        return `<svg viewBox="0 0 64 64" aria-hidden="true">
          <polygon points="32,5 59,32 32,59 5,32" fill="${p.outer}" stroke="${p.inner}" stroke-width="1.5"/>
          <polygon points="32,11 53,32 32,53 11,32" fill="${p.mid}"/>
          <polygon points="32,19 45,32 32,45 19,32" fill="${p.inner}" opacity="0.88"/>
          <polygon points="32,11 45,32 32,32 19,32" fill="${p.highlight}" opacity="0.55"/>
        </svg>`;
      case 'amethyst':
        return `<svg viewBox="0 0 64 64" aria-hidden="true">
          <polygon points="32,7 57,51 7,51" fill="${p.outer}" stroke="${p.inner}" stroke-width="1.5" stroke-linejoin="round"/>
          <polygon points="32,14 51,47 13,47" fill="${p.mid}" stroke-linejoin="round"/>
          <polygon points="32,22 44,43 20,43" fill="${p.inner}" opacity="0.85"/>
          <polygon points="32,14 42,32 22,32" fill="${p.highlight}" opacity="0.55"/>
        </svg>`;
      default:
        return `<svg viewBox="0 0 64 64" aria-hidden="true">
          <polygon points="32,5 54,18 54,46 32,59 10,46 10,18" fill="${p.outer}" stroke="${p.highlight}" stroke-width="1.6"/>
          <polygon points="32,10 49,21 49,43 32,54 15,43 15,21" fill="${p.mid}"/>
          <polygon points="32,15 44,24 44,40 32,49 20,40 20,24" fill="${p.inner}"/>
          <polygon points="32,15 44,24 32,32 20,24" fill="${p.highlight}" opacity="0.88"/>
        </svg>`;
    }
  }

  // Audio & Haptics Engine
  const feedback = {
    ctx: null,
    soundEnabled: true,
    hapticsEnabled: true,
    getContext() {
      if (!this.soundEnabled) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },
    vibrate(pattern) {
      if (!this.hapticsEnabled || typeof navigator.vibrate !== 'function') return;
      try {
        navigator.vibrate(pattern);
      } catch (_) {}
    },
    tone(freq, duration, type = 'sine', volume = 0.08, delay = 0, endFreq = null) {
      const ctx = this.getContext();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    },
    select() {
      this.vibrate(8);
      this.tone(540, 0.06, 'sine', 0.04, 0, 620);
    },
    swap() {
      this.vibrate(12);
      this.tone(360, 0.08, 'triangle', 0.05, 0, 480);
    },
    invalidSwap() {
      this.vibrate([12, 24, 12]);
      this.tone(190, 0.12, 'sawtooth', 0.04, 0, 140);
    },
    match(comboStep) {
      const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 987.77, 1046.5, 1174.66];
      const freq = scale[Math.min(Math.max(0, comboStep - 1), scale.length - 1)];
      this.vibrate(comboStep >= 2 ? [16, 22, 28] : 18);
      this.tone(freq, 0.18, 'triangle', 0.08, 0, freq * 1.12);
      this.tone(freq * 1.5, 0.14, 'sine', 0.05, 0.03);
    },
    fireBlast() {
      this.vibrate([32, 18, 45]);
      this.tone(180, 0.28, 'sawtooth', 0.08, 0, 58);
      this.tone(310, 0.2, 'triangle', 0.06, 0.02, 95);
    },
    electricZap() {
      this.vibrate([18, 12, 18, 12, 35]);
      this.tone(980, 0.16, 'square', 0.05, 0, 260);
      this.tone(1420, 0.12, 'sawtooth', 0.04, 0.03, 420);
    },
    levelUp() {
      this.vibrate([22, 28, 22, 28, 55]);
      [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => {
        this.tone(n, 0.24, 'triangle', 0.08, i * 0.07);
      });
    },
    newRecord() {
      this.vibrate([20, 25, 40]);
      this.tone(880, 0.2, 'sine', 0.07, 0);
      this.tone(1174.66, 0.28, 'triangle', 0.07, 0.08);
    },
    urgentTick() {
      this.tone(680, 0.045, 'sine', 0.03);
    },
    gameOver() {
      this.vibrate([40, 30, 60]);
      this.tone(392, 0.22, 'triangle', 0.07, 0, 349.23);
      this.tone(293.66, 0.32, 'triangle', 0.07, 0.16, 220);
    },
  };

  // LocalStorage Persistence
  function loadRecords() {
    const defaults = {
      bestScore: 0,
      bestLevel: 1,
      bestCombo: 1,
      highScoreStreak: 0,
      gamesPlayed: 0,
      soundEnabled: true,
      hapticsEnabled: true,
    };
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaults;
      const p = JSON.parse(raw);
      return {
        bestScore: typeof p.bestScore === 'number' && p.bestScore >= 0 ? p.bestScore : 0,
        bestLevel: typeof p.bestLevel === 'number' && p.bestLevel >= 1 ? p.bestLevel : 1,
        bestCombo: typeof p.bestCombo === 'number' && p.bestCombo >= 1 ? p.bestCombo : 1,
        highScoreStreak:
          typeof p.highScoreStreak === 'number' && p.highScoreStreak >= 0 ? p.highScoreStreak : 0,
        gamesPlayed:
          typeof p.gamesPlayed === 'number' && p.gamesPlayed >= 0 ? p.gamesPlayed : 0,
        soundEnabled: typeof p.soundEnabled === 'boolean' ? p.soundEnabled : true,
        hapticsEnabled: typeof p.hapticsEnabled === 'boolean' ? p.hapticsEnabled : true,
      };
    } catch (_) {
      return defaults;
    }
  }

  function saveRecords(rec) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(rec));
    } catch (_) {}
  }

  // Match-3 Engine
  let gemSeq = 1;
  function createGemId() {
    gemSeq += 1;
    return `gem_${gemSeq}`;
  }

  function getLevelGoal(level) {
    return level * 1200 + level * (level - 1) * 400;
  }

  function randomColor(exclude = []) {
    const pool = GEM_COLORS.filter((c) => !exclude.includes(c));
    const list = pool.length ? pool : GEM_COLORS;
    return list[Math.floor(Math.random() * list.length)];
  }

  function rollPowerUp(chance = 0.085) {
    const r = Math.random();
    if (r < chance * 0.5) return 'fire';
    if (r < chance) return 'electric';
    return 'none';
  }

  function hasMatchAt(board, r, c) {
    const target = board[r][c];
    if (!target) return false;
    const color = target.color;
    let h = 1;
    for (let cc = c - 1; cc >= 0 && board[r][cc] && board[r][cc].color === color; cc--) h += 1;
    for (let cc = c + 1; cc < GRID_SIZE && board[r][cc] && board[r][cc].color === color; cc++) h += 1;
    if (h >= 3) return true;

    let v = 1;
    for (let rr = r - 1; rr >= 0 && board[rr][c] && board[rr][c].color === color; rr--) v += 1;
    for (let rr = r + 1; rr < GRID_SIZE && board[rr][c] && board[rr][c].color === color; rr++) v += 1;
    return v >= 3;
  }

  function findValidMoves(board) {
    const moves = [];
    const testSwap = (r1, c1, r2, c2) => {
      const g1 = board[r1][c1];
      const g2 = board[r2][c2];
      if (!g1 || !g2 || g1.color === g2.color) return false;
      board[r1][c1] = g2;
      board[r2][c2] = g1;
      const ok = hasMatchAt(board, r1, c1) || hasMatchAt(board, r2, c2);
      board[r1][c1] = g1;
      board[r2][c2] = g2;
      return ok;
    };

    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (c + 1 < GRID_SIZE && testSwap(r, c, r, c + 1)) {
          moves.push([{ row: r, col: c }, { row: r, col: c + 1 }]);
        }
        if (r + 1 < GRID_SIZE && testSwap(r, c, r + 1, c)) {
          moves.push([{ row: r, col: c }, { row: r + 1, col: c }]);
        }
      }
    }
    return moves;
  }

  function createInitialBoard() {
    for (let attempt = 0; attempt < 40; attempt++) {
      const grid = [];
      for (let r = 0; r < GRID_SIZE; r++) {
        const row = [];
        for (let c = 0; c < GRID_SIZE; c++) {
          const excluded = [];
          if (c >= 2 && row[c - 1].color === row[c - 2].color) excluded.push(row[c - 1].color);
          if (r >= 2 && grid[r - 1][c].color === grid[r - 2][c].color) excluded.push(grid[r - 1][c].color);
          row.push({
            id: createGemId(),
            color: randomColor(excluded),
            powerUp: rollPowerUp(0.06),
            row: r,
            col: c,
            spawnOffset: 0,
            isClearing: false,
          });
        }
        grid.push(row);
      }
      if (findValidMoves(grid).length > 0) return grid;
    }

    const fallback = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      const row = [];
      for (let c = 0; c < GRID_SIZE; c++) {
        row.push({
          id: createGemId(),
          color: GEM_COLORS[(r * 2 + c) % GEM_COLORS.length],
          powerUp: 'none',
          row: r,
          col: c,
          spawnOffset: 0,
          isClearing: false,
        });
      }
      fallback.push(row);
    }
    fallback[3][2].color = 'ruby';
    fallback[3][3].color = 'ruby';
    fallback[3][4].color = 'sapphire';
    fallback[2][4].color = 'ruby';
    return fallback;
  }

  function findMatchGroups(board) {
    const runs = [];

    for (let r = 0; r < GRID_SIZE; r++) {
      let c = 0;
      while (c < GRID_SIZE) {
        const g = board[r][c];
        if (!g) {
          c += 1;
          continue;
        }
        let end = c + 1;
        while (end < GRID_SIZE && board[r][end] && board[r][end].color === g.color) end += 1;
        if (end - c >= 3) {
          const cells = [];
          for (let k = c; k < end; k++) cells.push({ row: r, col: k });
          runs.push({ cells, orientation: 'horizontal', color: g.color });
        }
        c = end;
      }
    }

    for (let c = 0; c < GRID_SIZE; c++) {
      let r = 0;
      while (r < GRID_SIZE) {
        const g = board[r][c];
        if (!g) {
          r += 1;
          continue;
        }
        let end = r + 1;
        while (end < GRID_SIZE && board[end][c] && board[end][c].color === g.color) end += 1;
        if (end - r >= 3) {
          const cells = [];
          for (let k = r; k < end; k++) cells.push({ row: k, col: c });
          runs.push({ cells, orientation: 'vertical', color: g.color });
        }
        r = end;
      }
    }

    if (runs.length === 0) return [];

    const visited = new Array(runs.length).fill(false);
    const groups = [];
    const shareCell = (a, b) =>
      a.color === b.color &&
      a.cells.some((ca) => b.cells.some((cb) => ca.row === cb.row && ca.col === cb.col));

    for (let i = 0; i < runs.length; i++) {
      if (visited[i]) continue;
      visited[i] = true;
      const queue = [runs[i]];
      const map = new Map();
      let hasH = false;
      let hasV = false;

      while (queue.length > 0) {
        const cur = queue.shift();
        if (cur.orientation === 'horizontal') hasH = true;
        if (cur.orientation === 'vertical') hasV = true;
        cur.cells.forEach((cell) => map.set(`${cell.row},${cell.col}`, cell));
        for (let j = 0; j < runs.length; j++) {
          if (!visited[j] && shareCell(cur, runs[j])) {
            visited[j] = true;
            queue.push(runs[j]);
          }
        }
      }

      groups.push({
        cells: Array.from(map.values()),
        orientation: hasH && hasV ? 'mixed' : hasH ? 'horizontal' : 'vertical',
        color: runs[i].color,
      });
    }

    return groups;
  }

  function resolveMatchClears(board, matchGroups) {
    const clearedSet = new Map();
    const triggeredPowerIds = new Set();
    const fireOrigins = [];
    const electricOrigins = [];
    const queue = [];

    const addCleared = (r, c) => {
      if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE || !board[r][c]) return;
      clearedSet.set(`${r},${c}`, { row: r, col: c });
    };

    for (const group of matchGroups) {
      for (const cell of group.cells) {
        addCleared(cell.row, cell.col);
        const gem = board[cell.row][cell.col];
        if (gem && gem.powerUp !== 'none' && !triggeredPowerIds.has(gem.id)) {
          triggeredPowerIds.add(gem.id);
          queue.push({ gem, groupCells: group.cells, orientation: group.orientation });
        }
      }
    }

    let electricFlip = 0;
    while (queue.length > 0) {
      const { gem, groupCells, orientation } = queue.shift();

      if (gem.powerUp === 'fire') {
        const blastMap = new Map();
        for (const origin of groupCells) {
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const nr = origin.row + dr;
              const nc = origin.col + dc;
              if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE && board[nr][nc]) {
                blastMap.set(`${nr},${nc}`, { row: nr, col: nc });
                addCleared(nr, nc);
                const neighbor = board[nr][nc];
                if (neighbor.powerUp !== 'none' && !triggeredPowerIds.has(neighbor.id)) {
                  triggeredPowerIds.add(neighbor.id);
                  queue.push({
                    gem: neighbor,
                    groupCells: [{ row: nr, col: nc }],
                    orientation: 'mixed',
                  });
                }
              }
            }
          }
        }
        fireOrigins.push({
          row: gem.row,
          col: gem.col,
          blastCells: Array.from(blastMap.values()),
        });
      } else if (gem.powerUp === 'electric') {
        let axis;
        if (orientation === 'horizontal') axis = 'row';
        else if (orientation === 'vertical') axis = 'col';
        else {
          electricFlip += 1;
          axis = (gem.row + gem.col + electricFlip) % 2 === 0 ? 'row' : 'col';
        }
        electricOrigins.push({ row: gem.row, col: gem.col, axis });

        if (axis === 'row') {
          for (let c = 0; c < GRID_SIZE; c++) {
            addCleared(gem.row, c);
            const target = board[gem.row][c];
            if (target && target.powerUp !== 'none' && !triggeredPowerIds.has(target.id)) {
              triggeredPowerIds.add(target.id);
              queue.push({ gem: target, groupCells: [{ row: gem.row, col: c }], orientation: 'vertical' });
            }
          }
        } else {
          for (let r = 0; r < GRID_SIZE; r++) {
            addCleared(r, gem.col);
            const target = board[r][gem.col];
            if (target && target.powerUp !== 'none' && !triggeredPowerIds.has(target.id)) {
              triggeredPowerIds.add(target.id);
              queue.push({ gem: target, groupCells: [{ row: r, col: gem.col }], orientation: 'horizontal' });
            }
          }
        }
      }
    }

    return {
      clearedCells: Array.from(clearedSet.values()),
      fireOrigins,
      electricOrigins,
    };
  }

  function applyGravityAndRefill(board, clearedCells, bonusSpawns = []) {
    const nextBoard = Array.from({ length: GRID_SIZE }, () =>
      Array.from({ length: GRID_SIZE }, () => null)
    );
    const clearedKeys = new Set(clearedCells.map((c) => `${c.row},${c.col}`));
    const bonusMap = new Map();
    bonusSpawns.forEach((b) => bonusMap.set(`${b.row},${b.col}`, b));

    for (let c = 0; c < GRID_SIZE; c++) {
      const survivors = [];
      for (let r = GRID_SIZE - 1; r >= 0; r--) {
        if (!clearedKeys.has(`${r},${c}`) && board[r][c]) {
          survivors.push({ ...board[r][c], spawnOffset: 0, isClearing: false });
        }
      }

      let emptyCount = 0;
      for (let r = 0; r < GRID_SIZE; r++) {
        if (clearedKeys.has(`${r},${c}`) && !bonusMap.has(`${r},${c}`)) emptyCount += 1;
      }

      for (let r = GRID_SIZE - 1; r >= 0; r--) {
        const bonus = bonusMap.get(`${r},${c}`);
        if (bonus) {
          nextBoard[r][c] = {
            id: createGemId(),
            color: bonus.color,
            powerUp: bonus.powerUp,
            row: r,
            col: c,
            spawnOffset: 0,
            isClearing: false,
          };
        }
      }

      let survivorIdx = 0;
      let spawnDepth = 0;
      for (let r = GRID_SIZE - 1; r >= 0; r--) {
        if (nextBoard[r][c]) continue;
        if (survivorIdx < survivors.length) {
          nextBoard[r][c] = { ...survivors[survivorIdx++], row: r, col: c, spawnOffset: 0 };
        } else {
          spawnDepth += 1;
          nextBoard[r][c] = {
            id: createGemId(),
            color: randomColor(),
            powerUp: rollPowerUp(0.085),
            row: r,
            col: c,
            spawnOffset: emptyCount > 0 ? Math.max(emptyCount, spawnDepth) : spawnDepth,
            isClearing: false,
          };
        }
      }
    }

    return nextBoard;
  }

  function reshuffleBoard(board) {
    for (let attempt = 0; attempt < 30; attempt++) {
      const flat = board.flat().map((g) => ({ ...g }));
      for (let i = flat.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [flat[i], flat[j]] = [flat[j], flat[i]];
      }
      const next = [];
      for (let r = 0; r < GRID_SIZE; r++) {
        const row = [];
        for (let c = 0; c < GRID_SIZE; c++) {
          row.push({ ...flat[r * GRID_SIZE + c], row: r, col: c, spawnOffset: 0, isClearing: false });
        }
        next.push(row);
      }
      if (findMatchGroups(next).length === 0 && findValidMoves(next).length > 0) return next;
    }
    return createInitialBoard();
  }

  // Application State & DOM Refs
  const records = loadRecords();
  feedback.soundEnabled = records.soundEnabled;
  feedback.hapticsEnabled = records.hapticsEnabled;

  const state = {
    phase: 'TITLE_MENU',
    board: createInitialBoard(),
    selectedCoord: null,
    hintCoords: [],
    score: 0,
    level: 1,
    timeLeft: STARTING_TIME,
    activeCombo: 1,
    maxComboThisRun: 1,
    hotStreak: 0,
    brokeRecordThisRun: false,
    baselineBestScore: records.bestScore,
    isBusy: false,
    runId: 0,
    lastUrgentSec: null,
    rafId: 0,
    lastFrameTime: 0,
  };

  const dom = {
    headerBestScore: document.getElementById('header-best-score'),
    headerBestStreak: document.getElementById('header-best-streak'),
    btnSound: document.getElementById('btn-sound'),
    iconSoundOn: document.getElementById('icon-sound-on'),
    iconSoundOff: document.getElementById('icon-sound-off'),
    btnHaptics: document.getElementById('btn-haptics'),
    btnPause: document.getElementById('btn-pause'),
    btnResumeTop: document.getElementById('btn-resume-top'),
    mobileLevelGoal: document.getElementById('mobile-level-goal'),
    mobileScore: document.getElementById('mobile-score'),
    mobileRecordLabel: document.getElementById('mobile-record-label'),
    mobileStreakLabel: document.getElementById('mobile-streak-label'),
    mobileTime: document.getElementById('mobile-time'),
    mobileTimeBar: document.getElementById('mobile-time-bar'),
    boardFrame: document.getElementById('board-frame'),
    boardCells: document.getElementById('board-cells'),
    effectsLayer: document.getElementById('effects-layer'),
    gemsLayer: document.getElementById('gems-layer'),
    popupsLayer: document.getElementById('popups-layer'),
    bannerToast: document.getElementById('banner-toast'),
    overlayTitle: document.getElementById('overlay-title'),
    titleBestScore: document.getElementById('title-best-score'),
    overlayPause: document.getElementById('overlay-pause'),
    pauseSummary: document.getElementById('pause-summary'),
    overlayGameover: document.getElementById('overlay-gameover'),
    gameoverStatusText: document.getElementById('gameover-status-text'),
    gameoverScore: document.getElementById('gameover-score'),
    gameoverLevel: document.getElementById('gameover-level'),
    gameoverCombo: document.getElementById('gameover-combo'),
    gameoverStreak: document.getElementById('gameover-streak'),
    gameoverBestLine: document.getElementById('gameover-best-line'),
    hudScore: document.getElementById('hud-score'),
    hudTimerLabel: document.getElementById('hud-timer-label'),
    hudTime: document.getElementById('hud-time'),
    hudTimeBar: document.getElementById('hud-time-bar'),
    hudLevel: document.getElementById('hud-level'),
    hudGoal: document.getElementById('hud-goal'),
    hudLevelBar: document.getElementById('hud-level-bar'),
    streakCard: document.getElementById('streak-card'),
    streakTitle: document.getElementById('streak-title'),
    streakTarget: document.getElementById('streak-target'),
    streakBar: document.getElementById('streak-bar'),
    hudCombo: document.getElementById('hud-combo'),
    hudHotStreak: document.getElementById('hud-hot-streak'),
    hudRecordStreak: document.getElementById('hud-record-streak'),
    btnHint: document.getElementById('btn-hint'),
    btnNewGame: document.getElementById('btn-new-game'),
    btnStart: document.getElementById('btn-start'),
    btnResume: document.getElementById('btn-resume'),
    btnPauseRestart: document.getElementById('btn-pause-restart'),
    btnPlayAgain: document.getElementById('btn-play-again'),
  };

  // Build 8x8 recessed grid cells once
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const cell = document.createElement('div');
      cell.className = `board-cell-bg ${(r + c) % 2 === 0 ? 'is-alt' : ''}`;
      dom.boardCells.appendChild(cell);
    }
  }

  const gemElements = new Map();
  let dragState = null;

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function showBanner(text, duration = 1400) {
    dom.bannerToast.textContent = text;
    dom.bannerToast.classList.remove('hidden');
    const id = state.runId;
    setTimeout(() => {
      if (state.runId === id && dom.bannerToast.textContent === text) {
        dom.bannerToast.classList.add('hidden');
      }
    }, duration);
  }

  function triggerShake(intensity) {
    dom.boardFrame.classList.remove('shake-light', 'shake-heavy');
    void dom.boardFrame.offsetWidth;
    dom.boardFrame.classList.add(intensity === 'heavy' ? 'shake-heavy' : 'shake-light');
    setTimeout(() => {
      dom.boardFrame.classList.remove('shake-light', 'shake-heavy');
    }, intensity === 'heavy' ? 330 : 250);
  }

  function spawnPopup(row, col, text, tone, subText) {
    const el = document.createElement('div');
    el.className = 'score-popup';
    const leftPct = Math.min(86, Math.max(14, (col + 0.5) * 12.5));
    const topPct = Math.min(88, Math.max(14, (row + 0.5) * 12.5));
    el.style.left = `${leftPct}%`;
    el.style.top = `${topPct}%`;

    const toneColor =
      tone === 'record'
        ? '#FCD34D'
        : tone === 'fire'
          ? '#FDBA74'
          : tone === 'electric'
            ? '#A5F3FC'
            : tone === 'combo'
              ? '#6EE7B7'
              : '#FFFFFF';

    const main = document.createElement('div');
    main.className = 'score-popup-main';
    main.style.color = toneColor;
    main.textContent = text;
    el.appendChild(main);

    if (subText) {
      const sub = document.createElement('div');
      sub.className = 'score-popup-sub';
      sub.textContent = subText;
      el.appendChild(sub);
    }

    dom.popupsLayer.appendChild(el);
    setTimeout(() => el.remove(), 900);
  }

  function spawnBlastEffects(fireOrigins, electricOrigins) {
    for (const f of fireOrigins) {
      const ring = document.createElement('div');
      ring.className = 'fire-ring-fx';
      ring.style.left = `${(f.col + 0.5) * 12.5}%`;
      ring.style.top = `${(f.row + 0.5) * 12.5}%`;
      ring.style.width = '38%';
      ring.style.height = '38%';
      ring.style.marginLeft = '-19%';
      ring.style.marginTop = '-19%';
      dom.effectsLayer.appendChild(ring);
      setTimeout(() => ring.remove(), 400);

      for (const cell of f.blastCells) {
        const box = document.createElement('div');
        box.className = 'fire-cell-fx';
        box.style.left = `${cell.col * 12.5}%`;
        box.style.top = `${cell.row * 12.5}%`;
        const inner = document.createElement('div');
        inner.className = 'fire-cell-fx-inner';
        box.appendChild(inner);
        dom.effectsLayer.appendChild(box);
        setTimeout(() => box.remove(), 400);
      }
    }

    for (const e of electricOrigins) {
      const beam = document.createElement('div');
      if (e.axis === 'row') {
        beam.className = 'electric-beam-h';
        beam.style.top = `${(e.row + 0.12) * 12.5}%`;
        beam.style.height = `${0.76 * 12.5}%`;
      } else {
        beam.className = 'electric-beam-v';
        beam.style.left = `${(e.col + 0.12) * 12.5}%`;
        beam.style.width = `${0.76 * 12.5}%`;
      }
      dom.effectsLayer.appendChild(beam);
      setTimeout(() => beam.remove(), 360);
    }
  }

  function createGemElement(gem) {
    const slot = document.createElement('div');
    slot.className = 'gem-slot';
    slot.setAttribute('role', 'button');
    slot.setAttribute('tabindex', '0');
    slot.dataset.gemId = gem.id;

    const inner = document.createElement('div');
    inner.className = 'gem-inner';

    if (gem.powerUp === 'fire') {
      slot.classList.add('is-power');
      const aura = document.createElement('span');
      aura.className = 'power-aura power-aura-fire';
      inner.appendChild(aura);
    } else if (gem.powerUp === 'electric') {
      slot.classList.add('is-power');
      const aura = document.createElement('span');
      aura.className = 'power-aura power-aura-electric';
      inner.appendChild(aura);
    }

    const svgWrap = document.createElement('div');
    svgWrap.className = 'gem-svg-wrap';
    svgWrap.innerHTML = getGemSvgMarkup(gem.color);
    inner.appendChild(svgWrap);

    if (gem.powerUp === 'fire') {
      const badge = document.createElement('div');
      badge.className = 'power-badge power-badge-fire';
      badge.title = 'Fire Gem: clears all gems touching this match';
      badge.innerHTML = `<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M12 2c.6 3.2-1.2 5.2-2.6 7-.9 1.2-1.4 2.4-1.4 3.8a4 4 0 0 0 8 0c0-2.5-1.4-4.7-3.2-6.5-.3-.3-.6-.7-.8-1.1V2z"/></svg>`;
      inner.appendChild(badge);
    } else if (gem.powerUp === 'electric') {
      const badge = document.createElement('div');
      badge.className = 'power-badge power-badge-electric';
      badge.title = 'Electricity Gem: clears an entire row or column';
      badge.innerHTML = `<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`;
      inner.appendChild(badge);
    }

    slot.appendChild(inner);

    slot.addEventListener('pointerdown', (e) => {
      if (state.phase !== 'PLAYING' || state.isBusy) return;
      e.preventDefault();
      try {
        slot.setPointerCapture(e.pointerId);
      } catch (_) {}
      dragState = {
        row: Number(slot.dataset.row),
        col: Number(slot.dataset.col),
        startX: e.clientX,
        startY: e.clientY,
        pointerId: e.pointerId,
        triggered: false,
      };
    });

    slot.addEventListener('keydown', (e) => {
      if (state.phase !== 'PLAYING' || state.isBusy) return;
      const r = Number(slot.dataset.row);
      const c = Number(slot.dataset.col);
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleSelectGem({ row: r, col: c });
      }
    });

    return slot;
  }

  function renderBoard() {
    const activeIds = new Set();

    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const gem = state.board[r][c];
        activeIds.add(gem.id);
        let el = gemElements.get(gem.id);

        if (!el) {
          el = createGemElement(gem);
          gemElements.set(gem.id, el);
          if (gem.spawnOffset > 0) {
            const startRow = gem.row - gem.spawnOffset;
            el.style.transform = `translate3d(${gem.col * 100}%, ${startRow * 100}%, 0)`;
            el.style.opacity = '0.25';
            dom.gemsLayer.appendChild(el);
            const targetEl = el;
            const targetCol = gem.col;
            const targetRow = gem.row;
            requestAnimationFrame(() => {
              requestAnimationFrame(() => {
                targetEl.style.transform = `translate3d(${targetCol * 100}%, ${targetRow * 100}%, 0)`;
                targetEl.style.opacity = '1';
              });
            });
          } else {
            el.style.transform = `translate3d(${gem.col * 100}%, ${gem.row * 100}%, 0)`;
            el.style.opacity = '1';
            dom.gemsLayer.appendChild(el);
          }
        } else {
          el.style.transform = `translate3d(${gem.col * 100}%, ${gem.row * 100}%, 0)`;
          el.style.opacity = '1';
        }

        el.dataset.row = String(gem.row);
        el.dataset.col = String(gem.col);
        el.setAttribute(
          'aria-label',
          `${gem.color} gem${gem.powerUp !== 'none' ? ` with ${gem.powerUp} power-up` : ''} at row ${gem.row + 1} column ${gem.col + 1}`
        );

        const isSelected =
          state.selectedCoord !== null &&
          state.selectedCoord.row === gem.row &&
          state.selectedCoord.col === gem.col;
        const isHinted = state.hintCoords.some((h) => h.row === gem.row && h.col === gem.col);

        el.classList.toggle('is-selected', isSelected);
        el.classList.toggle('is-hinted', isHinted);
        el.classList.toggle('is-clearing', Boolean(gem.isClearing));
      }
    }

    for (const [id, el] of gemElements.entries()) {
      if (!activeIds.has(id)) {
        el.remove();
        gemElements.delete(id);
      }
    }
  }

  function renderHud() {
    const goal = getLevelGoal(state.level);
    const prevGoal = state.level > 1 ? getLevelGoal(state.level - 1) : 0;
    const levelSpan = Math.max(1, goal - prevGoal);
    const levelPct = Math.min(100, Math.max(0, ((state.score - prevGoal) / levelSpan) * 100));
    const timerPct = Math.min(100, Math.max(0, (state.timeLeft / STARTING_TIME) * 100));

    const isCritical = state.timeLeft <= 5;
    const isLow = state.timeLeft > 5 && state.timeLeft <= 10;
    const timerLabel = isCritical ? 'CRITICAL' : isLow ? 'LOW TIME' : 'ACTIVE';
    const timeTextClass = isCritical ? 'text-rose' : isLow ? 'text-amber' : 'text-emerald';
    const timeBarClass = isCritical ? 'bg-rose' : isLow ? 'bg-amber' : 'bg-emerald';

    dom.headerBestScore.textContent = records.bestScore.toLocaleString();
    dom.headerBestStreak.textContent = String(records.highScoreStreak);
    dom.titleBestScore.textContent = records.bestScore.toLocaleString();

    dom.iconSoundOn.classList.toggle('hidden', !records.soundEnabled);
    dom.iconSoundOff.classList.toggle('hidden', records.soundEnabled);
    dom.btnHaptics.classList.toggle('is-off', !records.hapticsEnabled);

    dom.btnPause.classList.toggle('hidden', state.phase !== 'PLAYING');
    dom.btnResumeTop.classList.toggle('hidden', state.phase !== 'PAUSED');
    dom.btnHint.disabled = state.phase !== 'PLAYING' || state.isBusy;

    // Desktop HUD
    dom.hudScore.textContent = state.score.toLocaleString();
    dom.hudTimerLabel.textContent = timerLabel;
    dom.hudTime.textContent = `${state.timeLeft.toFixed(1)}s`;
    dom.hudTime.className = `hud-time mono-num ${timeTextClass}`;
    dom.hudTimeBar.className = `progress-fill ${timeBarClass}`;
    dom.hudTimeBar.style.width = `${timerPct}%`;

    dom.hudLevel.textContent = `Level ${state.level}`;
    dom.hudGoal.textContent = `Goal ${goal.toLocaleString()}`;
    dom.hudLevelBar.style.width = `${levelPct}%`;

    const recordTarget = Math.max(1, records.bestScore);
    const recordPct =
      records.bestScore === 0 ? 100 : Math.min(100, Math.max(0, (state.score / recordTarget) * 100));

    dom.streakCard.classList.toggle('is-record-active', state.brokeRecordThisRun);
    dom.streakTitle.textContent = state.brokeRecordThisRun
      ? 'New High-Score Streak'
      : 'High Score Chase';
    dom.streakTarget.textContent = state.brokeRecordThisRun
      ? `Streak ${records.highScoreStreak + (state.score > records.bestScore ? 1 : 0)}`
      : `Best ${records.bestScore.toLocaleString()}`;
    dom.streakBar.className = `progress-fill ${state.brokeRecordThisRun ? 'bg-amber' : 'bg-sky'}`;
    dom.streakBar.style.width = `${recordPct}%`;
    dom.hudCombo.textContent = `${Math.max(1, state.activeCombo)}x`;
    dom.hudHotStreak.textContent = String(state.hotStreak);
    dom.hudRecordStreak.textContent = String(records.highScoreStreak);

    // Mobile HUD
    dom.mobileLevelGoal.textContent = `Lvl ${state.level} · Goal ${goal.toLocaleString()}`;
    dom.mobileScore.textContent = state.score.toLocaleString();
    dom.mobileRecordLabel.textContent = state.brokeRecordThisRun
      ? 'New Record!'
      : `Best ${records.bestScore.toLocaleString()}`;
    dom.mobileRecordLabel.classList.toggle('is-record', state.brokeRecordThisRun);
    dom.mobileStreakLabel.textContent =
      state.activeCombo >= 2
        ? `${state.activeCombo}x Combo`
        : `Streak ${state.hotStreak > 0 ? state.hotStreak : records.highScoreStreak}`;
    dom.mobileTime.textContent = `${state.timeLeft.toFixed(1)}s`;
    dom.mobileTime.className = `mono-num mobile-time-val ${timeTextClass}`;
    dom.mobileTimeBar.className = `progress-fill ${timeBarClass}`;
    dom.mobileTimeBar.style.width = `${timerPct}%`;

    // Overlays
    dom.overlayTitle.classList.toggle('hidden', state.phase !== 'TITLE_MENU');
    dom.overlayPause.classList.toggle('hidden', state.phase !== 'PAUSED');
    dom.overlayGameover.classList.toggle('hidden', state.phase !== 'GAME_OVER');

    if (state.phase === 'PAUSED') {
      dom.pauseSummary.textContent = `Level ${state.level} · ${state.score.toLocaleString()} pts · ${state.timeLeft.toFixed(1)}s left`;
    }
  }

  function stopClock() {
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = 0;
    }
  }

  function startClock() {
    stopClock();
    state.lastFrameTime = performance.now();

    const tick = (now) => {
      if (state.phase !== 'PLAYING') return;
      const dt = Math.min(0.1, (now - state.lastFrameTime) / 1000);
      state.lastFrameTime = now;

      state.timeLeft = Math.max(0, state.timeLeft - dt);

      if (state.timeLeft > 0 && state.timeLeft <= 5) {
        const sec = Math.ceil(state.timeLeft);
        if (state.lastUrgentSec !== sec) {
          state.lastUrgentSec = sec;
          feedback.urgentTick();
        }
      } else {
        state.lastUrgentSec = null;
      }

      renderHud();

      if (state.timeLeft <= 0) {
        finalizeGameOver();
        return;
      }

      state.rafId = requestAnimationFrame(tick);
    };

    state.rafId = requestAnimationFrame(tick);
  }

  function finalizeGameOver() {
    stopClock();
    state.runId += 1;
    state.isBusy = false;
    state.selectedCoord = null;
    state.hintCoords = [];
    state.phase = 'GAME_OVER';
    feedback.gameOver();

    const finalScore = state.score;
    const beatBest = finalScore > records.bestScore && finalScore > 0;
    records.bestScore = Math.max(records.bestScore, finalScore);
    records.bestLevel = Math.max(records.bestLevel, state.level);
    records.bestCombo = Math.max(records.bestCombo, state.maxComboThisRun);
    records.highScoreStreak = beatBest
      ? records.highScoreStreak + 1
      : finalScore === 0
        ? records.highScoreStreak
        : 0;
    records.gamesPlayed += 1;
    saveRecords(records);

    dom.gameoverStatusText.textContent = state.brokeRecordThisRun
      ? 'New High Score Achieved'
      : 'Time Up';
    dom.gameoverScore.textContent = finalScore.toLocaleString();
    dom.gameoverLevel.textContent = String(state.level);
    dom.gameoverCombo.textContent = `${state.maxComboThisRun}x`;
    dom.gameoverStreak.textContent = String(records.highScoreStreak);
    dom.gameoverBestLine.textContent = `Personal Best ${records.bestScore.toLocaleString()} · Best Level ${records.bestLevel}`;

    renderBoard();
    renderHud();
  }

  function startNewGame() {
    stopClock();
    state.runId += 1;
    state.board = createInitialBoard();
    state.baselineBestScore = records.bestScore;
    state.score = 0;
    state.level = 1;
    state.timeLeft = STARTING_TIME;
    state.activeCombo = 1;
    state.maxComboThisRun = 1;
    state.hotStreak = 0;
    state.brokeRecordThisRun = false;
    state.selectedCoord = null;
    state.hintCoords = [];
    state.isBusy = false;
    state.lastUrgentSec = null;
    state.phase = 'PLAYING';

    dom.bannerToast.classList.add('hidden');
    dom.popupsLayer.innerHTML = '';
    dom.effectsLayer.innerHTML = '';
    feedback.select();
    renderBoard();
    renderHud();
    startClock();
  }

  function pauseGame() {
    if (state.phase !== 'PLAYING') return;
    stopClock();
    state.phase = 'PAUSED';
    renderHud();
  }

  function resumeGame() {
    if (state.phase !== 'PAUSED') return;
    state.phase = 'PLAYING';
    renderHud();
    startClock();
  }

  async function handleSwapAttempt(from, to) {
    if (state.phase !== 'PLAYING' || state.isBusy) return;
    const dist = Math.abs(from.row - to.row) + Math.abs(from.col - to.col);
    if (dist !== 1) return;

    const activeRunId = state.runId;
    state.isBusy = true;
    state.selectedCoord = null;
    state.hintCoords = [];
    renderHud();

    const gemA = state.board[from.row][from.col];
    const gemB = state.board[to.row][to.col];

    state.board[from.row][from.col] = { ...gemB, row: from.row, col: from.col };
    state.board[to.row][to.col] = { ...gemA, row: to.row, col: to.col };
    feedback.swap();
    renderBoard();

    await sleep(175);
    if (state.runId !== activeRunId) return;

    let groups = findMatchGroups(state.board);
    if (groups.length === 0) {
      feedback.invalidSwap();
      state.board[from.row][from.col] = { ...gemA, row: from.row, col: from.col };
      state.board[to.row][to.col] = { ...gemB, row: to.row, col: to.col };
      renderBoard();
      await sleep(175);
      if (state.runId === activeRunId) {
        state.isBusy = false;
        renderHud();
      }
      return;
    }

    let moveCombo = 0;
    let waveIndex = 0;

    while (groups.length > 0) {
      if (state.runId !== activeRunId) return;
      waveIndex += 1;

      const bonusSpawns = [];
      let waveBasePoints = 0;

      for (const group of groups) {
        moveCombo += 1;
        const size = group.cells.length;
        const basePts = size >= 5 ? 300 : size === 4 ? 180 : 100;
        waveBasePoints += basePts * moveCombo;

        const hasExistingPower = group.cells.some(
          (c) => state.board[c.row][c.col].powerUp !== 'none'
        );
        if (size >= 4 && !hasExistingPower) {
          const targetCell =
            waveIndex === 1 && group.cells.some((c) => c.row === to.row && c.col === to.col)
              ? to
              : waveIndex === 1 && group.cells.some((c) => c.row === from.row && c.col === from.col)
                ? from
                : group.cells[Math.floor(group.cells.length / 2)];
          bonusSpawns.push({
            row: targetCell.row,
            col: targetCell.col,
            color: group.color,
            powerUp: size >= 5 || group.orientation === 'mixed' ? 'fire' : 'electric',
          });
        }
      }

      const addedSeconds = groups.length * TIME_BONUS_PER_SET;
      state.timeLeft += addedSeconds;

      const powerResult = resolveMatchClears(state.board, groups);
      const matchedKeys = new Set(groups.flatMap((g) => g.cells.map((c) => `${c.row},${c.col}`)));
      const bonusCleared = powerResult.clearedCells.filter(
        (c) => !matchedKeys.has(`${c.row},${c.col}`)
      ).length;
      const wavePoints = waveBasePoints + bonusCleared * 40 * moveCombo;

      state.activeCombo = moveCombo;
      if (moveCombo > state.maxComboThisRun) state.maxComboThisRun = moveCombo;

      for (const c of powerResult.clearedCells) {
        if (state.board[c.row][c.col]) {
          state.board[c.row][c.col].isClearing = true;
        }
      }
      renderBoard();

      spawnBlastEffects(powerResult.fireOrigins, powerResult.electricOrigins);
      if (powerResult.fireOrigins.length > 0) {
        feedback.fireBlast();
        triggerShake('heavy');
      } else if (powerResult.electricOrigins.length > 0) {
        feedback.electricZap();
        triggerShake('heavy');
      } else {
        feedback.match(moveCombo);
        if (moveCombo >= 2) triggerShake('light');
      }

      state.score += wavePoints;

      const anchor = groups[0].cells[Math.floor(groups[0].cells.length / 2)];
      const tone =
        powerResult.fireOrigins.length > 0
          ? 'fire'
          : powerResult.electricOrigins.length > 0
            ? 'electric'
            : moveCombo >= 2
              ? 'combo'
              : 'normal';

      spawnPopup(
        anchor.row,
        anchor.col,
        `+${wavePoints.toLocaleString()}${moveCombo >= 2 ? ` · ${moveCombo}x` : ''}`,
        tone,
        `+${addedSeconds}s`
      );

      if (
        state.baselineBestScore > 0 &&
        state.score > state.baselineBestScore &&
        !state.brokeRecordThisRun
      ) {
        state.brokeRecordThisRun = true;
        feedback.newRecord();
        spawnPopup(Math.max(1, anchor.row - 1), anchor.col, 'NEW RECORD!', 'record');
        showBanner('New High Score Streak Active!', 1500);
      } else if (state.baselineBestScore === 0 && state.score > 0 && !state.brokeRecordThisRun) {
        state.brokeRecordThisRun = true;
      }

      if (state.score >= getLevelGoal(state.level)) {
        while (state.score >= getLevelGoal(state.level)) {
          state.level += 1;
        }
        const nextGoal = getLevelGoal(state.level);
        state.timeLeft = STARTING_TIME;
        state.lastUrgentSec = null;
        feedback.levelUp();
        showBanner(`Level ${state.level} · Goal ${nextGoal.toLocaleString()} · 30s Reset`, 1800);
      }

      if (state.score > records.bestScore) {
        records.bestScore = state.score;
        records.bestLevel = Math.max(records.bestLevel, state.level);
        records.bestCombo = Math.max(records.bestCombo, state.maxComboThisRun);
        saveRecords(records);
      }

      renderHud();

      await sleep(195);
      if (state.runId !== activeRunId) return;

      state.board = applyGravityAndRefill(state.board, powerResult.clearedCells, bonusSpawns);
      renderBoard();

      await sleep(245);
      if (state.runId !== activeRunId) return;

      groups = findMatchGroups(state.board);
    }

    state.hotStreak = moveCombo >= 2 ? state.hotStreak + 1 : 0;
    state.activeCombo = 1;

    if (findValidMoves(state.board).length === 0) {
      state.board = reshuffleBoard(state.board);
      renderBoard();
      showBanner('Board Reshuffled · New Moves Ready', 1200);
    }

    if (state.runId === activeRunId) {
      state.isBusy = false;
      renderHud();
    }
  }

  function handleSelectGem(coord) {
    if (state.phase !== 'PLAYING' || state.isBusy) return;
    if (!state.selectedCoord) {
      state.selectedCoord = coord;
      feedback.select();
      renderBoard();
      return;
    }
    if (state.selectedCoord.row === coord.row && state.selectedCoord.col === coord.col) {
      state.selectedCoord = null;
      renderBoard();
      return;
    }
    const dist =
      Math.abs(state.selectedCoord.row - coord.row) +
      Math.abs(state.selectedCoord.col - coord.col);
    if (dist === 1) {
      handleSwapAttempt(state.selectedCoord, coord);
    } else {
      state.selectedCoord = coord;
      feedback.select();
      renderBoard();
    }
  }

  // Board Pointer Swipe Listeners
  dom.boardFrame.addEventListener('pointermove', (e) => {
    if (!dragState || dragState.triggered || state.phase !== 'PLAYING' || state.isBusy) return;
    if (e.pointerId !== dragState.pointerId) return;
    const dx = e.clientX - dragState.startX;
    const dy = e.clientY - dragState.startY;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_THRESHOLD_PX) return;

    dragState.triggered = true;
    let targetRow = dragState.row;
    let targetCol = dragState.col;
    if (Math.abs(dx) > Math.abs(dy)) targetCol += dx > 0 ? 1 : -1;
    else targetRow += dy > 0 ? 1 : -1;

    const origin = { row: dragState.row, col: dragState.col };
    dragState = null;

    if (targetRow >= 0 && targetRow < GRID_SIZE && targetCol >= 0 && targetCol < GRID_SIZE) {
      handleSwapAttempt(origin, { row: targetRow, col: targetCol });
    }
  });

  dom.boardFrame.addEventListener('pointerup', (e) => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    const wasTriggered = dragState.triggered;
    const coord = { row: dragState.row, col: dragState.col };
    dragState = null;
    if (!wasTriggered && state.phase === 'PLAYING' && !state.isBusy) {
      handleSelectGem(coord);
    }
  });

  dom.boardFrame.addEventListener('pointercancel', () => {
    dragState = null;
  });

  // Button Bindings
  dom.btnStart.addEventListener('click', startNewGame);
  dom.btnPlayAgain.addEventListener('click', startNewGame);
  dom.btnNewGame.addEventListener('click', startNewGame);
  dom.btnPauseRestart.addEventListener('click', startNewGame);
  dom.btnPause.addEventListener('click', pauseGame);
  dom.btnResume.addEventListener('click', resumeGame);
  dom.btnResumeTop.addEventListener('click', resumeGame);

  dom.btnHint.addEventListener('click', () => {
    if (state.phase !== 'PLAYING' || state.isBusy) return;
    const moves = findValidMoves(state.board);
    if (moves.length > 0) {
      state.hintCoords = [moves[0][0], moves[0][1]];
      feedback.select();
      renderBoard();
    }
  });

  dom.btnSound.addEventListener('click', () => {
    records.soundEnabled = !records.soundEnabled;
    feedback.soundEnabled = records.soundEnabled;
    saveRecords(records);
    renderHud();
  });

  dom.btnHaptics.addEventListener('click', () => {
    records.hapticsEnabled = !records.hapticsEnabled;
    feedback.hapticsEnabled = records.hapticsEnabled;
    if (records.hapticsEnabled) feedback.select();
    saveRecords(records);
    renderHud();
  });

  // Initial Paint
  renderBoard();
  renderHud();
})();
