import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Play,
  RotateCcw,
  ArrowLeft,
  Crosshair,
  Trophy,
  Volume2,
  VolumeX,
  Users,
  Shield,
  Heart,
  Share2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { playCardSound } from '../lib/sounds';
import { AdBanner } from '../components/AdBanner';
import { AD_SLOTS } from '../lib/monetization';

const VIEW_W = 960;
const VIEW_H = 540;
const WORLD = 1500;
const TOTAL_HEROES = 12;

const WEAPONS = {
  blaster: { name: 'Kuber Pistol', color: '#F5DA8A', damage: 20, cooldown: 0.28, speed: 690, pellets: 1, spread: 0.04, life: 0.9 },
  rapid: { name: 'Shahi SMG', color: '#34D399', damage: 15, cooldown: 0.13, speed: 720, pellets: 1, spread: 0.09, life: 0.85 },
  shotgun: { name: 'Thunder Spread', color: '#F97316', damage: 14, cooldown: 0.62, speed: 600, pellets: 5, spread: 0.34, life: 0.52 },
  sniper: { name: 'Agni Lance', color: '#C084FC', damage: 54, cooldown: 0.82, speed: 1020, pellets: 1, spread: 0.01, life: 1.25 },
};

const BOT_NAMES = [
  'Vikram', 'Padmavati', 'Aryaman', 'Kabir', 'Meera', 'Arjun',
  'Rohan', 'Ananya', 'Devraj', 'Kaveri', 'Surya',
];

function createWalls() {
  const walls = [];
  const layout = [
    [320, 290, 140, 32], [1040, 290, 140, 32],
    [320, 1180, 140, 32], [1040, 1180, 140, 32],
    [680, 420, 140, 28], [680, 1050, 140, 28],
    [430, 650, 32, 190], [1038, 650, 32, 190],
    [695, 695, 110, 110], // central royal monument pillar
    [180, 720, 110, 32], [1210, 720, 110, 32],
  ];
  for (const [x, y, w, h] of layout) walls.push({ x, y, w, h });
  return walls;
}

function hitsWall(x, y, r, walls) {
  for (const w of walls) {
    const cx = Math.max(w.x, Math.min(x, w.x + w.w));
    const cy = Math.max(w.y, Math.min(y, w.y + w.h));
    if (Math.hypot(x - cx, y - cy) < r) return true;
  }
  return false;
}

function createLoot(walls) {
  const types = ['rapid', 'shotgun', 'sniper', 'medkit', 'shield', 'speed'];
  const items = [];
  for (let i = 0; i < 24; i++) {
    let x = 140 + Math.random() * (WORLD - 280);
    let y = 140 + Math.random() * (WORLD - 280);
    let tries = 0;
    while (hitsWall(x, y, 22, walls) && tries < 20) {
      x = 140 + Math.random() * (WORLD - 280);
      y = 140 + Math.random() * (WORLD - 280);
      tries++;
    }
    const type = types[i % types.length];
    items.push({ id: `lt_${i}`, x, y, type, taken: false });
  }
  return items;
}

