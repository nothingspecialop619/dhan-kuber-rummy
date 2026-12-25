import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpCircle, Play, RotateCcw, Trophy, Sparkles } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { playCardSound } from '../lib/sounds';
import { AdBanner } from '../components/AdBanner';
import { AD_SLOTS } from '../lib/monetization';

const W = 440;
const H = 640;
const BEST_KEY = 'dkr_skyjump_best_v1';

function createGame() {
  const platforms = [];
  for (let i = 0; i < 10; i++) {
    platforms.push({
      x: i === 0 ? W / 2 - 42 : 24 + Math.random() * (W - 120),
      y: H - 55 - i * 62,
      w: 84,
      h: 14,
      type: i === 0 ? 'normal' : Math.random() < 0.14 ? 'spring' : Math.random() < 0.18 ? 'moving' : 'normal',
      vx: Math.random() < 0.5 ? 75 : -75,
    });
  }
  return {
    running: false,
    over: false,
    player: { x: W / 2, y: H - 110, vx: 0, vy: -520, r: 16 },
    platforms,
    height: 0,
    maxY: H - 110,
    targetX: null,
  };
}

export function SkyJumpPage() {
  const canvasRef = useRef(null);
  const stateRef = useRef(createGame());
  const keysRef = useRef({});
  const rafRef = useRef(null);
  const lastRef = useRef(0);

  const { soundEnabled, recordArcadeReward } = useStore();
  const { lang } = useLanguage();

  const [phase, setPhase] = useState('idle');
  const [altitude, setAltitude] = useState(0);
  const [best, setBest] = useState(() => Number(localStorage.getItem(BEST_KEY) || 0));
  const [reward, setReward] = useState(null);

  const start = useCallback(() => {
    const g = createGame();
    g.running = true;
    stateRef.current = g;
    setAltitude(0);
    setReward(null);
    setPhase('playing');
    playCardSound('powerup', soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    const kd = (e) => { keysRef.current[e.code] = true; };
    const ku = (e) => { keysRef.current[e.code] = false; };
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    return () => {
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const update = (dt) => {
      const g = stateRef.current;
      if (!g.running) return;
      const p = g.player;

      let move = 0;
      if (keysRef.current.ArrowLeft || keysRef.current.KeyA) move -= 1;
      if (keysRef.current.ArrowRight || keysRef.current.KeyD) move += 1;
      if (move !== 0) {
        p.vx = move * 320;
      } else if (g.targetX !== null) {
        p.vx = Math.max(-360, Math.min(360, (g.targetX - p.x) * 6));
      } else {
        p.vx *= 0.9;
      }

      p.vy += 1220 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Wrap sides
      if (p.x < -12) p.x = W + 12;
      if (p.x > W + 12) p.x = -12;

      // Moving platforms
      for (const pl of g.platforms) {
        if (pl.type === 'moving') {
          pl.x += pl.vx * dt;
          if (pl.x < 10 || pl.x + pl.w > W - 10) pl.vx *= -1;
        }
      }

      // Landing bounce (only while falling)
      if (p.vy > 0) {
        for (const pl of g.platforms) {
          if (
            p.x + 12 > pl.x &&
            p.x - 12 < pl.x + pl.w &&
            p.y + p.r >= pl.y &&
            p.y + p.r <= pl.y + pl.h + p.vy * dt + 6
          ) {
            p.vy = pl.type === 'spring' ? -880 : -590;
            playCardSound(pl.type === 'spring' ? 'powerup' : 'coin', soundEnabled);
            break;
          }
        }
      }

      // Camera upward scroll
      if (p.y < H * 0.42) {
        const shift = H * 0.42 - p.y;
        p.y += shift;
        g.height += shift / 8;
        for (const pl of g.platforms) pl.y += shift;
        g.platforms = g.platforms.filter((pl) => pl.y < H + 30);
        while (g.platforms.length < 11) {
          const topY = Math.min(...g.platforms.map((pl) => pl.y));
          g.platforms.push({
            x: 22 + Math.random() * (W - 118),
            y: topY - (56 + Math.random() * 24),
            w: 80,
            h: 14,
            type: Math.random() < 0.14 ? 'spring' : Math.random() < 0.25 ? 'moving' : 'normal',
            vx: Math.random() < 0.5 ? 85 : -85,
          });
        }
        setAltitude(Math.floor(g.height));
      }

      // Fall off bottom -> Game Over
      if (p.y > H + 40) {
        g.running = false;
        g.over = true;
        const alt = Math.floor(g.height);
        if (alt > best) {
          setBest(alt);
          localStorage.setItem(BEST_KEY, String(alt));
        }
        playCardSound('crash', soundEnabled);
        const rw = recordArcadeReward({
          gameId: 'sky_jump',
          gameName: 'Garuda Sky Jump',
          points: Math.min(350, Math.max(15, Math.round(alt / 3))),
          xp: Math.max(15, Math.round(alt / 4)),
          summaryText: `Garuda Sky Jump — ${alt}m`,
        });
        setReward(rw);
        setPhase('over');
      }
    };

    const draw = () => {
      const g = stateRef.current;
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#09091B');
      grad.addColorStop(0.55, '#251342');
      grad.addColorStop(1, '#0A3B31');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Stars
      ctx.fillStyle = 'rgba(248, 229, 167, 0.5)';
      for (let i = 0; i < 28; i++) {
        ctx.fillRect((i * 73) % W, (i * 109 + g.height * 2) % H, 2, 2);
      }

      // Platforms
      for (const pl of g.platforms) {
        ctx.fillStyle = pl.type === 'spring' ? '#10B981' : pl.type === 'moving' ? '#A855F7' : '#D4AF37';
        ctx.strokeStyle = '#FFFBEB';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(pl.x, pl.y, pl.w, pl.h, 7);
        ctx.fill();
        ctx.stroke();
        if (pl.type === 'spring') {
          ctx.fillStyle = '#FEF08A';
          ctx.fillRect(pl.x + pl.w / 2 - 10, pl.y - 6, 20, 6);
        }
      }

      // Garuda Hero
      const p = g.player;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.fillStyle = '#F5DA8A';
      ctx.strokeStyle = '#9A7618';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Little royal wings
      ctx.fillStyle = '#D4AF37';
      ctx.beginPath(); ctx.ellipse(-18, 2, 8, 4, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(18, 2, 8, 4, 0.3, 0, Math.PI * 2); ctx.fill();
      // Eyes
      ctx.fillStyle = '#14101B';
      ctx.beginPath(); ctx.arc(-5, -3, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(5, -3, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };

    const tick = (now) => {
      if (!lastRef.current) lastRef.current = now;
      const dt = Math.min(0.035, (now - lastRef.current) / 1000);
      lastRef.current = now;
      update(dt);
      draw();
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [best, recordArcadeReward, soundEnabled]);

  const setPointerX = (clientX) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    stateRef.current.targetX = ((clientX - rect.left) / rect.width) * W;
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 space-y-4">
      <div className="flex items-center justify-between rounded-2xl border border-gold/25 bg-royal-surface/90 px-4 py-2.5">
        <div className="flex items-center gap-3">
          <Link to="/games" className="rounded-lg border border-royal-border bg-royal-obsidian p-1.5 text-gold-light">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="font-display text-base font-bold gold-text flex items-center gap-1.5">
              <ArrowUpCircle className="w-4 h-4 text-sky-400" />
              {lang === 'hi' ? 'गरुड़ स्काई जम्प' : 'Garuda Sky Jump'}
            </h1>
            <p className="text-[10px] text-[#A89EB5]">Move mouse / touch / Arrow keys • Green = Spring Boost!</p>
          </div>
        </div>
        <div className="flex gap-2 text-xs font-bold">
          <span className="rounded-lg border border-gold/30 bg-royal-obsidian px-2.5 py-1 text-gold-light">{altitude}m</span>
          <span className="rounded-lg border border-emerald-glow/30 bg-emerald-deep/60 px-2.5 py-1 text-emerald-glow">Best {best}m</span>
        </div>
      </div>

      <div className="relative mx-auto max-w-[440px] rounded-3xl border-[3px] border-gold/50 overflow-hidden shadow-gold select-none touch-none">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onMouseMove={(e) => setPointerX(e.clientX)}
          onMouseLeave={() => (stateRef.current.targetX = null)}
          onTouchMove={(e) => setPointerX(e.touches[0].clientX)}
          onTouchEnd={() => (stateRef.current.targetX = null)}
          className="w-full h-auto block"
        />

        {phase === 'idle' && (
          <div className="absolute inset-0 bg-black/55 flex flex-col items-center justify-center p-6 text-center space-y-4">
            <h2 className="font-display text-3xl font-extrabold gold-text">Garuda Sky Jump</h2>
            <p className="text-xs text-[#E5DCEB] max-w-xs">Bounce across golden clouds, hit emerald spring pads, and climb as high as possible!</p>
            <button type="button" onClick={start} className="btn-gold px-8 py-3 text-sm">
              <Play className="w-4 h-4 fill-current" /> Launch Jump
            </button>
          </div>
        )}

        {phase === 'over' && (
          <div className="absolute inset-0 bg-black/78 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center space-y-4">
            <Trophy className="w-11 h-11 text-gold" />
            <h2 className="font-display text-2xl font-bold gold-text">{altitude}m Reached!</h2>
            {reward && (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-glow/40 bg-emerald-deep/60 px-4 py-1 text-xs font-bold text-emerald-glow">
                <Sparkles className="w-3.5 h-3.5" /> +{reward.pointsEarned} Pts • +{reward.xpEarned} XP
              </div>
            )}
            <button type="button" onClick={start} className="btn-gold px-7 py-2.5 text-sm">
              <RotateCcw className="w-4 h-4" /> Jump Again
            </button>
          </div>
        )}
      </div>

      <AdBanner slot={AD_SLOTS.postMatch} compact />
    </div>
  );
}
