import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, RotateCcw, Undo2, Trophy, Grid3x3, Sparkles } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { playCardSound } from '../lib/sounds';
import { AdBanner } from '../components/AdBanner';
import { AD_SLOTS } from '../lib/monetization';

const BEST_KEY = 'dkr_2048_best_v1';

const TILE_STYLES = {
  0: 'bg-royal-obsidian/80 text-transparent border-royal-border/50',
  2: 'bg-[#1C1626] text-[#F5EFE0] border-gold/25',
  4: 'bg-[#281E38] text-[#F8E5A7] border-gold/35',
  8: 'bg-[#0A4D38] text-[#ECFDF5] border-emerald-glow/50',
  16: 'bg-[#117A58] text-[#FFFFFF] border-emerald-glow',
  32: 'bg-[#4C1D95] text-[#F3E8FF] border-[#C084FC]',
  64: 'bg-[#6D28D9] text-[#FFFFFF] border-[#E9D5FF]',
  128: 'bg-[#9A7618] text-[#FFFBEB] border-gold-light',
  256: 'bg-[#B8860B] text-[#FFFBEB] border-gold-light shadow-gold',
  512: 'bg-[#D4AF37] text-royal-black border-[#FFFBEB] shadow-gold',
  1024: 'bg-gradient-to-br from-[#F5DA8A] to-[#B8860B] text-royal-black border-white shadow-gold-lg',
  2048: 'bg-gradient-to-br from-[#FEF08A] via-[#D4AF37] to-[#10B981] text-royal-black border-white shadow-gold-lg',
};

function addRandomTile(grid) {
  const empty = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) if (grid[r][c] === 0) empty.push([r, c]);
  }
  if (!empty.length) return grid;
  const [r, c] = empty[Math.floor(Math.random() * empty.length)];
  const next = grid.map((row) => [...row]);
  next[r][c] = Math.random() < 0.88 ? 2 : 4;
  return next;
}

function createInitialGrid() {
  let g = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
  g = addRandomTile(g);
  g = addRandomTile(g);
  return g;
}

function slideRowLeft(row) {
  const nonZero = row.filter((v) => v !== 0);
  const out = [];
  let gained = 0;
  for (let i = 0; i < nonZero.length; i++) {
    if (i < nonZero.length - 1 && nonZero[i] === nonZero[i + 1]) {
      const merged = nonZero[i] * 2;
      out.push(merged);
      gained += merged;
      i++;
    } else {
      out.push(nonZero[i]);
    }
  }
  while (out.length < 4) out.push(0);
  return { row: out, gained };
}

function rotateCW(g) {
  return g[0].map((_, c) => g.map((row) => row[c]).reverse());
}

function moveGrid(grid, dir) {
  // Rotate so every direction becomes 'left'
  const turns = dir === 'left' ? 0 : dir === 'down' ? 1 : dir === 'right' ? 2 : 3;
  let work = grid.map((r) => [...r]);
  for (let i = 0; i < turns; i++) work = rotateCW(work);

  let totalGain = 0;
  const moved = work.map((row) => {
    const res = slideRowLeft(row);
    totalGain += res.gained;
    return res.row;
  });

  const back = (4 - turns) % 4;
  let final = moved;
  for (let i = 0; i < back; i++) final = rotateCW(final);

  const changed = JSON.stringify(final) !== JSON.stringify(grid);
  return { grid: changed ? addRandomTile(final) : grid, gained: totalGain, changed };
}

function hasMovesLeft(grid) {
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (grid[r][c] === 0) return true;
      if (c < 3 && grid[r][c] === grid[r][c + 1]) return true;
      if (r < 3 && grid[r][c] === grid[r + 1][c]) return true;
    }
  }
  return false;
}

