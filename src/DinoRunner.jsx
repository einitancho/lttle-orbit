import { useEffect, useRef, useState } from 'react';
import './DinoRunner.css';

export default function DinoRunner({ onHome }) {
  const canvasRef = useRef(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => Number(localStorage.getItem('little-orbit-cloud-best') || 0));
  const [over, setOver] = useState(false);
  const [playing, setPlaying] = useState(false);
  const gameRef = useRef(null);
  const audioContextRef = useRef(null);

  async function playSound(type) {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;

      let audioContext = audioContextRef.current;
      if (!audioContext) {
        audioContext = new AudioContextClass();
        audioContextRef.current = audioContext;
      }

      if (audioContext.state === 'suspended') {
        await audioContext.resume();
      }

      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const now = audioContext.currentTime;

      oscillator.connect(gain);
      gain.connect(audioContext.destination);

      if (type === 'jump') {
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(520, now);
        oscillator.frequency.exponentialRampToValueAtTime(880, now + 0.11);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.10, now + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
        oscillator.start(now);
        oscillator.stop(now + 0.19);
      } else {
        oscillator.type = 'triangle';
        oscillator.frequency.setValueAtTime(190, now);
        oscillator.frequency.exponentialRampToValueAtTime(55, now + 0.18);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.40, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
        oscillator.start(now);
        oscillator.stop(now + 0.23);
      }
    } catch (error) {
      console.warn('Cloudy Run sound error:', error);
    }
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const W = 360;
    const H = 250;
    const ground = 205;

    canvas.width = W;
    canvas.height = H;

    const stars = Array.from({ length: 65 }, () => ({
      x: Math.random() * W,
      y: Math.random() * 170,
      r: Math.random() * 1.5 + .3,
      a: Math.random() * .6 + .2
    }));

    const state = {
      cloudY: ground - 35,
      velocity: 0,
      jumping: false,
      obstacles: [],
      distance: 0,
      score: 0,
      speed: 3.5,
      frame: 0,
      dead: false,
      started: false
    };
    gameRef.current = state;

    let animation;
    let last = 0;

    function roundedRect(x, y, w, h, r) {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
    }

    function drawCloud(x, y) {
      ctx.save();
      ctx.shadowColor = '#C58EAE';
      ctx.shadowBlur = 17;
      ctx.fillStyle = '#F2DFEA';
      ctx.beginPath();
      ctx.arc(x + 14, y + 19, 12, 0, Math.PI * 2);
      ctx.arc(x + 27, y + 12, 15, 0, Math.PI * 2);
      ctx.arc(x + 42, y + 20, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#573D57';
      ctx.beginPath();
      ctx.arc(x + 24, y + 17, 1.5, 0, Math.PI * 2);
      ctx.arc(x + 38, y + 17, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#C58EAE';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(x + 31, y + 21, 4, .2, Math.PI - .2);
      ctx.stroke();
      ctx.restore();
    }

    function drawCrystal(x, y, size) {
      ctx.save();
      ctx.translate(x, y);
      ctx.shadowColor = '#e58bff';
      ctx.shadowBlur = 16;
      const gradient = ctx.createLinearGradient(-size / 2, -size, size / 2, 0);
      gradient.addColorStop(0, '#E0B5CC');
      gradient.addColorStop(.5, '#C58EAE');
      gradient.addColorStop(1, '#B77E9F');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.lineTo(size * .48, -size * .35);
      ctx.lineTo(size * .34, 0);
      ctx.lineTo(-size * .34, 0);
      ctx.lineTo(-size * .48, -size * .35);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ffe1ff';
      ctx.globalAlpha = .8;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.lineTo(0, 0);
      ctx.moveTo(0, -size);
      ctx.lineTo(-size * .48, -size * .35);
      ctx.stroke();
      ctx.restore();
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);

      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#573D57');
      bg.addColorStop(1, '#66506A');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      stars.forEach((star, i) => {
        const twinkle = .55 + Math.sin(state.frame * .035 + i) * .35;
        ctx.globalAlpha = star.a * twinkle;
        ctx.fillStyle = '#fff2ff';
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      ctx.fillStyle = 'rgba(197, 142, 174, .12)';
      ctx.beginPath();
      ctx.ellipse(275, 175, 115, 38, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(197, 142, 174, .45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, ground);
      ctx.lineTo(W, ground);
      ctx.stroke();

      ctx.fillStyle = 'rgba(183, 126, 159, .16)';
      ctx.fillRect(0, ground + 1, W, H - ground);

      if (!state.dead && state.started) {
        state.frame++;
        state.distance += state.speed;
        state.score = Math.floor(state.distance / 8);
        state.speed = Math.min(7, 3.5 + state.score / 500);

        if (state.frame % Math.max(48, Math.floor(95 - state.speed * 5)) === 0) {
          const size = 24 + Math.random() * 15;
          state.obstacles.push({ x: W + 10, size });
        }

        state.obstacles.forEach(ob => {
          ob.x -= state.speed;
        });
        state.obstacles = state.obstacles.filter(ob => ob.x > -40);

        state.velocity += .48;
        state.cloudY += state.velocity;
        if (state.cloudY > ground - 35) {
          state.cloudY = ground - 35;
          state.velocity = 0;
          state.jumping = false;
        }

        const cloudLeft = 48;
        const cloudRight = 92;
        const cloudTop = state.cloudY + 7;
        const cloudBottom = state.cloudY + 30;

        for (const ob of state.obstacles) {
          const left = ob.x - ob.size * .35;
          const right = ob.x + ob.size * .35;
          const top = ground - ob.size;
          if (cloudRight > left + 4 && cloudLeft < right - 4 && cloudBottom > top + 5 && cloudTop < ground) {
            playSound('hit');
            state.dead = true;
            setOver(true);
            setPlaying(false);
            break;
          }
        }
      }

      state.obstacles.forEach(ob => drawCrystal(ob.x, ground, ob.size));

      drawCloud(48, state.cloudY);

      ctx.fillStyle = '#E8C9DA';
      ctx.font = '11px Arial';
      ctx.fillText('✦', 295, 45);
      ctx.fillText('✧', 325, 85);

      if (!state.dead && state.started) {
        setScore(state.score);
      }

      animation = requestAnimationFrame(draw);
    }

    animation = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animation);
  }, []);

  function startGame() {
    const s = gameRef.current;
    if (!s || s.started) return;

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      try {
        if (!audioContextRef.current) {
          audioContextRef.current = new AudioContextClass();
        }
        if (audioContextRef.current.state === 'suspended') {
          audioContextRef.current.resume();
        }
      } catch (error) {
        console.warn('Cloudy Run audio initialization error:', error);
      }
    }

    s.started = true;
    setPlaying(true);
  }

  function jump() {
    const s = gameRef.current;
    if (!s || s.dead || s.jumping) return;
    s.velocity = -10.5;
    s.jumping = true;
    playSound('jump');
  }

  function restart() {
    const s = gameRef.current;
    if (!s) return;
    s.cloudY = 170;
    s.velocity = 0;
    s.jumping = false;
    s.obstacles = [];
    s.distance = 0;
    s.score = 0;
    s.speed = 3.5;
    s.frame = 0;
    s.dead = false;
    setScore(0);
    setOver(false);
    setPlaying(true);
  }

  useEffect(() => {
    if (over && score > best) {
      setBest(score);
      localStorage.setItem('little-orbit-cloud-best', String(score));
    }
  }, [over, score, best]);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.target?.closest?.('input, textarea, select, [contenteditable="true"]')) return;
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        if (over) restart();
        else jump();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  });

  return (
    <div className="dino-game">
      <div className="dino-header">
        <button className="dino-back" onClick={onHome} aria-label="Back">‹</button>
        <span className="dino-title">ORun</span>
        <span className="dino-subtitle">cloudy</span>
        <span className="dino-sparkle">✧</span>
      </div>

      <div className="dino-stats">
        <span>✦ {String(score).padStart(4, '0')}</span>
        <span>best {String(best).padStart(4, '0')}</span>
      </div>

      <div className="dino-canvas-wrap" onPointerDown={() => { if (!gameRef.current?.started) startGame(); else if (over) restart(); else jump(); }}>
        <canvas ref={canvasRef} />
        {!playing && !over && (
          <div className="dino-start-screen">
            <div className="dino-start-cloud">☁</div>
            <div className="dino-start-title">ORun</div>
            <div className="dino-start-subtitle">a little journey through the stars</div>
          </div>
        )}
        {over && (
          <div className="dino-game-over">
            <span className="dino-over-title">the night is over</span>
            <span className="dino-over-score">score: {score}</span>
          </div>
        )}
      </div>

      <div className="dino-hint">
        {over ? 'tap to begin again' : 'tap / space to jump'}
      </div>
      <button
        className="dino-jump-button"
        onClick={!playing && !over ? startGame : over ? restart : jump}
      >
        {!playing && !over ? '✧ press to start ✧' : over ? 'restart' : 'jump'}
      </button>
    </div>
  );
}








