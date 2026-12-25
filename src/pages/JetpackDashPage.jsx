import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Trophy,
  Coins,
  Shield,
  Magnet,
  Share2,
  Sparkles,
  Flame,
  PlayCircle,
  Crown,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { playCardSound } from '../lib/sounds';
import { AdBanner } from '../components/AdBanner';
import { AD_SLOTS } from '../lib/monetization';

const CANVAS_W = 960;
const CANVAS_H = 500;
const FLOOR_Y = CANVAS_H - 54;
const CEIL_Y = 34;

const JETPACK_SKINS = [
  {
    id: 'classic_gold',
    name: 'Kuber Gold',
    body: '#D4AF37',
    trim: '#F9E9B0',
    cape: '#B91C1C',
    flameA: '#FDE68A',
    flameB: '#F59E0B',
    unlockHint: 'Free',
    isUnlocked: () => true,
  },
  {
    id: 'emerald_peacock',
    name: 'Emerald Peacock',
    body: '#10B981',
    trim: '#A7F3D0',
    cape: '#065F46',
    flameA: '#6EE7B7',
    flameB: '#059669',
    unlockHint: 'Emerald Shop Skin',
    isUnlocked: (user) => Boolean(user?.ownedCosmetics?.includes('emerald_peacock') || user?.royalPassActive),
  },
  {
    id: 'amethyst_lotus',
    name: 'Amethyst Lotus',
    body: '#A855F7',
    trim: '#F3E8FF',
    cape: '#4C1D95',
    flameA: '#E9D5FF',
    flameB: '#9333EA',
    unlockHint: 'Purple Lotus / Royal Pass',
    isUnlocked: (user) => Boolean(user?.ownedCosmetics?.includes('purple_lotus') || user?.royalPassActive),
  },
  {
    id: 'maharaja_crimson',
    name: 'Maharaja Crimson',
    body: '#EF4444',
    trim: '#FDE68A',
    cape: '#7F1D1D',
    flameA: '#FEF08A',
    flameB: '#DC2626',
    unlockHint: 'Royal Pass',
    isUnlocked: (user) => Boolean(user?.ownedCosmetics?.includes('maharaja_crimson') || user?.royalPassActive),
  },
];

const LOCAL_BEST_KEY = 'dkr_jetpack_local_best_v1';

const ZONES = [
  { name: 'Jaipur Dawn', skyTop: '#160B2B', skyMid: '#2D1640', skyBot: '#5E2B4E', palace: '#180B24' },
  { name: 'Emerald Court', skyTop: '#061B1A', skyMid: '#0A3B31', skyBot: '#125A48', palace: '#051F19' },
  { name: 'Golden Citadel', skyTop: '#1A1106', skyMid: '#3B230B', skyBot: '#6B4210', palace: '#1C1104' },
  { name: 'Cosmic Durbar', skyTop: '#070712', skyMid: '#1C1036', skyBot: '#3B1A66', palace: '#0C0618' },
];

function createFreshState() {
  return {
    running: false,
    started: false,
    gameOver: false,
    reviveUsed: false,
    distance: 0,
    coins: 0,
    speed: 310,
    time: 0,
    shake: 0,
    invulnTimer: 0,
    shieldActive: false,
    magnetTimer: 0,
    player: { x: 185, y: FLOOR_Y - 56, vy: 0, w: 36, h: 48, thrusting: false },
    obstacles: [], // lasers
    rockets: [], // homing warning missiles
    coinItems: [],
    powerups: [], // shield / magnet
    particles: [],
    spawnLaserTimer: 1.5,
    spawnCoinTimer: 0.7,
    spawnRocketTimer: 4.5,
    spawnPowerupTimer: 9.0,
    stars: Array.from({ length: 42 }, (_, i) => ({
      x: (i * 97) % CANVAS_W,
      y: (i * 53) % (FLOOR_Y - 90),
      r: 1 + (i % 3) * 0.65,
      twinkle: i * 0.7,
    })),
  };
}

function pointToSegmentDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