function createMatchState(playerName) {
  const walls = createWalls();
  const heroes = [];
  for (let i = 0; i < TOTAL_HEROES; i++) {
    const angle = (Math.PI * 2 * i) / TOTAL_HEROES;
    const rad = 540 + (i % 2) * 50;
    let x = WORLD / 2 + Math.cos(angle) * rad;
    let y = WORLD / 2 + Math.sin(angle) * rad;
    if (hitsWall(x, y, 22, walls)) {
      x = WORLD / 2 + Math.cos(angle) * 420;
      y = WORLD / 2 + Math.sin(angle) * 420;
    }
    heroes.push({
      id: i === 0 ? 'player' : `bot_${i}`,
      name: i === 0 ? playerName : BOT_NAMES[i - 1],
      isPlayer: i === 0,
      x,
      y,
      r: 17,
      angle: angle + Math.PI,
      hp: 100,
      maxHp: 100,
      shield: i === 0 ? 25 : 15,
      maxShield: 100,
      speedBoost: 0,
      weapon: 'blaster',
      cooldown: 0,
      alive: true,
      kills: 0,
      color: i === 0 ? '#D4AF37' : ['#10B981', '#A855F7', '#EF4444', '#38BDF8', '#F59E0B'][i % 5],
      aiTimer: Math.random() * 1.5,
      aiStrafe: Math.random() < 0.5 ? 1 : -1,
    });
  }

  return {
    running: false,
    over: false,
    time: 0,
    walls,
    heroes,
    bullets: [],
    loot: createLoot(walls),
    particles: [],
    zone: {
      cx: WORLD / 2 + (Math.random() - 0.5) * 140,
      cy: WORLD / 2 + (Math.random() - 0.5) * 140,
      radius: 980,
      targetRadius: 110,
      shrinkRate: 9.5,
    },
    killFeed: [],
    autoFire: false,
    pointer: { x: VIEW_W / 2 + 120, y: VIEW_H / 2, down: false },
  };
}

