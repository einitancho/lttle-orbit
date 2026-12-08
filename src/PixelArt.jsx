import React, { useEffect, useState } from 'react';

const CONSTELLATIONS = [
  {
    top: '7%',
    left: '6%',
    width: 140,
    height: 90,
    stars: [
      { x: 14, y: 20, s: 3, d: '0s' },
      { x: 46, y: 12, s: 2, d: '0.7s' },
      { x: 78, y: 34, s: 3, d: '1.4s' },
      { x: 112, y: 22, s: 2, d: '0.4s' },
      { x: 96, y: 64, s: 3, d: '1.9s' },
    ],
    lines: [
      [14, 20, 46, 12],
      [46, 12, 78, 34],
      [78, 34, 112, 22],
      [78, 34, 96, 64],
    ],
  },
  {
    top: '12%',
    left: '74%',
    width: 150,
    height: 100,
    stars: [
      { x: 20, y: 24, s: 2, d: '0.3s' },
      { x: 58, y: 16, s: 3, d: '1.1s' },
      { x: 92, y: 40, s: 3, d: '1.8s' },
      { x: 126, y: 26, s: 2, d: '0.6s' },
      { x: 64, y: 72, s: 2, d: '2.2s' },
    ],
    lines: [
      [20, 24, 58, 16],
      [58, 16, 92, 40],
      [92, 40, 126, 26],
      [58, 16, 64, 72],
    ],
  },
  {
    top: '62%',
    left: '8%',
    width: 150,
    height: 100,
    stars: [
      { x: 18, y: 66, s: 3, d: '0.9s' },
      { x: 52, y: 44, s: 2, d: '1.6s' },
      { x: 84, y: 22, s: 3, d: '0.2s' },
      { x: 118, y: 48, s: 2, d: '1.3s' },
      { x: 92, y: 78, s: 3, d: '2.0s' },
    ],
    lines: [
      [18, 66, 52, 44],
      [52, 44, 84, 22],
      [84, 22, 118, 48],
      [52, 44, 92, 78],
    ],
  },
  {
    top: '68%',
    left: '76%',
    width: 140,
    height: 95,
    stars: [
      { x: 22, y: 30, s: 3, d: '0.5s' },
      { x: 56, y: 18, s: 2, d: '1.5s' },
      { x: 88, y: 46, s: 3, d: '0.8s' },
      { x: 118, y: 32, s: 2, d: '2.1s' },
      { x: 54, y: 70, s: 2, d: '1.2s' },
    ],
    lines: [
      [22, 30, 56, 18],
      [56, 18, 88, 46],
      [88, 46, 118, 32],
      [22, 30, 54, 70],
    ],
  },
];

const SINGLE_DOTS = [
  { top: '6%', left: '34%', s: 2, d: '0.2s' },
  { top: '14%', left: '52%', s: 3, d: '1.1s' },
  { top: '24%', left: '22%', s: 2, d: '1.7s' },
  { top: '29%', left: '66%', s: 2, d: '0.6s' },
  { top: '38%', left: '4%', s: 3, d: '1.4s' },
  { top: '44%', left: '94%', s: 3, d: '0.9s' },
  { top: '52%', left: '28%', s: 2, d: '2.3s' },
  { top: '56%', left: '70%', s: 2, d: '0.4s' },
  { top: '82%', left: '36%', s: 3, d: '1.8s' },
  { top: '88%', left: '62%', s: 2, d: '0.7s' },
  { top: '91%', left: '18%', s: 2, d: '1.5s' },
  { top: '86%', left: '89%', s: 3, d: '2.0s' },
];

export function CosmicPixelBackground() {
  return (
    <div className="cosmic-pixel-sky" aria-hidden="true">
      {SINGLE_DOTS.map((dot, index) => (
        <span
          key={`dot-${index}`}
          className="sky-pixel-dot"
          style={{
            top: dot.top,
            left: dot.left,
            width: `${dot.s}px`,
            height: `${dot.s}px`,
            animationDelay: dot.d,
          }}
        />
      ))}

      {CONSTELLATIONS.map((group, idx) => (
        <svg
          key={`constellation-${idx}`}
          className="sky-constellation"
          style={{ top: group.top, left: group.left }}
          width={group.width}
          height={group.height}
          viewBox={`0 0 ${group.width} ${group.height}`}
          shapeRendering="crispEdges"
        >
          {group.lines.map(([x1, y1, x2, y2], lineIdx) => (
            <line
              key={lineIdx}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="rgba(197, 142, 174, 0.24)"
              strokeWidth="1"
              strokeDasharray="2 2"
            />
          ))}
          {group.stars.map((star, starIdx) => (
            <rect
              key={starIdx}
              x={star.x - Math.floor(star.s / 2)}
              y={star.y - Math.floor(star.s / 2)}
              width={star.s}
              height={star.s}
              fill="#f3d8ec"
              className="sky-constellation-star"
              style={{ animationDelay: star.d }}
            />
          ))}
        </svg>
      ))}
    </div>
  );
}

