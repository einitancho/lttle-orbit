import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import './Minesweeper.css';

const LEVELS = {
  beginner: { label: 'beginner', rows: 9, cols: 9, mines: 10 },
  intermediate: { label: 'intermediate', rows: 16, cols: 16, mines: 40 },
  expert: { label: 'expert', rows: 10, cols: 30, mines: 99 },
};

function emptyBoard(config) {
  return Array.from({ length: config.rows * config.cols }, (_, index) => ({
    id: index,
    mine: false,
    adjacent: 0,
    revealed: false,
    flagged: false,
  }));
}

function neighbors(index, rows, cols) {
  const row = Math.floor(index / cols);
  const col = index % cols;
  const result = [];

  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      if (dx === 0 && dy === 0) continue;
      const y = row + dy;
      const x = col + dx;

      if (y >= 0 && y < rows && x >= 0 && x < cols) {
        result.push(y * cols + x);
      }
    }
  }

  return result;
}

function makeBoard(config, safeIndex, previousBoard) {
  const safe = new Set([safeIndex, ...neighbors(safeIndex, config.rows, config.cols)]);
  const mines = new Set();

  while (mines.size < config.mines) {
    const candidate = Math.floor(Math.random() * config.rows * config.cols);
    if (!safe.has(candidate)) mines.add(candidate);
  }

  return emptyBoard(config).map((cell) => {
    const mine = mines.has(cell.id);
    const adjacent = mine
      ? 0
      : neighbors(cell.id, config.rows, config.cols)
          .filter((neighbor) => mines.has(neighbor)).length;

    return {
      ...cell,
      mine,
      adjacent,
      flagged: Boolean(previousBoard[cell.id]?.flagged),
    };
  });
}

function revealArea(board, startIndex, config) {
  const next = board.map((cell) => ({ ...cell }));
  const first = next[startIndex];

  if (!first || first.flagged || first.revealed) {
    return { board: next, hitMine: false };
  }

  if (first.mine) {
    first.revealed = true;
    return { board: next, hitMine: true };
  }

  const queue = [startIndex];
  const visited = new Set();

  while (queue.length) {
    const index = queue.shift();
    if (visited.has(index)) continue;
    visited.add(index);

    const cell = next[index];
    if (!cell || cell.flagged || cell.revealed || cell.mine) continue;

    cell.revealed = true;

    if (cell.adjacent === 0) {
      neighbors(index, config.rows, config.cols).forEach((neighbor) => {
        if (!visited.has(neighbor) && !next[neighbor].flagged) {
          queue.push(neighbor);
        }
      });
    }
  }

  return { board: next, hitMine: false };
}

function clock(seconds) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}
function playCellTapSound() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    const audio = new AudioContextClass();
    const now = audio.currentTime;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(620, now);
    oscillator.frequency.exponentialRampToValueAtTime(480, now + 0.075);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    oscillator.connect(gain);
    gain.connect(audio.destination);

    oscillator.start(now);
    oscillator.stop(now + 0.1);

    window.setTimeout(() => audio.close(), 250);
  } catch (error) {
    console.warn('Cell sound unavailable:', error);
  }
}

function playMineExplosionSound() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    const audio = new AudioContextClass();
    const now = audio.currentTime;

    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const filter = audio.createBiquadFilter();

    oscillator.type = 'sawtooth';
    oscillator.frequency.setValueAtTime(115, now);
    oscillator.frequency.exponentialRampToValueAtTime(35, now + 0.4);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(500, now);
    filter.frequency.exponentialRampToValueAtTime(100, now + 0.4);

    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);

    oscillator.start(now);
    oscillator.stop(now + 0.46);

    window.setTimeout(() => audio.close(), 700);
  } catch (error) {
    console.warn('Explosion sound unavailable:', error);
  }
}