export function JetpackDashPage() {
  const canvasRef = useRef(null);
  const stateRef = useRef(createFreshState());
  const skinRef = useRef(JETPACK_SKINS[0]);
  const rafRef = useRef(null);
  const lastTimeRef = useRef(0);

  const { user } = useAuth();
  const { soundEnabled, toggleSound, recordJetpackResult, pushToast } = useStore();
  const { lang } = useLanguage();

  const [selectedSkinId, setSelectedSkinId] = useState('classic_gold');
  const [phase, setPhase] = useState('idle'); // 'idle' | 'playing' | 'reviving' | 'gameover'
  const [reviveCountdown, setReviveCountdown] = useState(0);
  const [hud, setHud] = useState({ distance: 0, coins: 0, shield: false, magnet: 0, zone: 'Jaipur Dawn' });
  const [summary, setSummary] = useState(null);
  const [bestDistance, setBestDistance] = useState(() => {
    try {
      const local = Number(localStorage.getItem(LOCAL_BEST_KEY) || 0);
      return Math.max(local, user?.jetpackBestDistance || 0);
    } catch {
      return user?.jetpackBestDistance || 0;
    }
  });

  useEffect(() => {
    const found = JETPACK_SKINS.find((s) => s.id === selectedSkinId) || JETPACK_SKINS[0];
    skinRef.current = found;
  }, [selectedSkinId]);

  useEffect(() => {
    if (user?.jetpackBestDistance && user.jetpackBestDistance > bestDistance) {
      setBestDistance(user.jetpackBestDistance);
    }
  }, [user?.jetpackBestDistance, bestDistance]);

  const finishRun = useCallback(() => {
    const s = stateRef.current;
    s.running = false;
    s.gameOver = true;
    s.player.thrusting = false;
    const dist = Math.floor(s.distance);
    const coins = s.coins;
    const score = dist + coins * 10;

    playCardSound('crash', soundEnabled);

    const prevLocal = Number(localStorage.getItem(LOCAL_BEST_KEY) || 0);
    const isNewBest = dist > Math.max(prevLocal, bestDistance);
    if (dist > prevLocal) {
      localStorage.setItem(LOCAL_BEST_KEY, String(dist));
    }
    if (dist > bestDistance) setBestDistance(dist);

    const reward = recordJetpackResult({ distance: dist, coins, score });
    setSummary({
      distance: dist,
      coins,
      score,
      isNewBest,
      canRevive: !s.reviveUsed,
      pointsEarned: reward?.pointsEarned || 0,
      xpEarned: reward?.xpEarned || 0,
    });
    setPhase('gameover');
  }, [bestDistance, recordJetpackResult, soundEnabled]);

  const spawnBurst = (s, x, y, colorA, colorB, count = 14, speed = 170) => {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = speed * (0.4 + Math.random() * 0.8);
      s.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        size: 3 + Math.random() * 4,
        color: i % 2 === 0 ? colorA : colorB,
      });
    }
  };

  const startGame = useCallback(() => {
    const s = createFreshState();
    s.running = true;
    s.started = true;
    s.invulnTimer = 0.8;
    stateRef.current = s;
    setSummary(null);
    setHud({ distance: 0, coins: 0, shield: false, magnet: 0, zone: ZONES[0].name });
    setPhase('playing');
    playCardSound('powerup', soundEnabled);
  }, [soundEnabled]);

  const triggerRevivePreview = useCallback(() => {
    const s = stateRef.current;
    if (s.reviveUsed) return;
    setPhase('reviving');
    setReviveCountdown(5);
    const iv = setInterval(() => {
      setReviveCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(iv);
          s.reviveUsed = true;
          s.gameOver = false;
          s.running = true;
          s.invulnTimer = 2.4;
          s.shieldActive = true;
          s.obstacles = s.obstacles.filter((o) => Math.max(o.x1, o.x2) < 80 || Math.min(o.x1, o.x2) > 480);
          s.rockets = [];
          s.player.y = CANVAS_H / 2 - 20;
          s.player.vy = 0;
          setPhase('playing');
          playCardSound('powerup', soundEnabled);
          pushToast('Revived with 2.4s Shield! Fly high!', 'emerald');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, [pushToast, soundEnabled]);

  const setThrust = useCallback((active) => {
    const s = stateRef.current;
    if (!s.running) return;
    s.player.thrusting = active;
  }, []);

  // Keyboard controls (Space / ArrowUp / W)
  useEffect(() => {
    const down = (e) => {
      if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) {
        e.preventDefault();
        if (phase === 'idle') startGame();
        else setThrust(true);
      }
    };
    const up = (e) => {
      if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) {
        e.preventDefault();
        setThrust(false);
      }
    };
    window.addEventListener('keydown', down, { passive: false });
    window.addEventListener('keyup', up, { passive: false });
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [phase, startGame, setThrust]);

  // Main 60fps Canvas Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let hudTimer = 0;

    const render = (dt) => {
      const s = stateRef.current;
      const skin = skinRef.current;
      s.time += dt;

      // Update game simulation
      if (s.running) {
        s.speed = Math.min(620, 310 + s.distance * 0.14);
        s.distance += (s.speed * dt) / 14;
        if (s.invulnTimer > 0) s.invulnTimer = Math.max(0, s.invulnTimer - dt);
        if (s.magnetTimer > 0) s.magnetTimer = Math.max(0, s.magnetTimer - dt);
        if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 28);

        // Physics
        const gravity = 1150;
        const thrustForce = -2250;
        const accel = s.player.thrusting ? gravity + thrustForce : gravity;
        s.player.vy = Math.max(-560, Math.min(610, s.player.vy + accel * dt));
        s.player.y += s.player.vy * dt;

        if (s.player.y < CEIL_Y) {
          s.player.y = CEIL_Y;
          if (s.player.vy < 0) s.player.vy = 0;
        }
        if (s.player.y + s.player.h > FLOOR_Y) {
          s.player.y = FLOOR_Y - s.player.h;
          if (s.player.vy > 0) s.player.vy = 0;
        }

        // Jetpack flame particles
        if (s.player.thrusting) {
          for (let i = 0; i < 2; i++) {
            s.particles.push({
              x: s.player.x + 2 + Math.random() * 6,
              y: s.player.y + s.player.h - 4,
              vx: -90 - Math.random() * 110,
              vy: 140 + Math.random() * 140,
              life: 0.28 + Math.random() * 0.15,
              maxLife: 0.43,
              size: 4 + Math.random() * 5,
              color: i === 0 ? skin.flameA : skin.flameB,
            });
          }
        }

        // Spawn Lasers
        s.spawnLaserTimer -= dt;
        if (s.spawnLaserTimer <= 0) {
          const kind = Math.random();
          const baseX = CANVAS_W + 60;
          const marginY = 75;
          const randY = marginY + Math.random() * (FLOOR_Y - marginY * 2 - 60);
          let len = 95 + Math.random() * 55;
          let x1 = baseX, y1 = randY, x2 = baseX, y2 = randY + len;
          if (kind < 0.35) {
            // Horizontal
            x2 = baseX + len + 20;
            y2 = randY;
          } else if (kind > 0.72) {
            // Angled
            const dy = Math.random() < 0.5 ? len * 0.7 : -len * 0.7;
            x2 = baseX + len * 0.8;
            y2 = Math.max(CEIL_Y + 25, Math.min(FLOOR_Y - 25, randY + dy));
          }
          s.obstacles.push({ x1, y1, x2, y2, r: 10 });
          s.spawnLaserTimer = Math.max(0.95, 1.85 - s.distance * 0.0005) + Math.random() * 0.45;
        }

        // Spawn Coin Formations
        s.spawnCoinTimer -= dt;
        if (s.spawnCoinTimer <= 0) {
          const baseX = CANVAS_W + 40;
          const cy = 95 + Math.random() * (FLOOR_Y - 190);
          const pattern = Math.random();
          if (pattern < 0.5) {
            // Wave arc
            for (let i = 0; i < 7; i++) {
              s.coinItems.push({ x: baseX + i * 38, y: cy + Math.sin(i * 0.7) * 38, r: 11, taken: false });
            }
          } else {
            // Diamond / double row
            for (let row = 0; row < 2; row++) {
              for (let col = 0; col < 4; col++) {
                s.coinItems.push({ x: baseX + col * 36, y: cy + row * 34 - 17, r: 11, taken: false });
              }
            }
          }
          s.spawnCoinTimer = 1.9 + Math.random() * 1.1;
        }

        // Spawn Warning Rockets (Agni Missiles)
        s.spawnRocketTimer -= dt;
        if (s.spawnRocketTimer <= 0 && s.distance > 40) {
          const ry = Math.max(CEIL_Y + 35, Math.min(FLOOR_Y - 45, s.player.y + 18));
          s.rockets.push({ x: CANVAS_W + 90, y: ry, warn: 1.05, launched: false, speed: s.speed + 360 });
          s.spawnRocketTimer = Math.max(2.6, 5.2 - s.distance * 0.0008) + Math.random() * 1.4;
        }

        // Spawn Power-Ups (Shield or Coin Magnet)
        s.spawnPowerupTimer -= dt;
        if (s.spawnPowerupTimer <= 0) {
          s.powerups.push({
            x: CANVAS_W + 40,
            y: 110 + Math.random() * (FLOOR_Y - 220),
            type: Math.random() < 0.5 ? 'shield' : 'magnet',
            r: 17,
          });
          s.spawnPowerupTimer = 10.5 + Math.random() * 5;
        }

        const pCx = s.player.x + s.player.w / 2;
        const pCy = s.player.y + s.player.h / 2;
        const hitRadius = 15; // slightly forgiving for great game feel

        const handleHit = () => {
          if (s.invulnTimer > 0) return;
          if (s.shieldActive) {
            s.shieldActive = false;
            s.invulnTimer = 1.4;
            s.shake = 12;
            spawnBurst(s, pCx, pCy, '#34D399', '#F5DA8A', 22, 240);
            playCardSound('powerup', soundEnabled);
          } else {
            s.shake = 16;
            spawnBurst(s, pCx, pCy, '#F87171', '#FDE68A', 28, 280);
            finishRun();
          }
        };

        // Move & check Lasers
        for (const o of s.obstacles) {
          o.x1 -= s.speed * dt;
          o.x2 -= s.speed * dt;
          if (pointToSegmentDist(pCx, pCy, o.x1, o.y1, o.x2, o.y2) < hitRadius + o.r) {
            handleHit();
            break;
          }
        }
        s.obstacles = s.obstacles.filter((o) => Math.max(o.x1, o.x2) > -60);

        // Move & check Rockets
        for (const rk of s.rockets) {
          if (!rk.launched) {
            rk.warn -= dt;
            rk.y += (pCy - rk.y) * Math.min(1, dt * 2.5);
            if (rk.warn <= 0) rk.launched = true;
          } else {
            rk.x -= rk.speed * dt;
            s.particles.push({
              x: rk.x + 28,
              y: rk.y + (Math.random() - 0.5) * 6,
              vx: 60,
              vy: (Math.random() - 0.5) * 40,
              life: 0.22,
              maxLife: 0.22,
              size: 4,
              color: '#FB923C',
            });
            if (Math.hypot(pCx - rk.x, pCy - rk.y) < hitRadius + 16) {
              rk.x = -200;
              handleHit();
            }
          }
        }
        s.rockets = s.rockets.filter((rk) => rk.x > -100);

        // Move & collect Coins (with magnet pull!)
        for (const c of s.coinItems) {
          if (c.taken) continue;
          c.x -= s.speed * dt;
          const dist = Math.hypot(pCx - c.x, pCy - c.y);
          if (s.magnetTimer > 0 && dist < 240) {
            c.x += ((pCx - c.x) / (dist || 1)) * 620 * dt;
            c.y += ((pCy - c.y) / (dist || 1)) * 620 * dt;
          }
          if (dist < hitRadius + c.r + 6) {
            c.taken = true;
            s.coins += 1;
            spawnBurst(s, c.x, c.y, '#FDE68A', '#D4AF37', 5, 95);
            playCardSound('coin', soundEnabled);
          }
        }
        s.coinItems = s.coinItems.filter((c) => !c.taken && c.x > -40);

        // Move & collect Power-Ups
        for (const pw of s.powerups) {
          pw.x -= s.speed * dt;
          if (Math.hypot(pCx - pw.x, pCy - pw.y) < hitRadius + pw.r + 8) {
            if (pw.type === 'shield') s.shieldActive = true;
            else s.magnetTimer = 7.0;
            spawnBurst(s, pw.x, pw.y, pw.type === 'shield' ? '#34D399' : '#C084FC', '#FDE68A', 16, 190);
            playCardSound('powerup', soundEnabled);
            pw.x = -200;
          }
        }
        s.powerups = s.powerups.filter((pw) => pw.x > -60);
      } else {
        // Gentle idle hover
        s.player.y = FLOOR_Y - 120 + Math.sin(s.time * 2.5) * 14;
      }

      // Particles update
      for (const pt of s.particles) {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
      }
      s.particles = s.particles.filter((pt) => pt.life > 0);

      // Update React HUD ~10x/sec (keeps React ultra-fast!)
      hudTimer += dt;
      if (hudTimer > 0.1 && s.running) {
        hudTimer = 0;
        const zoneIdx = Math.floor(s.distance / 350) % ZONES.length;
        setHud({
          distance: Math.floor(s.distance),
          coins: s.coins,
          shield: s.shieldActive,
          magnet: Math.ceil(s.magnetTimer),
          zone: ZONES[zoneIdx].name,
        });
      }

      // ---------------- RENDER ----------------
      const zoneIdx = Math.floor(s.distance / 350) % ZONES.length;
      const zone = ZONES[zoneIdx];

      ctx.save();
      if (s.shake > 0) {
        ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);
      }

      // Sky gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
      skyGrad.addColorStop(0, zone.skyTop);
      skyGrad.addColorStop(0.55, zone.skyMid);
      skyGrad.addColorStop(1, zone.skyBot);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Twinkling stars
      for (const st of s.stars) {
        const sx = (st.x - s.time * 18) % CANVAS_W;
        const drawX = sx < 0 ? sx + CANVAS_W : sx;
        const alpha = 0.35 + Math.sin(s.time * 3 + st.twinkle) * 0.35;
        ctx.fillStyle = `rgba(248, 229, 167, ${alpha})`;
        ctx.beginPath();
        ctx.arc(drawX, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Glowing Royal Moon
      ctx.fillStyle = 'rgba(245, 218, 138, 0.16)';
      ctx.beginPath();
      ctx.arc(760, 115, 62, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F8E5A7';
      ctx.beginPath();
      ctx.arc(760, 115, 34, 0, Math.PI * 2);
      ctx.fill();

      // Parallax Indian Palace Skyline (domes & minarets)
      const palaceSpeed = s.running ? s.speed * 0.2 : 25;
      const offset = (s.time * palaceSpeed) % 240;
      ctx.fillStyle = zone.palace;
      for (let x = -240; x < CANVAS_W + 240; x += 240) {
        const px = x - offset;
        // Main hall
        ctx.fillRect(px + 20, FLOOR_Y - 95, 130, 95);
        // Central dome
        ctx.beginPath();
        ctx.arc(px + 85, FLOOR_Y - 95, 42, Math.PI, 0);
        ctx.fill();
        ctx.fillRect(px + 82, FLOOR_Y - 154, 6, 22);
        // Side minaret
        ctx.fillRect(px + 168, FLOOR_Y - 140, 22, 140);
        ctx.beginPath();
        ctx.arc(px + 179, FLOOR_Y - 140, 14, Math.PI, 0);
        ctx.fill();
      }

      // Golden Ceiling Rail
      ctx.fillStyle = '#120C1C';
      ctx.fillRect(0, 0, CANVAS_W, CEIL_Y);
      ctx.fillStyle = '#D4AF37';
      ctx.fillRect(0, CEIL_Y - 3, CANVAS_W, 3);

      // Marble Palace Floor Tiles
      ctx.fillStyle = '#100C18';
      ctx.fillRect(0, FLOOR_Y, CANVAS_W, CANVAS_H - FLOOR_Y);
      ctx.fillStyle = '#D4AF37';
      ctx.fillRect(0, FLOOR_Y, CANVAS_W, 4);
      const tileOffset = ((s.running ? s.time * s.speed : s.time * 40) % 64);
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.22)';
      ctx.lineWidth = 2;
      for (let tx = -64; tx < CANVAS_W + 64; tx += 64) {
        ctx.beginPath();
        ctx.moveTo(tx - tileOffset, FLOOR_Y + 4);
        ctx.lineTo(tx - tileOffset - 26, CANVAS_H);
        ctx.stroke();
      }

      // Coins
      for (const c of s.coinItems) {
        const pulse = Math.sin(s.time * 7 + c.x * 0.05) * 0.22 + 0.78;
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.scale(pulse, 1);
        ctx.fillStyle = '#D4AF37';
        ctx.beginPath();
        ctx.arc(0, 0, c.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FEF3C7';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#78350F';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★', 0, 1);
        ctx.restore();
      }

      // Power-ups
      for (const pw of s.powerups) {
        const isShield = pw.type === 'shield';
        ctx.save();
        ctx.translate(pw.x, pw.y + Math.sin(s.time * 5) * 5);
        ctx.fillStyle = isShield ? 'rgba(16, 185, 129, 0.25)' : 'rgba(192, 132, 252, 0.25)';
        ctx.beginPath();
        ctx.arc(0, 0, pw.r + 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isShield ? '#10B981' : '#A855F7';
        ctx.strokeStyle = '#FDE68A';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, pw.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFF';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isShield ? '🛡' : '🧲', 0, 1);
        ctx.restore();
      }

      // Laser Obstacles
      for (const o of s.obstacles) {
        ctx.save();
        ctx.shadowColor = '#F59E0B';
        ctx.shadowBlur = 16;
        ctx.strokeStyle = '#FBBF24';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(o.x1, o.y1);
        ctx.lineTo(o.x2, o.y2);
        ctx.stroke();

        ctx.strokeStyle = '#FFFBEB';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(o.x1, o.y1);
        ctx.lineTo(o.x2, o.y2);
        ctx.stroke();
        ctx.restore();

        // Ornate laser emitters
        for (const [ex, ey] of [[o.x1, o.y1], [o.x2, o.y2]]) {
          ctx.fillStyle = '#1C1626';
          ctx.strokeStyle = '#D4AF37';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(ex, ey, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      // Agni Rockets & Warnings
      for (const rk of s.rockets) {
        if (!rk.launched) {
          const blink = Math.floor(s.time * 12) % 2 === 0;
          ctx.fillStyle = blink ? '#EF4444' : '#FDE68A';
          ctx.beginPath();
          ctx.arc(CANVAS_W - 38, rk.y, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#070709';
          ctx.font = 'bold 20px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('!', CANVAS_W - 38, rk.y + 1);
        } else {
          ctx.save();
          ctx.translate(rk.x, rk.y);
          ctx.fillStyle = '#DC2626';
          ctx.strokeStyle = '#FDE68A';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-26, 0);
          ctx.lineTo(14, -12);
          ctx.lineTo(24, 0);
          ctx.lineTo(14, 12);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      // Particles
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Hero: Royal Kuber Flyer
      const { x, y, w, h, vy } = s.player;
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate(Math.max(-0.25, Math.min(0.28, vy * 0.00045)));
      if (s.invulnTimer > 0 && Math.floor(s.time * 16) % 2 === 0) {
        ctx.globalAlpha = 0.5;
      }

      // Flowing royal cape
      ctx.fillStyle = skin.cape;
      ctx.beginPath();
      ctx.moveTo(-6, -12);
      ctx.quadraticCurveTo(-28, 4 + Math.sin(s.time * 18) * 6, -34, 22);
      ctx.lineTo(-8, 12);
      ctx.closePath();
      ctx.fill();

      // Jetpack cylinder
      ctx.fillStyle = skin.body;
      ctx.strokeStyle = skin.trim;
      ctx.lineWidth = 2;
      ctx.fillRect(-20, -8, 14, 26);
      ctx.strokeRect(-20, -8, 14, 26);

      // Hero body / tunic
      ctx.fillStyle = '#F5EFE0';
      ctx.fillRect(-8, -6, 22, 26);
      ctx.fillStyle = skin.body;
      ctx.fillRect(-8, 8, 22, 6); // royal sash

      // Head + Royal Crown / Turban
      ctx.fillStyle = '#E0AC69';
      ctx.beginPath();
      ctx.arc(3, -15, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = skin.body;
      ctx.beginPath();
      ctx.arc(3, -19, 11, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = skin.trim;
      ctx.beginPath();
      ctx.moveTo(-4, -22);
      ctx.lineTo(3, -31);
      ctx.lineTo(10, -22);
      ctx.closePath();
      ctx.fill();

      // Active Shield Bubble
      if (s.shieldActive) {
        ctx.strokeStyle = '#34D399';
        ctx.lineWidth = 3;
        ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
        ctx.beginPath();
        ctx.arc(0, 0, 36, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      ctx.restore();
    };

    const tick = (now) => {
      if (!lastTimeRef.current) lastTimeRef.current = now;
      const dt = Math.min(0.035, (now - lastTimeRef.current) / 1000);
      lastTimeRef.current = now;
      render(dt);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [finishRun, soundEnabled]);

  const shareScore = () => {
    const dist = summary?.distance || bestDistance;
    const text = `I just flew ${dist}m in Kuber Jetpack Dash on DHAN KUBER! Can you beat my score? Play free now: ${window.location.origin}/jetpack`;
    if (navigator.share) {
      navigator.share({ title: 'Kuber Jetpack Dash', text }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(text);
      pushToast('High score challenge copied — paste in WhatsApp or Reels!', 'gold');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-3 sm:px-4 py-5 space-y-4">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/25 bg-royal-surface/90 px-4 py-2.5">
        <div className="flex items-center gap-3">
          <Link
            to="/lobby"
            className="rounded-lg border border-royal-border bg-royal-obsidian p-1.5 text-gold-light hover:border-gold"
            aria-label="Back to lobby"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="font-display text-sm sm:text-base font-bold gold-text flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-gold" />
              {lang === 'hi' ? 'कुबेर जेटपैक डैश' : 'Kuber Jetpack Dash'}
            </h1>
            <p className="text-[10px] text-[#A89EB5]">
              Hold Space / Click / Touch to fly • Best: <strong className="text-gold-light">{bestDistance}m</strong>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="rounded-lg border border-gold/30 bg-royal-obsidian px-2.5 py-1 font-bold text-gold-light">
            {hud.distance}m
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-glow/35 bg-emerald-deep/60 px-2.5 py-1 font-bold text-emerald-glow">
            <Coins className="w-3.5 h-3.5" /> {hud.coins}
          </span>
          {hud.shield && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-glow bg-emerald-deep px-2 py-1 text-[10px] font-bold text-emerald-glow">
              <Shield className="w-3 h-3" /> Shield
            </span>
          )}
          {hud.magnet > 0 && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-[#C084FC] bg-imperial-purple px-2 py-1 text-[10px] font-bold text-[#E9D5FF]">
              <Magnet className="w-3 h-3" /> {hud.magnet}s
            </span>
          )}
          <button
            type="button"
            onClick={toggleSound}
            className="rounded-lg border border-royal-border bg-royal-obsidian p-1.5 text-gold-light hover:border-gold"
            aria-label="Toggle sound"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-[#8E849C]" />}
          </button>
        </div>
      </div>

      {/* Canvas Arena */}
      <div
        className="relative rounded-3xl border-[3px] border-gold/50 overflow-hidden shadow-gold select-none touch-none bg-royal-black"
        onMouseDown={() => setThrust(true)}
        onMouseUp={() => setThrust(false)}
        onMouseLeave={() => setThrust(false)}
        onTouchStart={(e) => {
          if (phase === 'playing') {
            e.preventDefault();
            setThrust(true);
          }
        }}
        onTouchEnd={() => setThrust(false)}
      >
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          className="w-full h-auto block"
        />

        {/* Zone badge during flight */}
        {phase === 'playing' && (
          <div className="pointer-events-none absolute top-3 left-4 rounded-full border border-gold/30 bg-royal-black/60 px-3 py-0.5 text-[10px] font-semibold text-gold-light backdrop-blur-sm">
            {hud.zone}
          </div>
        )}

        {/* IDLE START OVERLAY */}
        {phase === 'idle' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 backdrop-blur-[2px] p-4 text-center space-y-4">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-royal-black/80 px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-gold-light">
              <Sparkles className="w-3.5 h-3.5 text-gold" /> Instant 60fps Royal Arcade
            </div>
            <h2 className="font-display text-3xl sm:text-5xl font-extrabold gold-text">
              {lang === 'hi' ? 'कुबेर जेटपैक डैश' : 'Kuber Jetpack Dash'}
            </h2>
            <p className="max-w-md text-xs sm:text-sm text-[#E5DCEB]">
              Hold <strong>Tap / Click / Space</strong> to fire your royal jetpack. Dodge lasers & Agni rockets, grab Shahi Coins, Shields & Magnets!
            </p>

            {/* Jetpack Skin Selector */}
            <div className="flex flex-wrap justify-center gap-2">
              {JETPACK_SKINS.map((sk) => {
                const unlocked = sk.isUnlocked(user);
                const active = selectedSkinId === sk.id;
                return (
                  <button
                    key={sk.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!unlocked) {
                        pushToast(`Unlock "${sk.name}" in the Royal Cosmetic Shop (${sk.unlockHint})!`, 'gold');
                        return;
                      }
                      setSelectedSkinId(sk.id);
                    }}
                    className={`rounded-xl border px-3 py-1.5 text-[11px] font-semibold transition flex items-center gap-1.5 ${
                      active
                        ? 'border-gold bg-gold/25 text-gold-light'
                        : unlocked
                          ? 'border-white/25 bg-royal-black/75 text-[#E5DCEB] hover:border-gold/60'
                          : 'border-white/10 bg-royal-black/50 text-[#8E849C]'
                    }`}
                  >
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: sk.body }} />
                    {sk.name}
                    {!unlocked && <Crown className="w-3 h-3 text-gold/60" />}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                startGame();
              }}
              className="btn-gold px-9 py-3.5 text-base shadow-gold-lg"
            >
              <Play className="w-5 h-5 fill-current" /> Tap to Fly
            </button>
          </div>
        )}

        {/* REVIVING PREVIEW OVERLAY */}
        {phase === 'reviving' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm p-6 text-center space-y-3">
            <PlayCircle className="w-12 h-12 text-emerald-glow animate-pulse" />
            <div className="font-display text-2xl font-bold gold-text">
              Sponsor Revive Preview ({reviveCountdown}s)
            </div>
            <p className="text-xs text-[#CFC6DA] max-w-sm">
              In production, this connects to Google AdSense H5 Games Ads or AdMob Rewarded Video to revive with a 2.4s Shield!
            </p>
          </div>
        )}

        {/* GAME OVER OVERLAY */}
        {phase === 'gameover' && summary && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div className="royal-card max-w-md w-full p-5 sm:p-6 text-center space-y-4 border-gold/50">
              <Trophy className={`w-10 h-10 mx-auto ${summary.isNewBest ? 'text-gold' : 'text-[#A89EB5]'}`} />
              <div>
                <h2 className="font-display text-2xl font-bold gold-text">
                  {summary.isNewBest ? 'New High Score!' : 'Flight Complete'}
                </h2>
                <p className="text-xs text-[#BEB5CA] mt-1">
                  {summary.distance}m flown • {summary.coins} coins collected
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl border border-gold/25 bg-royal-obsidian p-2.5">
                  <div className="font-display text-lg font-bold text-gold-light">{summary.distance}m</div>
                  <div className="text-[10px] text-[#A89EB5]">Distance</div>
                </div>
                <div className="rounded-xl border border-emerald-glow/25 bg-royal-obsidian p-2.5">
                  <div className="font-display text-lg font-bold text-emerald-glow">+{summary.pointsEarned}</div>
                  <div className="text-[10px] text-[#A89EB5]">Free Pts</div>
                </div>
                <div className="rounded-xl border border-imperial-accent/30 bg-royal-obsidian p-2.5">
                  <div className="font-display text-lg font-bold text-[#D8B4FE]">+{summary.xpEarned}</div>
                  <div className="text-[10px] text-[#A89EB5]">XP</div>
                </div>
              </div>

              <div className="flex flex-wrap justify-center gap-2">
                {summary.canRevive && (
                  <button
                    type="button"
                    onClick={triggerRevivePreview}
                    className="btn-emerald px-4 py-2 text-xs"
                  >
                    <PlayCircle className="w-4 h-4" /> Revive (1× Ad)
                  </button>
                )}
                <button type="button" onClick={startGame} className="btn-gold px-5 py-2 text-xs">
                  <RotateCcw className="w-4 h-4" /> Fly Again
                </button>
                <button type="button" onClick={shareScore} className="btn-ghost-gold px-4 py-2 text-xs">
                  <Share2 className="w-4 h-4" /> Share
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Quick switch to Game #1 (Rummy) + Post-run AdSense slot */}
      <div className="grid md:grid-cols-12 gap-4 items-center">
        <div className="md:col-span-5 royal-card p-4 flex items-center justify-between gap-3 border-emerald-glow/25">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-glow">
              Game #1 • Strategy Card Classic
            </div>
            <div className="font-display text-sm font-bold text-[#F5EFE0]">
              13-Card Indian Rummy
            </div>
          </div>
          <Link to="/lobby" className="btn-ghost-gold text-xs px-3.5 py-2 shrink-0">
            Play Rummy
          </Link>
        </div>
        <div className="md:col-span-7">
          <AdBanner slot={AD_SLOTS.postMatch} compact />
        </div>
      </div>
    </div>
  );
}