export function CloudyPixelCharacter({ mood = 'happy', action = '' }) {
  const [blink, setBlink] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setBlink(true);
      const timeout = setTimeout(() => setBlink(false), 160);
      return () => clearTimeout(timeout);
    }, 3100);
    return () => clearInterval(interval);
  }, []);

  const eyesClosed = mood === 'sleeping' || blink;

  return (
    <div className={`cloudy-sprite mood-${mood} ${action ? `action-${action}` : ''}`}>
      <svg
        viewBox="0 0 38 25"
        width="236"
        height="156"
        shapeRendering="crispEdges"
        className="cloudy-sprite-svg"
        aria-label="Cloudy"
      >
        {/* Контур пушистого облачка */}
        <path
          fill="#4a314f"
          d="M13 5 h4 v-2 h8 v2 h3 v2 h3 v3 h2 v6 h-2 v2 h-2 v1 H9 v-1 H7 v-2 H5 v-6 h2 v-3 h3 v-2 h3 Z"
        />

        {/* Основное тело облачка */}
        <path
          fill="#efe1ed"
          d="M14 6 h3 v-2 h7 v2 h3 v2 h3 v3 h2 v6 h-2 v2 H9 v-2 H7 v-6 h2 v-3 h3 v-2 h2 Z"
        />

        {/* Верхний мягкий блик */}
        <path
          fill="#fff9fe"
          d="M15 5 h8 v1 h-7 v1 h-4 v2 H9 V7 h3 V6 h3 Z"
        />

        {/* Нижняя объёмная тень */}
        <path
          fill="#c9abc8"
          d="M9 17 h20 v2 H9 Z M7 15 h2 v2 H7 Z M29 15 h2 v2 h-2 Z"
        />

        {/* Румянец */}
        <rect x="10" y="13" width="2" height="1" fill="#df8eb3" />
        <rect x="26" y="13" width="2" height="1" fill="#df8eb3" />

        {/* Глаза */}
        {eyesClosed ? (
          <>
            <rect x="14" y="11" width="3" height="1" fill="#3a2340" />
            <rect x="21" y="11" width="3" height="1" fill="#3a2340" />
          </>
        ) : mood === 'alarm' || mood === 'lost' ? (
          <>
            <rect x="13" y="9" width="4" height="4" fill="#ffffff" />
            <rect x="14" y="10" width="2" height="2" fill="#341e3a" />
            <rect x="21" y="9" width="4" height="4" fill="#ffffff" />
            <rect x="22" y="10" width="2" height="2" fill="#341e3a" />
          </>
        ) : mood === 'won' ? (
          <>
            <path fill="#341e3a" d="M13 11 h1 v-1 h1 v1 h1 v1 h-1 v-1 h-1 v1 h-1 Z" />
            <path fill="#341e3a" d="M21 11 h1 v-1 h1 v1 h1 v1 h-1 v-1 h-1 v1 h-1 Z" />
          </>
        ) : (
          <>
            <rect x="14" y="10" width="3" height="3" fill="#341e3a" />
            <rect x="14" y="10" width="1" height="1" fill="#ffffff" />
            <rect x="21" y="10" width="3" height="3" fill="#341e3a" />
            <rect x="21" y="10" width="1" height="1" fill="#ffffff" />
          </>
        )}

        {/* Ротик */}
        {mood === 'happy' && (
          <path fill="#341e3a" d="M18 13 h1 v1 h1 v-1 h1 v1 h-1 v1 h-1 v-1 h-1 Z" />
        )}
        {mood === 'sleeping' && (
          <rect x="18" y="13" width="2" height="1" fill="#5e4363" />
        )}
        {mood === 'lonely' && (
          <path fill="#5e4363" d="M17 14 h4 v1 h-4 Z" />
        )}
        {mood === 'alarm' && (
          <rect x="18" y="13" width="3" height="2" fill="#341e3a" />
        )}
        {mood === 'won' && (
          <path fill="#341e3a" d="M17 13 h5 v1 h-1 v1 h-3 v-1 h-1 Z" />
        )}
        {mood === 'lost' && (
          <rect x="18" y="13" width="2" height="2" fill="#df82a8" />
        )}

        {/* Пиксельные Zzz во время сна */}
        {mood === 'sleeping' && (
          <g className="pixel-zzz" fill="#ecc0e0">
            <path d="M32 4 h4 v1 h-2 v1 h-1 v1 h3 v1 h-4 v-1 h2 v-1 h1 v-1 h-3 Z" />
            <path d="M34 1 h3 v1 h-1 v1 h2 v1 h-3 v-1 h1 v-1 h-2 Z" />
          </g>
        )}
      </svg>
    </div>
  );
}