export function BattleZonePage() {
  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const stateRef = useRef(createMatchState('You'));
  const rafRef = useRef(null);
  const lastRef = useRef(0);

  const { user } = useAuth();
  const { soundEnabled, toggleSound, recordArcadeReward, pushToast } = useStore();
  const { lang } = useLanguage();

  const [phase, setPhase] = useState('idle'); // 'idle' | 'playing' | 'over'
  const [hud, setHud] = useState({ hp: 100, shield: 25, alive: TOTAL_HEROES, kills: 0, weapon: 'Kuber Pistol', zoneR: 980, feed: [] });
  const [result, setResult] = useState(null);

  const playerName = user?.displayName || 'Royal Hero';

  const startMatch = useCallback(() => {
    const s = createMatchState(playerName);
    s.running = true;
    stateRef.current = s;
    setResult(null);
    setPhase('playing');
    playCardSound('powerup', soundEnabled);
  }, [playerName, soundEnabled]);

  const finishMatch = useCallback(
    (won, rank, kills) => {
      const s = stateRef.current;
      if (s.over) return;
      s.running = false;
      s.over = true;
      playCardSound(won ? 'win' : 'crash', soundEnabled);

      const pts = won ? 300 + kills * 25 : Math.max(20, (TOTAL_HEROES - rank) * 18 + kills * 20);
      const xp = won ? 200 + kills * 20 : 40 + kills * 15;
      const rw = recordArcadeReward({
        gameId: 'battle_zone',
        gameName: 'Kuber Battle Zone',
        points: pts,
        xp,
        summaryText: won
          ? `Royal Victory in Battle Zone (${kills} KOs)`
          : `Battle Zone Rank #${rank} (${kills} KOs)`,
      });
      setResult({ won, rank, kills, pointsEarned: rw.pointsEarned, xpEarned: rw.xpEarned });
      setPhase('over');
    },
    [recordArcadeReward, soundEnabled]
  );

  // Keyboard controls
  useEffect(() => {
    const onDown = (e) => {
      keysRef.current[e.code] = true;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) && phase === 'playing') {
        e.preventDefault();
      }
    };
    const onUp = (e) => {
      keysRef.current[e.code] = false;
    };
    window.addEventListener('keydown', onDown, { passive: false });
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [phase]);

  // Main 60fps loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let hudTimer = 0;

    const addBurst = (s, x, y, color, count = 8) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 60 + Math.random() * 160;
        s.particles.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 0.3 + Math.random() * 0.2, maxLife: 0.5, color, r: 3 + Math.random() * 3 });
      }
    };

    const fireWeapon = (s, shooter, angle) => {
      const w = WEAPONS[shooter.weapon] || WEAPONS.blaster;
      shooter.cooldown = w.cooldown;
      for (let i = 0; i < w.pellets; i++) {
        const jitter = (Math.random() - 0.5) * w.spread;
        const a = angle + jitter;
        s.bullets.push({
          x: shooter.x + Math.cos(a) * (shooter.r + 6),
          y: shooter.y + Math.sin(a) * (shooter.r + 6),
          vx: Math.cos(a) * w.speed,
          vy: Math.sin(a) * w.speed,
          damage: w.damage,
          ownerId: shooter.id,
          color: w.color,
          life: w.life,
          r: shooter.weapon === 'sniper' ? 5 : 4,
        });
      }
      if (shooter.isPlayer) playCardSound('flip', soundEnabled);
    };

    const damageHero = (s, victim, dmg, attackerId) => {
      if (!victim.alive) return;
      let rem = dmg;
      if (victim.shield > 0) {
        const absorbed = Math.min(victim.shield, rem);
        victim.shield -= absorbed;
        rem -= absorbed;
      }
      victim.hp -= rem;
      if (victim.hp <= 0) {
        victim.hp = 0;
        victim.alive = false;
        addBurst(s, victim.x, victim.y, victim.color, 18);
        const killer = s.heroes.find((h) => h.id === attackerId);
        if (killer) killer.kills += 1;
        s.killFeed.unshift(
          killer ? `${killer.name} KO'd ${victim.name}` : `${victim.name} fell to the Storm`
        );
        s.killFeed = s.killFeed.slice(0, 3);
        const aliveNow = s.heroes.filter((h) => h.alive);
        if (victim.isPlayer) {
          finishMatch(false, aliveNow.length + 1, victim.kills);
        } else if (aliveNow.length === 1 && aliveNow[0].isPlayer) {
          finishMatch(true, 1, aliveNow[0].kills);
        }
      }
    };

    const update = (dt) => {
      const s = stateRef.current;
      s.time += dt;
      if (!s.running) return;

      // Shrink Golden Storm Zone
      if (s.zone.radius > s.zone.targetRadius) {
        s.zone.radius = Math.max(s.zone.targetRadius, s.zone.radius - s.zone.shrinkRate * dt);
      }

      const player = s.heroes[0];

      // Move Player
      if (player.alive) {
        let mx = 0, my = 0;
        const k = keysRef.current;
        if (k.KeyW || k.ArrowUp) my -= 1;
        if (k.KeyS || k.ArrowDown) my += 1;
        if (k.KeyA || k.ArrowLeft) mx -= 1;
        if (k.KeyD || k.ArrowRight) mx += 1;
        const mag = Math.hypot(mx, my);
        if (mag > 0) {
          const spd = (player.speedBoost > 0 ? 310 : 235) * dt;
          const nx = Math.max(30, Math.min(WORLD - 30, player.x + (mx / mag) * spd));
          const ny = Math.max(30, Math.min(WORLD - 30, player.y + (my / mag) * spd));
          if (!hitsWall(nx, player.y, player.r, s.walls)) player.x = nx;
          if (!hitsWall(player.x, ny, player.r, s.walls)) player.y = ny;
        }
        if (player.speedBoost > 0) player.speedBoost -= dt;

        // Aim toward cursor
        const camX = Math.max(0, Math.min(WORLD - VIEW_W, player.x - VIEW_W / 2));
        const camY = Math.max(0, Math.min(WORLD - VIEW_H, player.y - VIEW_H / 2));
        const worldMx = camX + s.pointer.x;
        const worldMy = camY + s.pointer.y;
        player.angle = Math.atan2(worldMy - player.y, worldMx - player.x);

        if (player.cooldown > 0) player.cooldown -= dt;
        if ((s.pointer.down || k.Space) && player.cooldown <= 0) {
          fireWeapon(s, player, player.angle);
        }
      }

      // Smart AI Bots
      for (const h of s.heroes) {
        if (!h.alive || h.isPlayer) continue;
        if (h.cooldown > 0) h.cooldown -= dt;
        if (h.speedBoost > 0) h.speedBoost -= dt;
        h.aiTimer -= dt;
        if (h.aiTimer <= 0) {
          h.aiTimer = 0.8 + Math.random() * 1.4;
          h.aiStrafe = Math.random() < 0.5 ? 1 : -1;
        }

        // Find nearest enemy
        let nearest = null;
        let nearDist = Infinity;
        for (const o of s.heroes) {
          if (!o.alive || o.id === h.id) continue;
          const d = Math.hypot(o.x - h.x, o.y - h.y);
          if (d < nearDist) {
            nearDist = d;
            nearest = o;
          }
        }

        // Move toward safe zone if outside
        const distZone = Math.hypot(h.x - s.zone.cx, h.y - s.zone.cy);
        let vx = 0, vy = 0;
        if (distZone > s.zone.radius - 70) {
          const za = Math.atan2(s.zone.cy - h.y, s.zone.cx - h.x);
          vx = Math.cos(za);
          vy = Math.sin(za);
        } else if (nearest && nearDist < 420) {
          const ea = Math.atan2(nearest.y - h.y, nearest.x - h.x);
          h.angle = ea;
          const strafe = ea + (Math.PI / 2) * h.aiStrafe;
          vx = Math.cos(strafe) * 0.75 + (nearDist > 210 ? Math.cos(ea) * 0.45 : -Math.cos(ea) * 0.35);
          vy = Math.sin(strafe) * 0.75 + (nearDist > 210 ? Math.sin(ea) * 0.45 : -Math.sin(ea) * 0.35);
          if (h.cooldown <= 0 && Math.random() < 0.45) {
            fireWeapon(s, h, ea + (Math.random() - 0.5) * 0.16);
          }
        } else if (nearest) {
          const ea = Math.atan2(nearest.y - h.y, nearest.x - h.x);
          vx = Math.cos(ea) * 0.8;
          vy = Math.sin(ea) * 0.8;
          h.angle = ea;
        }

        const mag = Math.hypot(vx, vy) || 1;
        const spd = 150 * dt;
        const nx = Math.max(30, Math.min(WORLD - 30, h.x + (vx / mag) * spd));
        const ny = Math.max(30, Math.min(WORLD - 30, h.y + (vy / mag) * spd));
        if (!hitsWall(nx, h.y, h.r, s.walls)) h.x = nx;
        if (!hitsWall(h.x, ny, h.r, s.walls)) h.y = ny;
      }

      // Storm damage & Loot pickup
      for (const h of s.heroes) {
        if (!h.alive) continue;
        if (Math.hypot(h.x - s.zone.cx, h.y - s.zone.cy) > s.zone.radius) {
          damageHero(s, h, 8 * dt, 'storm');
        }
        for (const lt of s.loot) {
          if (lt.taken) continue;
          if (Math.hypot(h.x - lt.x, h.y - lt.y) < h.r + 18) {
            lt.taken = true;
            if (lt.type === 'medkit') h.hp = Math.min(h.maxHp, h.hp + 45);
            else if (lt.type === 'shield') h.shield = Math.min(h.maxShield, h.shield + 45);
            else if (lt.type === 'speed') h.speedBoost = 8;
            else h.weapon = lt.type;
            addBurst(s, lt.x, lt.y, '#F5DA8A', 8);
            if (h.isPlayer) playCardSound('coin', soundEnabled);
          }
        }
      }

      // Bullets
      for (const b of s.bullets) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.life -= dt;
        if (b.x < 0 || b.x > WORLD || b.y < 0 || b.y > WORLD || hitsWall(b.x, b.y, b.r, s.walls)) {
          addBurst(s, b.x, b.y, b.color, 4);
          b.life = 0;
          continue;
        }
        for (const h of s.heroes) {
          if (!h.alive || h.id === b.ownerId) continue;
          if (Math.hypot(h.x - b.x, h.y - b.y) < h.r + b.r) {
            addBurst(s, b.x, b.y, b.color, 6);
            damageHero(s, h, b.damage, b.ownerId);
            b.life = 0;
            break;
          }
        }
      }
      s.bullets = s.bullets.filter((b) => b.life > 0);

      // Particles
      for (const pt of s.particles) {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
      }
      s.particles = s.particles.filter((pt) => pt.life > 0);

      hudTimer += dt;
      if (hudTimer > 0.12) {
        hudTimer = 0;
        const aliveCount = s.heroes.filter((h) => h.alive).length;
        setHud({
          hp: Math.ceil(player.hp),
          shield: Math.ceil(player.shield),
          alive: aliveCount,
          kills: player.kills,
          weapon: (WEAPONS[player.weapon] || WEAPONS.blaster).name,
          zoneR: Math.round(s.zone.radius),
          feed: [...s.killFeed],
        });
      }
    };

    const draw = () => {
      const s = stateRef.current;
      const focus = s.heroes[0].alive ? s.heroes[0] : s.heroes.find((h) => h.alive) || s.heroes[0];
      const camX = Math.max(0, Math.min(WORLD - VIEW_W, focus.x - VIEW_W / 2));
      const camY = Math.max(0, Math.min(WORLD - VIEW_H, focus.y - VIEW_H / 2));

      ctx.save();
      // Royal Emerald Courtyard Floor
      ctx.fillStyle = '#0B3529';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);

      ctx.translate(-camX, -camY);

      // Subtle marble grid
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.12)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= WORLD; x += 64) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, WORLD); ctx.stroke();
      }
      for (let y = 0; y <= WORLD; y += 64) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WORLD, y); ctx.stroke();
      }

      // Loot Crates
      for (const lt of s.loot) {
        if (lt.taken) continue;
        ctx.save();
        ctx.translate(lt.x, lt.y + Math.sin(s.time * 4 + lt.x) * 2);
        const col =
          lt.type === 'medkit' ? '#EF4444'
            : lt.type === 'shield' ? '#38BDF8'
              : lt.type === 'speed' ? '#FBBF24'
                : (WEAPONS[lt.type]?.color || '#D4AF37');
        ctx.fillStyle = '#181224';
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.5;
        ctx.fillRect(-13, -13, 26, 26);
        ctx.strokeRect(-13, -13, 26, 26);
        ctx.fillStyle = col;
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const sym = lt.type === 'medkit' ? '+' : lt.type === 'shield' ? 'S' : lt.type === 'speed' ? '»' : '★';
        ctx.fillText(sym, 0, 1);
        ctx.restore();
      }

      // Palace Cover Walls
      for (const w of s.walls) {
        ctx.fillStyle = '#1B1426';
        ctx.fillRect(w.x, w.y, w.w, w.h);
        ctx.strokeStyle = '#D4AF37';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(w.x, w.y, w.w, w.h);
      }

      // Golden Storm Zone Ring (outside shaded crimson/purple)
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, WORLD, WORLD);
      ctx.arc(s.zone.cx, s.zone.cy, s.zone.radius, 0, Math.PI * 2, true);
      ctx.fillStyle = 'rgba(126, 34, 206, 0.28)';
      ctx.fill();
      ctx.strokeStyle = '#F5DA8A';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(s.zone.cx, s.zone.cy, s.zone.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Bullets
      for (const b of s.bullets) {
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Heroes
      for (const h of s.heroes) {
        if (!h.alive) continue;
        ctx.save();
        ctx.translate(h.x, h.y);
        // Aim barrel
        ctx.save();
        ctx.rotate(h.angle);
        ctx.fillStyle = '#27272A';
        ctx.fillRect(8, -4, 18, 8);
        ctx.fillStyle = WEAPONS[h.weapon]?.color || '#D4AF37';
        ctx.fillRect(18, -3, 8, 6);
        ctx.restore();

        // Shield halo
        if (h.shield > 0) {
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, h.r + 5, 0, Math.PI * 2);
          ctx.stroke();
        }
        // Body
        ctx.fillStyle = h.color;
        ctx.strokeStyle = h.isPlayer ? '#FFFBEB' : '#070709';
        ctx.lineWidth = h.isPlayer ? 3 : 2;
        ctx.beginPath();
        ctx.arc(0, 0, h.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Name & HP bar
        ctx.fillStyle = '#070709';
        ctx.fillRect(-18, -h.r - 12, 36, 5);
        ctx.fillStyle = h.isPlayer ? '#34D399' : '#EF4444';
        ctx.fillRect(-18, -h.r - 12, 36 * (h.hp / h.maxHp), 5);
        ctx.fillStyle = h.isPlayer ? '#FDE68A' : '#E5DCEB';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(h.name, 0, -h.r - 16);
        ctx.restore();
      }

      // Particles
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      // Minimap (top-right corner)
      const mm = 112;
      const mx = VIEW_W - mm - 14;
      const my = 14;
      ctx.save();
      ctx.fillStyle = 'rgba(7, 7, 9, 0.78)';
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.6)';
      ctx.lineWidth = 2;
      ctx.fillRect(mx, my, mm, mm);
      ctx.strokeRect(mx, my, mm, mm);
      const scale = mm / WORLD;
      // Zone on minimap
      ctx.strokeStyle = '#F5DA8A';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(mx + s.zone.cx * scale, my + s.zone.cy * scale, s.zone.radius * scale, 0, Math.PI * 2);
      ctx.stroke();
      // Player dot
      for (const h of s.heroes) {
        if (!h.alive) continue;
        ctx.fillStyle = h.isPlayer ? '#FDE68A' : '#EF4444';
        ctx.beginPath();
        ctx.arc(mx + h.x * scale, my + h.y * scale, h.isPlayer ? 3.5 : 2, 0, Math.PI * 2);
        ctx.fill();
      }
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
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [finishMatch, soundEnabled]);

  const handlePointerMove = (e) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    stateRef.current.pointer.x = ((e.clientX - rect.left) / rect.width) * VIEW_W;
    stateRef.current.pointer.y = ((e.clientY - rect.top) / rect.height) * VIEW_H;
  };

  return (
    <div className="mx-auto max-w-6xl px-3 sm:px-4 py-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-gold/25 bg-royal-surface/90 px-4 py-2.5">
        <div className="flex items-center gap-3">
          <Link to="/games" className="rounded-lg border border-royal-border bg-royal-obsidian p-1.5 text-gold-light hover:border-gold">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="font-display text-sm sm:text-base font-bold gold-text flex items-center gap-1.5">
              <Crosshair className="w-4 h-4 text-red-400" />
              {lang === 'hi' ? 'कुबेर बैटल ज़ोन (मिनी रॉयल)' : 'Kuber Battle Zone — Mini Royale'}
            </h1>
            <p className="text-[10px] text-[#A89EB5]">WASD/Arrows to move • Aim & Hold Click/Space to fire • Stay inside the Golden Ring!</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 rounded-lg border border-red-400/35 bg-red-950/60 px-2.5 py-1 font-bold text-red-200">
            <Users className="w-3.5 h-3.5" /> {hud.alive} Alive
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-glow/35 bg-emerald-deep/60 px-2.5 py-1 font-bold text-emerald-glow">
            <Heart className="w-3.5 h-3.5" /> {hud.hp}
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg border border-sky-400/35 bg-sky-950/60 px-2.5 py-1 font-bold text-sky-200">
            <Shield className="w-3.5 h-3.5" /> {hud.shield}
          </span>
          <span className="rounded-lg border border-gold/30 bg-royal-obsidian px-2.5 py-1 font-bold text-gold-light">
            {hud.kills} KOs
          </span>
          <button type="button" onClick={toggleSound} className="rounded-lg border border-royal-border bg-royal-obsidian p-1.5 text-gold-light">
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <div className="relative rounded-3xl border-[3px] border-gold/50 overflow-hidden shadow-gold bg-royal-black select-none">
        <canvas
          ref={canvasRef}
          width={VIEW_W}
          height={VIEW_H}
          onMouseMove={handlePointerMove}
          onMouseDown={() => (stateRef.current.pointer.down = true)}
          onMouseUp={() => (stateRef.current.pointer.down = false)}
          onMouseLeave={() => (stateRef.current.pointer.down = false)}
          className="w-full h-auto block cursor-crosshair"
        />

        {/* Kill Feed & Active Weapon HUD */}
        {phase === 'playing' && (
          <>
            <div className="pointer-events-none absolute top-3 left-3 space-y-1">
              {hud.feed.map((msg, i) => (
                <div key={i} className="rounded-lg bg-royal-black/75 border border-gold/25 px-2.5 py-1 text-[10px] font-semibold text-gold-light">
                  {msg}
                </div>
              ))}
            </div>
            <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-royal-black/80 border border-gold/35 px-3 py-1.5 text-[11px] font-bold text-gold-light">
              Equipped: {hud.weapon} • Zone: {hud.zoneR}m
            </div>
          </>
        )}

        {/* IDLE */}
        {phase === 'idle' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-[2px] p-4 text-center space-y-4">
            <span className="rounded-full border border-red-400/40 bg-red-950/70 px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-red-200">
              12-Hero Survival • Shrinking Storm Zone
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-extrabold gold-text">
              Kuber Battle Zone
            </h2>
            <p className="max-w-md text-xs sm:text-sm text-[#E5DCEB]">
              Drop into the Royal Emerald Courtyard! Loot <strong>SMGs, Shotguns, Agni Snipers, Shields & Medkits</strong>. Outlast 11 rivals inside the shrinking Golden Ring!
            </p>
            <button type="button" onClick={startMatch} className="btn-gold px-9 py-3.5 text-base shadow-gold-lg">
              <Play className="w-5 h-5 fill-current" /> Drop Into Arena
            </button>
          </div>
        )}

        {/* RESULT */}
        {phase === 'over' && result && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/78 backdrop-blur-sm p-4">
            <div className="royal-card max-w-md w-full p-6 text-center space-y-4 border-gold/50">
              <Trophy className={`w-12 h-12 mx-auto ${result.won ? 'text-gold' : 'text-[#A89EB5]'}`} />
              <div>
                <h2 className="font-display text-2xl font-bold gold-text">
                  {result.won ? 'ROYAL VICTORY! #1' : `Eliminated — Rank #${result.rank}`}
                </h2>
                <p className="text-xs text-[#BEB5CA] mt-1">{result.kills} KOs achieved in the courtyard</p>
              </div>
              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="rounded-xl border border-emerald-glow/30 bg-royal-obsidian p-3">
                  <div className="font-display text-xl font-bold text-emerald-glow">+{result.pointsEarned}</div>
                  <div className="text-[10px] text-[#A89EB5]">Free Virtual Pts</div>
                </div>
                <div className="rounded-xl border border-imperial-accent/35 bg-royal-obsidian p-3">
                  <div className="font-display text-xl font-bold text-[#D8B4FE]">+{result.xpEarned}</div>
                  <div className="text-[10px] text-[#A89EB5]">XP Earned</div>
                </div>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                <button type="button" onClick={startMatch} className="btn-gold px-6 py-2.5 text-xs">
                  <RotateCcw className="w-4 h-4" /> Play Again
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const txt = `Rank #${result.rank} with ${result.kills} KOs in Kuber Battle Zone! Play free: ${window.location.origin}/battle-zone`;
                    navigator.clipboard?.writeText(txt);
                    pushToast('Challenge copied — share with friends!', 'gold');
                  }}
                  className="btn-ghost-gold px-4 py-2.5 text-xs"
                >
                  <Share2 className="w-4 h-4" /> Share
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Touch Controls Hint */}
      <div className="flex sm:hidden justify-center gap-3 text-[11px] text-[#A89EB5]">
        <span>Best experienced with keyboard/mouse or landscape phone view.</span>
      </div>

      <AdBanner slot={AD_SLOTS.postMatch} compact />
    </div>
  );
}
