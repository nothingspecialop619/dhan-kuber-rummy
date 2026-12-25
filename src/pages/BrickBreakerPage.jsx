import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Blocks, Play, RotateCcw, Trophy, Sparkles } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { playCardSound } from '../lib/sounds';
import { AdBanner } from '../components/AdBanner';
import { AD_SLOTS } from '../lib/monetization';

const W = 720;
const H = 500;
const BEST_KEY = 'dkr_brick_best_v1';

function buildBricks(level) {
  const rows = Math.min(6, 3 + level);
  const cols = 10;
  const bw = 60;
  const bh = 22;
  const gap = 8;
  const offsetX = 24;
  const offsetY = 58;
  const colors = ['#F5DA8A', '#10B981', '#A855F7', '#EF4444', '#38BDF8', '#D4AF37'];
  const bricks = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      bricks.push({
        x: offsetX + c * (bw + gap),
        y: offsetY + r * (bh + gap),
        w: bw,
        h: bh,
        hp: r === 0 && level >= 2 ? 2 : 1,
        color: colors[(r + level) % colors.length],
        alive: true,
      });
    }
  }
  return bricks;
}

function createState(level = 1) {
  return {
    running: false,
    level,
    score: 0,
    lives: 3,
    paddle: { x: W / 2 - 58, y: H - 34, w: 116, h: 14 },
    balls: [{ x: W / 2, y: H - 52, vx: 220, vy: -310, r: 8 }],
    bricks: buildBricks(level),
    powerups: [],
  };
}

