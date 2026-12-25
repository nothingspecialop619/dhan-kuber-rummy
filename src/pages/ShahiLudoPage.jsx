import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Dices, Trophy, RotateCcw, Crown, Sparkles } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { playCardSound } from '../lib/sounds';
import { AdBanner } from '../components/AdBanner';
import { AD_SLOTS } from '../lib/monetization';

// Standard 52-square clockwise Ludo path on a 15x15 grid [row, col]
const OUTER_PATH = [
  [6,1],[6,2],[6,3],[6,4],[6,5],
  [5,6],[4,6],[3,6],[2,6],[1,6],[0,6],
  [0,7],[0,8],
  [1,8],[2,8],[3,8],[4,8],[5,8],
  [6,9],[6,10],[6,11],[6,12],[6,13],[6,14],
  [7,14],[8,14],
  [8,13],[8,12],[8,11],[8,10],[8,9],
  [9,8],[10,8],[11,8],[12,8],[13,8],[14,8],
  [14,7],[14,6],
  [13,6],[12,6],[11,6],[10,6],[9,6],
  [8,5],[8,4],[8,3],[8,2],[8,1],[8,0],
  [7,0],[6,0],
];

const HOME_PATHS = {
  green: [[7,1],[7,2],[7,3],[7,4],[7,5]],
  gold: [[1,7],[2,7],[3,7],[4,7],[5,7]],
  purple: [[7,13],[7,12],[7,11],[7,10],[7,9]],
  red: [[13,7],[12,7],[11,7],[10,7],[9,7]],
};

const START_INDEX = { green: 0, gold: 13, purple: 26, red: 39 };
const SAFE_INDICES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

const YARD_SLOTS = {
  green: [[1,1],[1,4],[4,1],[4,4]],
  gold: [[1,10],[1,13],[4,10],[4,13]],
  purple: [[10,10],[10,13],[13,10],[13,13]],
  red: [[10,1],[10,4],[13,1],[13,4]],
};

const COLOR_META = {
  green: { name: 'You (Emerald)', bg: 'bg-emerald-500', ring: 'ring-emerald-300', cell: 'bg-emerald-900/65', hex: '#10B981' },
  gold: { name: 'Maharaja (Gold)', bg: 'bg-amber-400', ring: 'ring-amber-200', cell: 'bg-amber-900/45', hex: '#F59E0B' },
  purple: { name: 'Rani (Amethyst)', bg: 'bg-purple-500', ring: 'ring-purple-200', cell: 'bg-purple-900/55', hex: '#A855F7' },
  red: { name: 'Surya (Crimson)', bg: 'bg-red-500', ring: 'ring-red-200', cell: 'bg-red-900/50', hex: '#EF4444' },
};

const PLAYERS = [
  { key: 'green', isHuman: true },
  { key: 'gold', isHuman: false },
  { key: 'purple', isHuman: false },
  { key: 'red', isHuman: false },
];

// Each token has progress: -1 = in yard, 0..50 = outer loop steps, 51..55 = home stretch, 56 = finished!
function createInitialTokens() {
  return {
    green: [-1, -1, -1, -1],
    gold: [-1, -1, -1, -1],
    purple: [-1, -1, -1, -1],
    red: [-1, -1, -1, -1],
  };
}

function getTokenCoord(color, tokenIdx, progress) {
  if (progress === -1) return YARD_SLOTS[color][tokenIdx];
  if (progress >= 56) return [7, 7];
  if (progress >= 51) return HOME_PATHS[color][progress - 51];
  const outerIdx = (START_INDEX[color] + progress) % 52;
  return OUTER_PATH[outerIdx];
}

function getOuterIndex(color, progress) {
  if (progress < 0 || progress > 50) return -1;
  return (START_INDEX[color] + progress) % 52;
}