export function Kuber2048Page() {
  const { soundEnabled, recordArcadeReward } = useStore();
  const { lang } = useLanguage();
  const touchRef = useRef(null);

  const [grid, setGrid] = useState(createInitialGrid);
  const [prevState, setPrevState] = useState(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => Number(localStorage.getItem(BEST_KEY) || 0));
  const [over, setOver] = useState(false);
  const [won2048, setWon2048] = useState(false);
  const [reward, setReward] = useState(null);

  const doMove = useCallback(
    (dir) => {
      if (over) return;
      const res = moveGrid(grid, dir);
      if (!res.changed) return;

      setPrevState({ grid, score });
      const nextScore = score + res.gained;
      setGrid(res.grid);
      setScore(nextScore);
      if (nextScore > best) {
        setBest(nextScore);
        localStorage.setItem(BEST_KEY, String(nextScore));
      }
      playCardSound(res.gained > 0 ? 'coin' : 'flip', soundEnabled);

      if (!won2048 && res.grid.flat().includes(2048)) {
        setWon2048(true);
        playCardSound('win', soundEnabled);
        recordArcadeReward({ gameId: 'kuber_2048', gameName: 'Kuber 2048 Gold', points: 400, xp: 220, summaryText: 'Forged the 2048 Royal Crown!' });
      }
      if (!hasMovesLeft(res.grid)) {
        setOver(true);
        const pts = Math.min(350, Math.max(20, Math.round(nextScore / 20)));
        const rw = recordArcadeReward({
          gameId: 'kuber_2048',
          gameName: 'Kuber 2048 Gold',
          points: pts,
          xp: Math.max(20, Math.round(nextScore / 30)),
          summaryText: `Kuber 2048 Gold — Score ${nextScore}`,
        });
        setReward(rw);
      }
    },
    [grid, score, best, over, won2048, recordArcadeReward, soundEnabled]
  );

  useEffect(() => {
    const onKey = (e) => {
      const map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down' };
      if (map[e.code]) {
        e.preventDefault();
        doMove(map[e.code]);
      }
    };
    window.addEventListener('keydown', onKey, { passive: false });
    return () => window.removeEventListener('keydown', onKey);
  }, [doMove]);

  const onTouchStart = (e) => {
    const t = e.touches[0];
    touchRef.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e) => {
    if (!touchRef.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchRef.current.x;
    const dy = t.clientY - touchRef.current.y;
    touchRef.current = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 28) return;
    if (Math.abs(dx) > Math.abs(dy)) doMove(dx > 0 ? 'right' : 'left');
    else doMove(dy > 0 ? 'down' : 'up');
  };

  const reset = () => {
    setGrid(createInitialGrid());
    setPrevState(null);
    setScore(0);
    setOver(false);
    setWon2048(false);
    setReward(null);
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/25 bg-royal-surface/90 px-4 py-3">
        <div className="flex items-center gap-3">
          <Link to="/games" className="rounded-lg border border-royal-border bg-royal-obsidian p-1.5 text-gold-light hover:border-gold">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="font-display text-base font-bold gold-text flex items-center gap-1.5">
              <Grid3x3 className="w-4 h-4 text-gold" />
              {lang === 'hi' ? 'कुबेर 2048 गोल्ड' : 'Kuber 2048 Gold'}
            </h1>
            <p className="text-[10px] text-[#A89EB5]">Arrow keys / WASD / Swipe to merge royal tiles</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <div className="rounded-lg border border-gold/30 bg-royal-obsidian px-3 py-1 text-center">
            <div className="text-[9px] text-[#A89EB5] uppercase">Score</div>
            <div className="font-bold text-gold-light">{score}</div>
          </div>
          <div className="rounded-lg border border-emerald-glow/30 bg-emerald-deep/60 px-3 py-1 text-center">
            <div className="text-[9px] text-emerald-glow/80 uppercase">Best</div>
            <div className="font-bold text-emerald-glow">{best}</div>
          </div>
        </div>
      </div>

      <div
        className="relative mx-auto max-w-[440px] aspect-square rounded-3xl border-[3px] border-gold/45 bg-royal-surface p-3 shadow-gold grid grid-cols-4 gap-2.5 select-none touch-none"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {grid.flat().map((val, i) => (
          <div
            key={i}
            className={`rounded-2xl border flex items-center justify-center font-display font-extrabold transition-all duration-100 ${
              val >= 1024 ? 'text-xl sm:text-2xl' : val >= 128 ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl'
            } ${TILE_STYLES[val] || TILE_STYLES[2048]}`}
          >
            {val > 0 ? val : ''}
          </div>
        ))}

        {over && (
          <div className="absolute inset-0 rounded-[21px] bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center space-y-4">
            <Trophy className="w-11 h-11 text-gold" />
            <h2 className="font-display text-2xl font-bold gold-text">Final Score: {score}</h2>
            {reward && (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-glow/40 bg-emerald-deep/60 px-4 py-1 text-xs font-bold text-emerald-glow">
                <Sparkles className="w-3.5 h-3.5" /> +{reward.pointsEarned} Pts • +{reward.xpEarned} XP
              </div>
            )}
            <button type="button" onClick={reset} className="btn-gold px-6 py-2.5 text-sm">
              <RotateCcw className="w-4 h-4" /> Play Again
            </button>
          </div>
        )}
      </div>

      <div className="flex justify-center gap-3">
        <button
          type="button"
          onClick={() => {
            if (prevState) {
              setGrid(prevState.grid);
              setScore(prevState.score);
              setPrevState(null);
            }
          }}
          disabled={!prevState}
          className="btn-ghost-gold text-xs px-4 py-2"
        >
          <Undo2 className="w-3.5 h-3.5" /> Undo
        </button>
        <button type="button" onClick={reset} className="btn-gold text-xs px-5 py-2">
          <RotateCcw className="w-3.5 h-3.5" /> New Board
        </button>
      </div>

      <AdBanner slot={AD_SLOTS.postMatch} compact />
    </div>
  );
}