export function BrickBreakerPage() {
  const canvasRef = useRef(null);
  const stateRef = useRef(createState(1));
  const keysRef = useRef({});
  const rafRef = useRef(null);
  const lastRef = useRef(0);

  const { soundEnabled, recordArcadeReward } = useStore();
  const { lang } = useLanguage();

  const [phase, setPhase] = useState('idle');
  const [hud, setHud] = useState({ score: 0, lives: 3, level: 1 });
  const [best, setBest] = useState(() => Number(localStorage.getItem(BEST_KEY) || 0));
  const [reward, setReward] = useState(null);

  const start = useCallback(() => {
    const s = createState(1);
    s.running = true;
    stateRef.current = s;
    setHud({ score: 0, lives: 3, level: 1 });
    setReward(null);
    setPhase('playing');
    playCardSound('powerup', soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    const kd = (e) => { keysRef.current[e.code] = true; };
    const ku = (e) => { keysRef.current[e.code] = false; };
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const update = (dt) => {
      const s = stateRef.current;
      if (!s.running) return;

      if (keysRef.current.ArrowLeft || keysRef.current.KeyA) s.paddle.x -= 480 * dt;
      if (keysRef.current.ArrowRight || keysRef.current.KeyD) s.paddle.x += 480 * dt;
      s.paddle.x = Math.max(8, Math.min(W - s.paddle.w - 8, s.paddle.x));

      for (const b of s.balls) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.x - b.r < 0) { b.x = b.r; b.vx = Math.abs(b.vx); }
        if (b.x + b.r > W) { b.x = W - b.r; b.vx = -Math.abs(b.vx); }
        if (b.y - b.r < 0) { b.y = b.r; b.vy = Math.abs(b.vy); }

        // Paddle bounce
        if (
          b.vy > 0 &&
          b.y + b.r >= s.paddle.y &&
          b.y - b.r <= s.paddle.y + s.paddle.h &&
          b.x >= s.paddle.x - 4 &&
          b.x <= s.paddle.x + s.paddle.w + 4
        ) {
          const hitPos = (b.x - (s.paddle.x + s.paddle.w / 2)) / (s.paddle.w / 2);
          b.vx = hitPos * 360;
          b.vy = -Math.max(280, Math.abs(b.vy));
          playCardSound('flip', soundEnabled);
        }

        // Bricks
        for (const br of s.bricks) {
          if (!br.alive) continue;
          if (b.x + b.r > br.x && b.x - b.r < br.x + br.w && b.y + b.r > br.y && b.y - b.r < br.y + br.h) {
            br.hp -= 1;
            b.vy *= -1;
            if (br.hp <= 0) {
              br.alive = false;
              s.score += 25 * s.level;
              if (Math.random() < 0.16) {
                s.powerups.push({ x: br.x + br.w / 2, y: br.y + br.h / 2, type: Math.random() < 0.5 ? 'multi' : 'wide' });
              }
            }
            playCardSound('coin', soundEnabled);
            setHud({ score: s.score, lives: s.lives, level: s.level });
            break;
          }
        }
      }

      // Remove dropped balls
      s.balls = s.balls.filter((b) => b.y < H + 24);
      if (s.balls.length === 0) {
        s.lives -= 1;
        setHud({ score: s.score, lives: s.lives, level: s.level });
        if (s.lives <= 0) {
          s.running = false;
          if (s.score > best) { setBest(s.score); localStorage.setItem(BEST_KEY, String(s.score)); }
          playCardSound('crash', soundEnabled);
          const rw = recordArcadeReward({
            gameId: 'brick_breaker',
            gameName: 'Royal Brick Breaker',
            points: Math.min(450, Math.max(20, Math.round(s.score / 5))),
            xp: Math.max(20, Math.round(s.score / 8)),
            summaryText: `Brick Breaker — Level ${s.level} (${s.score} pts)`,
          });
          setReward(rw);
          setPhase('over');
        } else {
          s.balls = [{ x: s.paddle.x + s.paddle.w / 2, y: H - 54, vx: 220, vy: -310, r: 8 }];
        }
      }

      // Power-ups
      for (const pw of s.powerups) {
        pw.y += 140 * dt;
        if (pw.y >= s.paddle.y && pw.y <= s.paddle.y + 20 && pw.x >= s.paddle.x && pw.x <= s.paddle.x + s.paddle.w) {
          if (pw.type === 'wide') s.paddle.w = Math.min(180, s.paddle.w + 32);
          else if (s.balls.length < 4) {
            const lead = s.balls[0];
            s.balls.push({ x: lead.x, y: lead.y, vx: -lead.vx || 200, vy: -320, r: 8 });
          }
          playCardSound('powerup', soundEnabled);
          pw.y = H + 50;
        }
      }
      s.powerups = s.powerups.filter((pw) => pw.y < H + 30);

      // Level cleared!
      if (s.bricks.every((br) => !br.alive)) {
        s.level += 1;
        s.score += 200;
        s.bricks = buildBricks(s.level);
        s.balls = [{ x: s.paddle.x + s.paddle.w / 2, y: H - 54, vx: 230 + s.level * 15, vy: -(320 + s.level * 15), r: 8 }];
        playCardSound('win', soundEnabled);
        setHud({ score: s.score, lives: s.lives, level: s.level });
      }
    };

    const draw = () => {
      const s = stateRef.current;
      ctx.fillStyle = '#0B0914';
      ctx.fillRect(0, 0, W, H);

      for (const br of s.bricks) {
        if (!br.alive) continue;
        ctx.fillStyle = br.color;
        ctx.globalAlpha = br.hp === 2 ? 1 : 0.85;
        ctx.beginPath();
        ctx.roundRect(br.x, br.y, br.w, br.h, 5);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Paddle
      ctx.fillStyle = '#D4AF37';
      ctx.strokeStyle = '#FFFBEB';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(s.paddle.x, s.paddle.y, s.paddle.w, s.paddle.h, 7);
      ctx.fill();
      ctx.stroke();

      // Powerups
      for (const pw of s.powerups) {
        ctx.fillStyle = pw.type === 'wide' ? '#10B981' : '#C084FC';
        ctx.beginPath(); ctx.arc(pw.x, pw.y, 10, 0, Math.PI * 2); ctx.fill();
      }

      // Balls
      for (const b of s.balls) {
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
      }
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

  const movePaddleTo = (clientX) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = ((clientX - rect.left) / rect.width) * W;
    stateRef.current.paddle.x = Math.max(8, Math.min(W - stateRef.current.paddle.w - 8, x - stateRef.current.paddle.w / 2));
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/25 bg-royal-surface/90 px-4 py-2.5">
        <div className="flex items-center gap-3">
          <Link to="/games" className="rounded-lg border border-royal-border bg-royal-obsidian p-1.5 text-gold-light">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="font-display text-base font-bold gold-text flex items-center gap-1.5">
              <Blocks className="w-4 h-4 text-fuchsia-400" />
              {lang === 'hi' ? 'रॉयल ब्रिक ब्रेकर' : 'Royal Brick Breaker'}
            </h1>
            <p className="text-[10px] text-[#A89EB5]">Mouse / Touch / Arrows • Purple = Multi-Ball • Green = Wide Paddle</p>
          </div>
        </div>
        <div className="flex gap-2 text-xs font-bold">
          <span className="rounded-lg border border-gold/30 bg-royal-obsidian px-2.5 py-1 text-gold-light">Lv.{hud.level}</span>
          <span className="rounded-lg border border-emerald-glow/30 bg-emerald-deep/60 px-2.5 py-1 text-emerald-glow">{hud.score} pts</span>
          <span className="rounded-lg border border-red-400/30 bg-red-950/60 px-2.5 py-1 text-red-200">{'♥'.repeat(Math.max(0, hud.lives))}</span>
        </div>
      </div>

      <div className="relative rounded-3xl border-[3px] border-gold/50 overflow-hidden shadow-gold select-none touch-none bg-royal-black">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onMouseMove={(e) => movePaddleTo(e.clientX)}
          onTouchMove={(e) => movePaddleTo(e.touches[0].clientX)}
          className="w-full h-auto block"
        />

        {phase === 'idle' && (
          <div className="absolute inset-0 bg-black/55 flex flex-col items-center justify-center p-6 text-center space-y-4">
            <h2 className="font-display text-3xl font-extrabold gold-text">Royal Brick Breaker</h2>
            <p className="text-xs text-[#E5DCEB] max-w-sm">Break gilded palace fortress bricks across endless levels with Multi-Ball & Wide Paddle power-ups!</p>
            <button type="button" onClick={start} className="btn-gold px-8 py-3 text-sm">
              <Play className="w-4 h-4 fill-current" /> Smash Bricks
            </button>
          </div>
        )}

        {phase === 'over' && (
          <div className="absolute inset-0 bg-black/78 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center space-y-4">
            <Trophy className="w-11 h-11 text-gold" />
            <h2 className="font-display text-2xl font-bold gold-text">Score: {hud.score} (Lv.{hud.level})</h2>
            <p className="text-xs text-[#A89EB5]">Best Score: {best}</p>
            {reward && (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-glow/40 bg-emerald-deep/60 px-4 py-1 text-xs font-bold text-emerald-glow">
                <Sparkles className="w-3.5 h-3.5" /> +{reward.pointsEarned} Pts • +{reward.xpEarned} XP
              </div>
            )}
            <button type="button" onClick={start} className="btn-gold px-7 py-2.5 text-sm">
              <RotateCcw className="w-4 h-4" /> Play Again
            </button>
          </div>
        )}
      </div>

      <AdBanner slot={AD_SLOTS.postMatch} compact />
    </div>
  );
}