export function ShahiLudoPage() {
  const { soundEnabled, recordArcadeReward } = useStore();
  const { lang } = useLanguage();

  const [tokens, setTokens] = useState(createInitialTokens);
  const [turnIdx, setTurnIdx] = useState(0);
  const [dice, setDice] = useState(null);
  const [rolling, setRolling] = useState(false);
  const [mustMove, setMustMove] = useState(false);
  const [log, setLog] = useState('Roll the Royal Dice! Get a 6 to launch a piece.');
  const [winner, setWinner] = useState(null);
  const [reward, setReward] = useState(null);

  const activePlayer = PLAYERS[turnIdx];

  const getMovableTokens = useCallback((color, roll, state) => {
    if (!roll) return [];
    const arr = [];
    state[color].forEach((p, idx) => {
      if (p === -1 && roll === 6) arr.push(idx);
      else if (p >= 0 && p + roll <= 56) arr.push(idx);
    });
    return arr;
  }, []);

  const executeMove = useCallback(
    (color, tokenIdx, roll, currentTokens) => {
      const next = {
        green: [...currentTokens.green],
        gold: [...currentTokens.gold],
        purple: [...currentTokens.purple],
        red: [...currentTokens.red],
      };
      const curProg = next[color][tokenIdx];
      const newProg = curProg === -1 ? 0 : curProg + roll;
      next[color][tokenIdx] = newProg;

      let captured = false;
      if (newProg >= 0 && newProg <= 50) {
        const destOuter = getOuterIndex(color, newProg);
        if (!SAFE_INDICES.has(destOuter)) {
          for (const other of PLAYERS) {
            if (other.key === color) continue;
            next[other.key] = next[other.key].map((op) => {
              if (getOuterIndex(other.key, op) === destOuter) {
                captured = true;
                return -1;
              }
              return op;
            });
          }
        }
      }

      setTokens(next);
      setMustMove(false);
      playCardSound(captured ? 'powerup' : newProg === 56 ? 'coin' : 'flip', soundEnabled);

      // Check victory (all 4 tokens finished)
      if (next[color].every((p) => p === 56)) {
        setWinner(color);
        const isHumanWin = color === 'green';
        playCardSound(isHumanWin ? 'win' : 'crash', soundEnabled);
        const rw = recordArcadeReward({
          gameId: 'ludo',
          gameName: 'Shahi Ludo',
          points: isHumanWin ? 350 : 40,
          xp: isHumanWin ? 200 : 45,
          summaryText: isHumanWin ? 'Shahi Ludo Victory!' : 'Shahi Ludo Match Complete',
        });
        setReward(rw);
        setLog(`${COLOR_META[color].name} wins Shahi Ludo!`);
        return;
      }

      const bonusTurn = roll === 6 || captured || newProg === 56;
      if (captured) {
        setLog(`${COLOR_META[color].name} captured a rival! Bonus roll!`);
      } else if (newProg === 56) {
        setLog(`${COLOR_META[color].name} reached the Royal Crown! Bonus roll!`);
      } else if (roll === 6) {
        setLog(`${COLOR_META[color].name} rolled 6! Roll again!`);
      } else {
        const nextIdx = (PLAYERS.findIndex((p) => p.key === color) + 1) % 4;
        setTurnIdx(nextIdx);
        setDice(null);
        setLog(`${COLOR_META[PLAYERS[nextIdx].key].name}'s turn to roll.`);
        return;
      }
      setDice(null);
    },
    [recordArcadeReward, soundEnabled]
  );

  const rollDice = useCallback(() => {
    if (rolling || mustMove || winner) return;
    setRolling(true);
    playCardSound('flip', soundEnabled);

    setTimeout(() => {
      const value = Math.floor(Math.random() * 6) + 1;
      setDice(value);
      setRolling(false);

      const movable = getMovableTokens(activePlayer.key, value, tokens);
      if (movable.length === 0) {
        setLog(`${COLOR_META[activePlayer.key].name} rolled ${value} — no valid moves.`);
        setTimeout(() => {
          const nextIdx = (turnIdx + 1) % 4;
          setTurnIdx(nextIdx);
          setDice(null);
          setLog(`${COLOR_META[PLAYERS[nextIdx].key].name}'s turn.`);
        }, 650);
      } else if (!activePlayer.isHuman) {
        // Smart AI pick: prefer finishing/capturing/leaving yard/furthest progress
        const pick = movable.sort((a, b) => tokens[activePlayer.key][b] - tokens[activePlayer.key][a])[0];
        setTimeout(() => {
          executeMove(activePlayer.key, pick, value, tokens);
        }, 550);
      } else {
        setMustMove(true);
        setLog(`You rolled ${value}! Tap a pulsing Emerald token to move.`);
      }
    }, 360);
  }, [rolling, mustMove, winner, activePlayer, tokens, turnIdx, getMovableTokens, executeMove, soundEnabled]);

  // Auto-roll for AI bots
  useEffect(() => {
    if (winner || activePlayer.isHuman || rolling || mustMove || dice !== null) return;
    const t = setTimeout(rollDice, 700);
    return () => clearTimeout(t);
  }, [winner, activePlayer.isHuman, rolling, mustMove, dice, rollDice]);

  const handleTokenClick = (color, tokenIdx) => {
    if (!mustMove || winner || color !== 'green') return;
    const movable = getMovableTokens('green', dice, tokens);
    if (!movable.includes(tokenIdx)) return;
    executeMove('green', tokenIdx, dice, tokens);
  };

  const resetGame = () => {
    setTokens(createInitialTokens());
    setTurnIdx(0);
    setDice(null);
    setRolling(false);
    setMustMove(false);
    setWinner(null);
    setReward(null);
    setLog('Fresh Royal Board! Roll the dice to start.');
  };

  // Precompute cell metadata for fast render
  const outerMap = new Map(OUTER_PATH.map(([r, c], idx) => [`${r}_${c}`, idx]));
  const homeCellColor = new Map();
  for (const [color, coords] of Object.entries(HOME_PATHS)) {
    for (const [r, c] of coords) homeCellColor.set(`${r}_${c}`, color);
  }

  const tokensByCell = new Map();
  for (const p of PLAYERS) {
    tokens[p.key].forEach((prog, idx) => {
      const [r, c] = getTokenCoord(p.key, idx, prog);
      const key = `${r}_${c}`;
      if (!tokensByCell.has(key)) tokensByCell.set(key, []);
      tokensByCell.get(key).push({ color: p.key, idx, prog });
    });
  }

  const movableHuman = mustMove && activePlayer.isHuman ? getMovableTokens('green', dice, tokens) : [];

  return (
    <div className="mx-auto max-w-5xl px-3 sm:px-4 py-5 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/25 bg-royal-surface/90 px-4 py-2.5">
        <div className="flex items-center gap-3">
          <Link to="/games" className="rounded-lg border border-royal-border bg-royal-obsidian p-1.5 text-gold-light hover:border-gold">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="font-display text-sm sm:text-base font-bold gold-text flex items-center gap-1.5">
              <Dices className="w-4 h-4 text-gold" />
              {lang === 'hi' ? 'शाही लूडो (2–4 खिलाड़ी)' : 'Shahi Ludo — Royal Board Classic'}
            </h1>
            <p className="text-[10px] text-[#A89EB5]">{log}</p>
          </div>
        </div>
        <button type="button" onClick={resetGame} className="btn-ghost-gold text-xs px-3 py-1.5">
          <RotateCcw className="w-3.5 h-3.5" /> New Game
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* 15x15 Ludo Board */}
        <div className="lg:col-span-8 flex justify-center">
          <div className="w-full max-w-[540px] aspect-square rounded-2xl border-[3px] border-gold/60 bg-royal-obsidian p-1.5 shadow-gold grid grid-cols-15 gap-[1px]" style={{ gridTemplateColumns: 'repeat(15, minmax(0, 1fr))' }}>
            {Array.from({ length: 15 * 15 }).map((_, i) => {
              const r = Math.floor(i / 15);
              const c = i % 15;
              const key = `${r}_${c}`;
              const outerIdx = outerMap.get(key);
              const homeCol = homeCellColor.get(key);
              const isCenter = r >= 6 && r <= 8 && c >= 6 && c <= 8;
              const isSafe = outerIdx !== undefined && SAFE_INDICES.has(outerIdx);
              const inGreenYard = r < 6 && c < 6;
              const inGoldYard = r < 6 && c > 8;
              const inRedYard = r > 8 && c < 6;
              const inPurpleYard = r > 8 && c > 8;

              let bgClass = 'bg-royal-surface/40';
              if (inGreenYard) bgClass = 'bg-emerald-950/85 border border-emerald-500/20';
              else if (inGoldYard) bgClass = 'bg-amber-950/80 border border-amber-400/20';
              else if (inRedYard) bgClass = 'bg-red-950/80 border border-red-400/20';
              else if (inPurpleYard) bgClass = 'bg-purple-950/80 border border-purple-400/20';
              else if (isCenter) bgClass = 'bg-gradient-to-br from-gold/30 via-royal-obsidian to-emerald-deep/40';
              else if (homeCol) bgClass = COLOR_META[homeCol].cell;
              else if (outerIdx !== undefined) {
                const startEntry = Object.entries(START_INDEX).find(([, idx]) => idx === outerIdx);
                bgClass = startEntry ? COLOR_META[startEntry[0]].cell : 'bg-[#F5EFE0]/90';
              }

              const cellTokens = tokensByCell.get(key) || [];
              return (
                <div key={key} className={`relative flex items-center justify-center rounded-[2px] ${bgClass}`}>
                  {isSafe && <span className="text-[9px] text-amber-700 font-bold select-none">★</span>}
                  {r === 7 && c === 7 && cellTokens.length === 0 && (
                    <Crown className="w-4 h-4 text-gold" />
                  )}
                  {cellTokens.length > 0 && (
                    <div className="absolute inset-0 flex flex-wrap items-center justify-center gap-0.5 p-[1px]">
                      {cellTokens.map((tk) => {
                        const isMovable = tk.color === 'green' && movableHuman.includes(tk.idx);
                        return (
                          <button
                            key={`${tk.color}_${tk.idx}`}
                            type="button"
                            onClick={() => handleTokenClick(tk.color, tk.idx)}
                            className={`w-[72%] h-[72%] max-w-[20px] max-h-[20px] rounded-full border-2 border-white shadow-md transition-transform ${
                              COLOR_META[tk.color].bg
                            } ${isMovable ? 'animate-bounce ring-2 ring-white scale-110 cursor-pointer z-20' : 'cursor-default'}`}
                            aria-label={`${tk.color} token ${tk.idx + 1}`}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Dice & Players Panel */}
        <div className="lg:col-span-4 space-y-4">
          <div className="royal-card p-6 text-center space-y-4 border-gold/35">
            <div className="text-xs font-bold uppercase tracking-widest text-gold-light">
              {COLOR_META[activePlayer.key].name}
            </div>
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl border-2 border-gold bg-royal-obsidian font-display text-4xl font-extrabold gold-text shadow-gold">
              {rolling ? '…' : dice ?? '🎲'}
            </div>
            <button
              type="button"
              onClick={rollDice}
              disabled={!activePlayer.isHuman || rolling || mustMove || Boolean(winner)}
              className="btn-gold w-full py-3 text-sm"
            >
              <Dices className="w-4 h-4" />
              {winner
                ? 'Game Over'
                : !activePlayer.isHuman
                  ? 'Bot Rolling...'
                  : mustMove
                    ? 'Tap Pulsing Piece'
                    : 'Roll Royal Dice'}
            </button>
          </div>

          <div className="royal-card p-4 space-y-2.5">
            {PLAYERS.map((p) => {
              const finished = tokens[p.key].filter((x) => x === 56).length;
              const active = activePlayer.key === p.key && !winner;
              return (
                <div
                  key={p.key}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                    active ? 'border-gold bg-gold/10' : 'border-royal-border bg-royal-obsidian/60'
                  }`}
                >
                  <span className="flex items-center gap-2 font-semibold text-[#F5EFE0]">
                    <span className={`h-3 w-3 rounded-full ${COLOR_META[p.key].bg}`} />
                    {COLOR_META[p.key].name}
                  </span>
                  <span className="font-bold text-gold-light">{finished}/4 Home</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Winner Modal */}
      {winner && (
        <div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="royal-card max-w-sm w-full p-6 text-center space-y-4 border-gold/50">
            <Trophy className="w-12 h-12 text-gold mx-auto" />
            <h2 className="font-display text-2xl font-bold gold-text">
              {COLOR_META[winner].name} Wins!
            </h2>
            {reward && (
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-glow/40 bg-emerald-deep/60 px-4 py-1 text-xs font-bold text-emerald-glow">
                <Sparkles className="w-3.5 h-3.5" /> +{reward.pointsEarned} Pts • +{reward.xpEarned} XP
              </div>
            )}
            <button type="button" onClick={resetGame} className="btn-gold w-full py-2.5 text-sm">
              <RotateCcw className="w-4 h-4" /> Play Again
            </button>
          </div>
        </div>
      )}

      <AdBanner slot={AD_SLOTS.postMatch} compact />
    </div>
  );
}