function playVictorySound() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    const audio = new AudioContextClass();
    const now = audio.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];

    notes.forEach((frequency, index) => {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      const start = now + index * 0.16;

      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.2, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);

      oscillator.connect(gain);
      gain.connect(audio.destination);

      oscillator.start(start);
      oscillator.stop(start + 0.43);
    });

    window.setTimeout(() => audio.close(), 1200);
  } catch (error) {
    console.warn('Victory sound unavailable:', error);
  }
}
export default function Minesweeper({ onHome, onGameEvent }) {
  const [savedGame] = useState(() => {
    try {
      const active = JSON.parse(window.localStorage.getItem('little-orbit-minesweeper-active-v1') || 'null');
      let value = null;

      if (active && Object.prototype.hasOwnProperty.call(LEVELS, active.level)) {
        const key = `little-orbit-minesweeper-${active.level}-${active.boardTurned ? 'turned' : 'normal'}-v1`;
        value = JSON.parse(window.localStorage.getItem(key) || 'null');
      }

      if (!value) {
        value = JSON.parse(window.localStorage.getItem('little-orbit-minesweeper-save-v1') || 'null');
      }

      if (!value || !Object.prototype.hasOwnProperty.call(LEVELS, value.level)) return null;
      if (!Array.isArray(value.board)) return null;
      if (!['ready', 'playing', 'won', 'lost'].includes(value.status)) return null;
      if (!Number.isFinite(value.seconds) || value.seconds < 0) return null;

      const turned = Boolean(value.boardTurned);
      const savedConfig = value.level === 'expert' && turned
        ? { ...LEVELS.expert, rows: 21, cols: 21 }
        : LEVELS[value.level];

      if (value.board.length !== savedConfig.rows * savedConfig.cols) return null;
      return value;
    } catch {
      return null;
    }
  });

  const [level, setLevel] = useState(() => savedGame?.level || 'beginner');
  const [boardTurned, setBoardTurned] = useState(() => Boolean(savedGame?.boardTurned));
  const config = level === 'expert' && boardTurned ? { ...LEVELS.expert, rows: 21, cols: 21 } : LEVELS[level];

  const [board, setBoard] = useState(() => savedGame?.board || emptyBoard(config));
  const [started, setStarted] = useState(() => Boolean(savedGame?.started));
  const [status, setStatus] = useState(() => savedGame?.status || 'ready');
  const [seconds, setSeconds] = useState(() => savedGame?.seconds || 0);

  const flags = useMemo(
    () => board.filter((cell) => cell.flagged).length,
    [board]
  );

  useEffect(() => {
    if (status !== 'playing') return undefined;

    const timer = window.setInterval(() => {
      setSeconds((value) => value + 1);
    }, 1000);

    return () => window.clearInterval(timer);
  }, [status]);
  useEffect(() => {
    try {
      const key = `little-orbit-minesweeper-${level}-${boardTurned ? 'turned' : 'normal'}-v1`;

      window.localStorage.setItem(key, JSON.stringify({
        level,
        boardTurned,
        board,
        started,
        status,
        seconds,
      }));

      window.localStorage.setItem('little-orbit-minesweeper-active-v1', JSON.stringify({
        level,
        boardTurned,
      }));
    } catch (error) {
      console.warn('Could not save Minesweeper progress:', error);
    }
  }, [level, boardTurned, board, started, status, seconds]);


  useEffect(() => {
    if (status === 'ready' || status === 'won' || status === 'lost') {
      onGameEvent?.(status);
    }
  }, [status]);
  const reset = (nextLevel = level, keepBoardTurned = false) => {
    const nextExpanded = keepBoardTurned ? boardTurned : false;
    const nextConfig = nextLevel === 'expert' && nextExpanded
      ? { ...LEVELS.expert, rows: 21, cols: 21 }
      : LEVELS[nextLevel];
    setLevel(nextLevel);
    if (!keepBoardTurned) setBoardTurned(false);
    setBoard(emptyBoard(nextConfig));
    setStarted(false);
    setStatus('ready');
    setSeconds(0);
  };

  const changeBoardTurned = (nextTurned) => {
    const nextConfig = level === 'expert' && nextTurned
      ? { ...LEVELS.expert, rows: 21, cols: 21 }
      : LEVELS[level];

    const key = `little-orbit-minesweeper-${level}-${nextTurned ? 'turned' : 'normal'}-v1`;
    let saved = null;

    try {
      saved = JSON.parse(window.localStorage.getItem(key) || 'null');

      if (
        !saved ||
        !Array.isArray(saved.board) ||
        saved.board.length !== nextConfig.rows * nextConfig.cols ||
        !['ready', 'playing', 'won', 'lost'].includes(saved.status)
      ) {
        saved = null;
      }
    } catch {
      saved = null;
    }

    setBoardTurned(nextTurned);
    setBoard(saved?.board || emptyBoard(nextConfig));
    setStarted(Boolean(saved?.started));
    setStatus(saved?.status || 'ready');
    setSeconds(saved?.seconds || 0);
  };

  const openCell = (index) => {
    if (status === 'won' || status === 'lost') return;
    if (board[index]?.flagged || board[index]?.revealed) return;

    let workingBoard = board;

    if (!started) {
      workingBoard = makeBoard(config, index, board);
      setStarted(true);
      setStatus('playing');
    }

    const result = revealArea(workingBoard, index, config);
    setBoard(result.board);

    if (result.hitMine) {
      playMineExplosionSound();
      setStatus('lost');
      setBoard(result.board.map((cell) => ({
        ...cell,
        revealed: cell.revealed || cell.mine,
      })));
      return;
    }

    const opened = result.board.filter((cell) => cell.revealed).length;
    if (opened === config.rows * config.cols - config.mines) {
      playVictorySound();
      setStatus('won');
    } else {
      playCellTapSound();
    }
  };

  const toggleFlag = (event, index) => {
    event.preventDefault();

    if (status === 'won' || status === 'lost') return;

    setBoard((previous) => previous.map((cell) => {
      if (cell.id !== index || cell.revealed) return cell;
      return { ...cell, flagged: !cell.flagged };
    }));
  };

  const statusText = {
    ready: 'Choose a tile',
    playing: 'taptap',
    won: 'You cleared the field!',
    lost: 'boom',
  }[status];

  const gameView = (
    <section
      className={`obom-game ${boardTurned ? 'is-expanded' : ''} ${level === 'expert' ? 'is-expert' : ''}`}
      onClick={(event) => event.stopPropagation()}
    >
      <header className="obom-header">
        <button type="button" className="obom-back" onClick={() => { setBoardTurned(false); onHome(); }} aria-label="Back to phone home">
          <span aria-hidden="true">←</span>
        </button>
        <button type="button" className="obom-restart" onClick={() => reset(level, true)}>
          ↻
        </button>
      </header>

      <div className="obom-level-row">
        <label htmlFor="obom-level">Difficulty</label>
        <select
          id="obom-level"
          value={level}
          onChange={(event) => reset(event.target.value)}
        >
          {Object.entries(LEVELS).map(([key, item]) => (
            <option key={key} value={key}>{item.label}</option>
          ))}
        </select>
      </div>

      <div className="obom-stats">
        <div className="obom-stat">
          <span className="obom-stat-icon">⚑</span>
          <strong>{String(config.mines - flags).padStart(2, '0')}</strong>
          <small>MINES</small>
        </div>
        <div className="obom-status">{statusText}</div>
        <div className="obom-stat">
          <span className="obom-stat-icon">◷</span>
          <strong>{clock(seconds)}</strong>
          <small>TIME</small>
        </div>
      </div>


      {(level === 'beginner' || boardTurned) ? (
      <div className={`obom-board-scroll ${boardTurned ? 'is-turned' : ''}`}>        <div
          className={`obom-board obom-board-${config.cols}`}
          style={{ '--obom-columns': config.cols }}
          onContextMenu={(event) => event.preventDefault()}
          role="group"
          aria-label="Minesweeper board"
        >
          {board.map((cell) => (
            <button
              key={cell.id}
              type="button"
              className={[
                'obom-cell',
                cell.revealed ? 'is-revealed' : '',
                cell.mine && cell.revealed ? 'is-mine' : '',
                cell.flagged ? 'is-flagged' : '',
                cell.revealed && cell.adjacent ? `number-${cell.adjacent}` : '',
              ].filter(Boolean).join(' ')}
              onClick={() => openCell(cell.id)}
              onContextMenu={(event) => toggleFlag(event, cell.id)}
              disabled={status === 'won' || status === 'lost'}
              aria-label={
                cell.flagged ? 'Flagged tile' :
                cell.revealed ? (cell.mine ? 'Mine' : `Open tile, ${cell.adjacent} nearby mines`) :
                'Hidden tile'
              }
            >
              {cell.flagged && !cell.revealed
                ? <span>⚑</span>
                : cell.revealed && cell.mine
                  ? <span>✹</span>
                  : cell.revealed && cell.adjacent > 0
                    ? cell.adjacent
                    : ''}
            </button>
          ))}
        </div>
      </div>
      ) : (
        <div
          className="obom-open-fullscreen"
          role="button"
          tabIndex={0}
          aria-label="Open fullscreen game"
          onClick={() => changeBoardTurned(true)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              changeBoardTurned(true);
            }
          }}
        >
  <div className="obom-pet-mines">
    <span className="obom-stat-icon">⚑</span>
    <strong>{String(config.mines - flags).padStart(2, '0')}</strong>
    <small>MINES</small>
  </div>
  <div className="obom-chibi-scene">
    <span className="obom-chibi-star star-one">✦</span>
    <span className="obom-chibi-star star-two">✧</span>
    <span className="obom-chibi-star star-three">·</span>

    {level === 'intermediate' ? (
      <svg className="obom-pixel-chibi obom-puppy" viewBox="0 0 96 96" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="28" y="12" width="40" height="8" fill="#e9bd91"/>
        <rect x="20" y="20" width="56" height="8" fill="#e9bd91"/>
        <rect x="12" y="28" width="72" height="32" fill="#e9bd91"/>
        <rect x="8" y="36" width="12" height="20" fill="#bd896d"/>
        <rect x="76" y="36" width="12" height="20" fill="#bd896d"/>
        <rect x="16" y="56" width="64" height="12" fill="#e9bd91"/>
        <rect x="24" y="68" width="48" height="8" fill="#e9bd91"/>
        <rect x="28" y="28" width="40" height="28" fill="#f7d8b5"/>
        <rect x="28" y="36" width="8" height="12" fill="#59445f"/>
        <rect x="60" y="36" width="8" height="12" fill="#59445f"/>
        <rect x="40" y="48" width="16" height="8" fill="#59445f"/>
        <rect x="44" y="48" width="8" height="4" fill="#352b42"/>
        <rect x="32" y="52" width="8" height="4" fill="#d78f9e"/>
        <rect x="56" y="52" width="8" height="4" fill="#d78f9e"/>
        <rect x="24" y="76" width="16" height="8" fill="#bd896d"/>
        <rect x="56" y="76" width="16" height="8" fill="#bd896d"/>
        <rect x="32" y="84" width="8" height="4" fill="#f7d8b5"/>
        <rect x="56" y="84" width="8" height="4" fill="#f7d8b5"/>
      </svg>
    ) : (
      <svg className="obom-pixel-chibi obom-kitten" viewBox="0 0 96 96" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="16" y="12" width="16" height="24" fill="#c6a9d8"/>
        <rect x="64" y="12" width="16" height="24" fill="#c6a9d8"/>
        <rect x="24" y="24" width="48" height="8" fill="#e8d8ef"/>
        <rect x="16" y="32" width="64" height="32" fill="#e8d8ef"/>
        <rect x="24" y="64" width="48" height="8" fill="#e8d8ef"/>
        <rect x="28" y="28" width="8" height="8" fill="#d9b8e4"/>
        <rect x="60" y="28" width="8" height="8" fill="#d9b8e4"/>
        <rect x="24" y="36" width="48" height="24" fill="#f4e9f6"/>
        <rect x="28" y="40" width="8" height="12" fill="#59445f"/>
        <rect x="60" y="40" width="8" height="12" fill="#59445f"/>
        <rect x="40" y="52" width="16" height="4" fill="#bd7f9f"/>
        <rect x="44" y="56" width="8" height="4" fill="#bd7f9f"/>
        <rect x="12" y="48" width="12" height="4" fill="#b994c9"/>
        <rect x="8" y="56" width="16" height="4" fill="#b994c9"/>
        <rect x="72" y="48" width="12" height="4" fill="#b994c9"/>
        <rect x="72" y="56" width="16" height="4" fill="#b994c9"/>
        <rect x="28" y="72" width="16" height="8" fill="#c6a9d8"/>
        <rect x="52" y="72" width="16" height="8" fill="#c6a9d8"/>
        <rect x="24" y="80" width="20" height="8" fill="#e8d8ef"/>
        <rect x="52" y="80" width="20" height="8" fill="#e8d8ef"/>
      </svg>
    )}

    <span className="obom-chibi-caption">
      {level === 'intermediate' ? 'little puppy is waiting' : 'little kitten is waiting'}
    </span>
  </div>
  <span className="obom-open-hint">tap your little friend to play</span>
</div>
      )}

      <div className={`obom-message obom-message-${status}`}>
        {status === 'won' ? '✧ A perfect little victory.' :
          status === 'lost' ? 'The field got you this time.' :
            ''}
      </div>

      <button type="button" className="obom-new-game" onClick={() => reset()}>
        New game
      </button>
    </section>
  );

  return boardTurned
    ? createPortal(
        <div
          className="obom-expanded-backdrop"
          onClick={(event) => { if (event.target === event.currentTarget) changeBoardTurned(false); }}
        >
          {gameView}
        </div>,
        document.body
      )
    : gameView;
}


