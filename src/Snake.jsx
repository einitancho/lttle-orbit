import { useEffect, useRef, useState } from 'react';
import './Snake.css';

const COLS = 16;
const ROWS = 20;

function makeFood(snake) {
  let food;
  do {
    food = {
      x: Math.floor(Math.random() * COLS),
      y: Math.floor(Math.random() * ROWS)
    };
  } while (snake.some((part) => part.x === food.x && part.y === food.y));
  return food;
}

function newGame() {
  const snake = [
    { x: 7, y: 10 },
    { x: 6, y: 10 },
    { x: 5, y: 10 }
  ];

  return { snake, food: makeFood(snake) };
}

function playSnakeCollision() {
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;

    const context = new Audio();
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = 'square';
    oscillator.frequency.setValueAtTime(220, context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(65, context.currentTime + 0.22);

    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.16, context.currentTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.25);

    oscillator.connect(gain);
    gain.connect(context.destination);

    oscillator.start();
    oscillator.stop(context.currentTime + 0.26);
    oscillator.onended = () => context.close();
  } catch (error) {
    // Audio is optional; the game continues without it.
  }
}
function playSnakeEat() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    const context = new AudioContextClass();
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = 'square';
    oscillator.frequency.setValueAtTime(620, context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(1050, context.currentTime + 0.075);

    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.11, context.currentTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.13);

    oscillator.connect(gain);
    gain.connect(context.destination);

    oscillator.start();
    oscillator.stop(context.currentTime + 0.14);
    oscillator.onended = () => context.close();
  } catch (error) {
    // Sound is optional.
  }
}
export default function Snake({ onHome, active = false }) {
  const [game, setGame] = useState(newGame);
  const gameRef = useRef(game);
  const directionRef = useRef({ x: 1, y: 0 });
  const queuedDirectionRef = useRef({ x: 1, y: 0 });

  const [running, setRunning] = useState(false);
  const [over, setOver] = useState(false);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() =>
    Number(localStorage.getItem('little-orbit-snake-best') || 0)
  );

  function startGame() {
    const next = newGame();
    gameRef.current = next;
    setGame(next);
    directionRef.current = { x: 1, y: 0 };
    queuedDirectionRef.current = { x: 1, y: 0 };
    setScore(0);
    setOver(false);
    setRunning(true);
  }

  function changeDirection(next) {
    const current = queuedDirectionRef.current;
    if (next.x === -current.x && next.y === -current.y) return;
    queuedDirectionRef.current = next;
  }

  useEffect(() => {
    if (!active) return;

    const handleKey = (event) => {
      const keys = {
        ArrowUp: { x: 0, y: -1 },
        w: { x: 0, y: -1 },
        ArrowDown: { x: 0, y: 1 },
        s: { x: 0, y: 1 },
        ArrowLeft: { x: -1, y: 0 },
        a: { x: -1, y: 0 },
        ArrowRight: { x: 1, y: 0 },
        d: { x: 1, y: 0 }
      };

      const direction = keys[event.key] || keys[event.key.toLowerCase()];
      if (!direction) return;

      event.preventDefault();
      if (running && !over) changeDirection(direction);
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [active, running, over]);

  useEffect(() => {
    if (!active || !running || over) return;

    const speed = Math.max(75, 145 - score * 3);

    const timer = window.setInterval(() => {
      const current = gameRef.current;
      const direction = queuedDirectionRef.current;
      const head = {
        x: current.snake[0].x + direction.x,
        y: current.snake[0].y + direction.y
      };

      const eating = head.x === current.food.x && head.y === current.food.y;
      const body = eating ? current.snake : current.snake.slice(0, -1);

      const hitWall =
        head.x < 0 || head.x >= COLS ||
        head.y < 0 || head.y >= ROWS;

      const hitBody = body.some(
        (part) => part.x === head.x && part.y === head.y
      );

      if (hitWall || hitBody) {
        playSnakeCollision();
        setRunning(false);
        setOver(true);
        return;
      }

      if (eating) playSnakeEat();

      const nextSnake = [head, ...current.snake];
      if (!eating) nextSnake.pop();

      const nextGame = {
        snake: nextSnake,
        food: eating ? makeFood(nextSnake) : current.food
      };

      directionRef.current = direction;
      gameRef.current = nextGame;
      setGame(nextGame);

      if (eating) {
        setScore((previous) => {
          const updated = previous + 1;
          setBest((oldBest) => {
            if (updated > oldBest) {
              localStorage.setItem('little-orbit-snake-best', String(updated));
              return updated;
            }
            return oldBest;
          });
          return updated;
        });
      }
    }, speed);

    return () => window.clearInterval(timer);
  }, [active, running, over, score]);

  const snakePositions = new Set(
    game.snake.map((part) => `${part.x},${part.y}`)
  );

  return (
    <div className="phone-snake-app">
      <header className="snake-header">
        <button type="button" className="snake-back" onClick={onHome}>BACK</button>
        <div>
          <div className="snake-title">OSnake</div>
          <div className="snake-subtitle">little pixel game</div>
        </div>
        <div className="snake-header-mark">✦</div>
      </header>

      <div className="snake-stats">
        <div className="snake-stat">
          <span>SCORE</span>
          <strong>{score.toString().padStart(3, '0')}</strong>
        </div>
        <div className="snake-stat">
          <span>BEST</span>
          <strong>{best.toString().padStart(3, '0')}</strong>
        </div>
      </div>

      <div className="snake-board-wrap">
        <div className="snake-board" style={{
          gridTemplateColumns: `repeat(${COLS}, 1fr)`,
          gridTemplateRows: `repeat(${ROWS}, 1fr)`
        }}>
          {Array.from({ length: COLS * ROWS }, (_, index) => {
            const x = index % COLS;
            const y = Math.floor(index / COLS);
            const isSnake = snakePositions.has(`${x},${y}`);
            const isHead = game.snake[0].x === x && game.snake[0].y === y;
            const isFood = game.food.x === x && game.food.y === y;

            return (
              <div
                key={index}
                className={[
                  'snake-cell',
                  isSnake ? 'is-snake' : '',
                  isHead ? 'is-head' : '',
                  isFood ? 'is-food' : ''
                ].filter(Boolean).join(' ')}
              />
            );
          })}
        </div>

        {!running && (
          <div className="snake-overlay">
            <div className="snake-overlay-card">
              <div className="snake-overlay-icon">{over ? '✕' : '▦'}</div>
              <strong>{over ? 'GAME OVER' : 'SNAKE'}</strong>
              <span>
                {over ? `your score: ${score}` : 'collect the little stars'}
              </span>
              <button type="button" onClick={startGame}>
                {over ? 'TRY AGAIN' : 'START GAME'}
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="snake-hint">
        use arrows or WASD to move
      </div>

      <div className="snake-controls">
        <button type="button" aria-label="Up" onClick={() => changeDirection({ x: 0, y: -1 })}>↑</button>
        <div className="snake-control-row">
          <button type="button" aria-label="Left" onClick={() => changeDirection({ x: -1, y: 0 })}>←</button>
          <button type="button" aria-label="Down" onClick={() => changeDirection({ x: 0, y: 1 })}>↓</button>
          <button type="button" aria-label="Right" onClick={() => changeDirection({ x: 1, y: 0 })}>→</button>
        </div>
      </div>
    </div>
  );
}