export function PixelIcon({ name, size = 16, className = '' }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      shapeRendering="crispEdges"
      className={`pixel-ui-icon ${className}`}
      aria-hidden="true"
    >
      {/* Детальное пиксельное сердечко (уход / владельцы / реакция ♡) */}
      {(name === 'heart' || name === '♡' || name === 'pet') && (
        <>
          <rect x="3" y="3" width="3" height="1" fill="#734565" />
          <rect x="10" y="3" width="3" height="1" fill="#734565" />
          <rect x="2" y="4" width="5" height="2" fill="#e69cc4" />
          <rect x="9" y="4" width="5" height="2" fill="#e69cc4" />
          <rect x="3" y="4" width="2" height="1" fill="#fff0fa" />
          <rect x="1" y="6" width="14" height="3" fill="#d480b0" />
          <rect x="2" y="9" width="12" height="2" fill="#bf699b" />
          <rect x="4" y="11" width="8" height="2" fill="#a85485" />
          <rect x="6" y="13" width="4" height="1" fill="#8f426f" />
          <rect x="7" y="14" width="2" height="1" fill="#734565" />
        </>
      )}

      {/* Детальная пиксельная звёздочка-искра (декор / реакция ✧) */}
      {(name === 'sparkle' || name === '✧' || name === '✦') && (
        <>
          <rect x="7" y="1" width="2" height="3" fill="#f7dcf0" />
          <rect x="6" y="4" width="4" height="2" fill="#e5b3d8" />
          <rect x="1" y="7" width="14" height="2" fill="#f7dcf0" />
          <rect x="4" y="6" width="8" height="4" fill="#d493c4" />
          <rect x="7" y="7" width="2" height="2" fill="#ffffff" />
          <rect x="6" y="10" width="4" height="2" fill="#e5b3d8" />
          <rect x="7" y="12" width="2" height="3" fill="#f7dcf0" />
          <rect x="3" y="3" width="1" height="1" fill="#f7dcf0" />
          <rect x="12" y="12" width="1" height="1" fill="#f7dcf0" />
        </>
      )}

      {/* Пиксельный пирожок / угощение (feed) */}
      {name === 'feed' && (
        <>
          <rect x="7" y="2" width="2" height="2" fill="#e879a8" />
          <rect x="8" y="2" width="1" height="1" fill="#ffd9ec" />
          <rect x="4" y="4" width="8" height="2" fill="#fff2fa" />
          <rect x="3" y="6" width="10" height="2" fill="#f0badb" />
          <rect x="2" y="8" width="12" height="2" fill="#9c6a8d" />
          <rect x="3" y="10" width="10" height="3" fill="#7c5070" />
          <rect x="4" y="13" width="8" height="1" fill="#5e3a54" />
        </>
      )}

      {/* Пиксельная капля воды (water / реакция ○) */}
      {(name === 'water' || name === '○') && (
        <>
          <rect x="7" y="2" width="2" height="2" fill="#e2f4ff" />
          <rect x="6" y="4" width="4" height="2" fill="#bfe6ff" />
          <rect x="5" y="6" width="6" height="2" fill="#99d4fa" />
          <rect x="4" y="8" width="8" height="3" fill="#78bee8" />
          <rect x="5" y="11" width="6" height="2" fill="#5ea3cf" />
          <rect x="6" y="7" width="1" height="3" fill="#ffffff" />
        </>
      )}

      {/* Пиксельный полумесяц (sleep) */}
      {name === 'sleep' && (
        <>
          <rect x="7" y="2" width="4" height="2" fill="#f3d6f7" />
          <rect x="5" y="4" width="4" height="2" fill="#e1b8eb" />
          <rect x="4" y="6" width="3" height="4" fill="#cfa0db" />
          <rect x="5" y="10" width="4" height="2" fill="#e1b8eb" />
          <rect x="7" y="12" width="4" height="2" fill="#f3d6f7" />
          <rect x="11" y="4" width="1" height="1" fill="#fff5ff" />
          <rect x="12" y="8" width="1" height="1" fill="#fff5ff" />
        </>
      )}

      {/* Детальные пузырьки нежности (реакция °｡) */}
      {(name === 'bubbles' || name === '°｡') && (
        <>
          <rect x="4" y="3" width="4" height="1" fill="#f4d4ec" />
          <rect x="3" y="4" width="1" height="3" fill="#f4d4ec" />
          <rect x="8" y="4" width="1" height="3" fill="#f4d4ec" />
          <rect x="4" y="7" width="4" height="1" fill="#d9a3cc" />
          <rect x="5" y="4" width="1" height="1" fill="#ffffff" />

          <rect x="9" y="8" width="4" height="1" fill="#f4d4ec" />
          <rect x="8" y="9" width="1" height="3" fill="#f4d4ec" />
          <rect x="13" y="9" width="1" height="3" fill="#f4d4ec" />
          <rect x="9" y="12" width="4" height="1" fill="#d9a3cc" />
          <rect x="10" y="9" width="1" height="1" fill="#ffffff" />
        </>
      )}

      {/* Иконки приложений телефона */}
      {name === 'app-chat' && (
        <>
          <rect x="3" y="3" width="10" height="8" fill="#f5dcf0" />
          <rect x="5" y="5" width="6" height="1" fill="#5e3d61" />
          <rect x="5" y="7" width="4" height="1" fill="#5e3d61" />
          <rect x="5" y="11" width="3" height="2" fill="#d9b0d1" />
          <rect x="5" y="13" width="1" height="1" fill="#b889af" />
        </>
      )}

      {name === 'app-bomb' && (
        <>
          <rect x="9" y="2" width="2" height="1" fill="#ffd9ec" />
          <rect x="8" y="3" width="1" height="2" fill="#d49ec7" />
          <rect x="5" y="5" width="6" height="2" fill="#e5b8dc" />
          <rect x="4" y="7" width="8" height="4" fill="#c78eb9" />
          <rect x="5" y="11" width="6" height="2" fill="#9c648f" />
          <rect x="6" y="7" width="2" height="2" fill="#ffffff" />
        </>
      )}

      {name === 'app-cloud' && (
        <>
          <rect x="6" y="4" width="4" height="2" fill="#fff5fd" />
          <rect x="4" y="6" width="8" height="2" fill="#f0d9ec" />
          <rect x="3" y="8" width="10" height="3" fill="#d9b4d4" />
          <rect x="4" y="11" width="8" height="1" fill="#b88db3" />
        </>
      )}

      {name === 'app-spade' && (
        <>
          <rect x="7" y="2" width="2" height="2" fill="#f7dcf0" />
          <rect x="5" y="4" width="6" height="2" fill="#e8b8de" />
          <rect x="3" y="6" width="10" height="3" fill="#d493c4" />
          <rect x="4" y="9" width="3" height="1" fill="#b874a8" />
          <rect x="9" y="9" width="3" height="1" fill="#b874a8" />
          <rect x="7" y="9" width="2" height="3" fill="#e8b8de" />
          <rect x="5" y="12" width="6" height="1" fill="#f7dcf0" />
        </>
      )}

      {name === 'send' && (
        <>
          <rect x="3" y="7" width="8" height="2" fill="#fff0fa" />
          <rect x="8" y="5" width="2" height="2" fill="#fff0fa" />
          <rect x="8" y="9" width="2" height="2" fill="#fff0fa" />
          <rect x="11" y="7" width="2" height="2" fill="#fff0fa" />
        </>
      )}
    </svg>
  );
}
