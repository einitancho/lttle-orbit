import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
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

function playSnakeSound(type) {
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;

    const context = new Audio();
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    const eating = type === 'eat';
    const duration = eating ? 0.14 : 0.26;

    oscillator.type = 'square';

    if (eating) {
      oscillator.frequency.setValueAtTime(620, context.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(
        1050,
        context.currentTime + 0.075
      );

      gain.gain.setValueAtTime(0.0001, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(
        0.11,
        context.currentTime + 0.012
      );
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        context.currentTime + duration
      );
    } else {
      oscillator.frequency.setValueAtTime(220, context.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(
        65,
        context.currentTime + 0.22
      );

      gain.gain.setValueAtTime(0.0001, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(
        0.16,
        context.currentTime + 0.015
      );
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        context.currentTime + duration
      );
    }

    oscillator.connect(gain);
    gain.connect(context.destination);

    context.resume();

    oscillator.start();
    oscillator.stop(context.currentTime + duration);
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

  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    if (!isExpanded) return;

    function handleEscape(event) {
      if (event.key === 'Escape') {
        setIsExpanded(false);
      }
    }

    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isExpanded]);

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
      if (isExpanded && event.key === 'Enter') {
        if (event.target instanceof Element && event.target.closest('button')) return;
        event.preventDefault();
        startGame();
        return;
      }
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

      if (running && !over) {
        changeDirection(direction);
      }
    };

    window.addEventListener('keydown', handleKey);

    return () => window.removeEventListener('keydown', handleKey);
  }, [active, running, over, isExpanded]);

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

      const eating =
        head.x === current.food.x &&
        head.y === current.food.y;

      const body = eating
        ? current.snake
        : current.snake.slice(0, -1);

      const hitWall =
        head.x < 0 ||
        head.x >= COLS ||
        head.y < 0 ||
        head.y >= ROWS;

      const hitBody = body.some(
        (part) => part.x === head.x && part.y === head.y
      );

      if (hitWall || hitBody) {
        playSnakeSound('collision');
        setRunning(false);
        setOver(true);
        return;
      }

      if (eating) {
        playSnakeSound('eat');
      }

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
              localStorage.setItem(
                'little-orbit-snake-best',
                String(updated)
              );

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

  const gameContent = (
    <div
      className={`phone-snake-app ${isExpanded ? 'snake-vertical-expanded' : ''}`}
      onClick={(event) => {
        if (isExpanded && event.target === event.currentTarget) {
          setIsExpanded(false);
        }
      }}
    >
      {!isExpanded && (
        <header className="snake-header">
          <button
            type="button"
            className="snake-back"
            onClick={onHome}
          >
            BACK
          </button>

          <div className="snake-heading">
            <div className="snake-title">Snake</div>
            <div className="snake-subtitle">little pixel game</div>
          </div>

          <div className="snake-header-mark">✦</div>
        </header>
      )}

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
        <div
          className="snake-board"
          style={{
            gridTemplateColumns: `repeat(${COLS}, 1fr)`,
            gridTemplateRows: `repeat(${ROWS}, 1fr)`
          }}
        >
          {Array.from({ length: COLS * ROWS }, (_, index) => {
            const x = index % COLS;
            const y = Math.floor(index / COLS);

            const isSnake = snakePositions.has(`${x},${y}`);
            const isHead =
              game.snake[0].x === x &&
              game.snake[0].y === y;

            const isFood =
              game.food.x === x &&
              game.food.y === y;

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
              <div className="snake-overlay-icon">
                {over ? '✹' : '✦'}
              </div>

              <strong>{over ? 'GAME OVER' : 'SNAKE'}</strong>

              <span>
                {over
                  ? `your score: ${score}`
                  : 'collect the little stars'}
              </span>

              <button type="button" onClick={startGame}>
                {over ? 'TRY AGAIN' : 'START GAME'}
              </button>
            </div>
          </div>
        )}
      </div>

      {isExpanded && (
        <button
          type="button"
          className="snake-collapse-button"
          onClick={() => setIsExpanded(false)}
        >
          BACK TO PHONE
        </button>
      )}
      {!isExpanded && (
        <>
          <div className="snake-hint">
            use arrows or WASD to move
          </div>

          <button
            type="button"
            className="snake-expand-button"
            onClick={() => setIsExpanded(true)}
          >
            OPEN VERTICAL
          </button>
        </>
      )}
    </div>
  );

  return isExpanded ? (
    <>
      <div className="snake-phone-running-placeholder">
  <div className="snake-phone-running-content">
    <img
      className="snake-phone-running-mascot"
      src={`${import.meta.env.BASE_URL}snake-chibi.svg`}
      alt="Cute pixel snake"
    />
    <div className="snake-phone-running-title">GOOD LUCK</div>
    <div className="snake-phone-running-heart">— ♥ —</div>
  </div>
</div>{createPortal(gameContent, document.body)}
    </>
  ) : gameContent;
}
