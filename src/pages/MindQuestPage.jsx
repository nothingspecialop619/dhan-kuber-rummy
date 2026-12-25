import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Brain,
  Heart,
  Flame,
  Trophy,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  XCircle,
  Clock,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { playCardSound } from '../lib/sounds';
import { AdBanner } from '../components/AdBanner';
import { AD_SLOTS } from '../lib/monetization';

const BEST_LEVEL_KEY = 'dkr_mindquest_best_v1';

const GEMS = [
  { id: 0, label: 'Emerald', bg: 'bg-emerald-500', glow: 'ring-emerald-200 brightness-150 scale-105', emoji: '💚' },
  { id: 1, label: 'Gold', bg: 'bg-amber-400', glow: 'ring-amber-100 brightness-150 scale-105', emoji: '👑' },
  { id: 2, label: 'Amethyst', bg: 'bg-purple-500', glow: 'ring-purple-200 brightness-150 scale-105', emoji: '🔮' },
  { id: 3, label: 'Ruby', bg: 'bg-rose-500', glow: 'ring-rose-200 brightness-150 scale-105', emoji: '🔥' },
];

const MEMORY_SYMBOLS = ['👑', '🪷', '🪔', '🦚', '💎', '⚔️', '🌙', '🐘'];

function generateMathPuzzle(level) {
  const ops = level >= 4 ? ['+', '-', '×'] : ['+', '-'];
  const op = ops[Math.floor(Math.random() * ops.length)];
  const max = Math.min(60, 8 + level * 5);
  let a = 2 + Math.floor(Math.random() * max);
  let b = 2 + Math.floor(Math.random() * (op === '×' ? Math.min(12, 4 + level) : max));
  if (op === '-' && b > a) [a, b] = [b, a];
  const ans = op === '+' ? a + b : op === '-' ? a - b : a * b;
  const opts = new Set([ans]);
  while (opts.size < 4) {
    const offset = (Math.floor(Math.random() * 9) + 1) * (Math.random() < 0.5 ? 1 : -1);
    if (ans + offset >= 0) opts.add(ans + offset);
  }
  return {
    type: 'math',
    prompt: `${a} ${op} ${b} = ?`,
    answer: ans,
    options: Array.from(opts).sort(() => Math.random() - 0.5),
  };
}

function generateSeriesPuzzle(level) {
  const start = 2 + Math.floor(Math.random() * (6 + level * 2));
  const step = 2 + Math.floor(Math.random() * (3 + level));
  const seq = [start, start + step, start + step * 2, start + step * 3];
  const ans = start + step * 4;
  const opts = new Set([ans]);
  while (opts.size < 4) {
    const delta = (Math.floor(Math.random() * 4) + 1) * step * (Math.random() < 0.5 ? 1 : -1);
    if (ans + delta > 0) opts.add(ans + delta);
  }
  return {
    type: 'series',
    prompt: `${seq.join(' , ')} , ?`,
    answer: ans,
    options: Array.from(opts).sort(() => Math.random() - 0.5),
  };
}

function generateMemoryDeck(level) {
  const pairs = Math.min(8, 3 + Math.floor((level - 1) / 2));
  const chosen = MEMORY_SYMBOLS.slice(0, pairs);
  return [...chosen, ...chosen]
    .sort(() => Math.random() - 0.5)
    .map((symbol, idx) => ({ id: idx, symbol, flipped: false, matched: false }));
}

function generatePattern(level) {
  const len = Math.min(8, 3 + Math.floor(level / 2));
  return Array.from({ length: len }, () => Math.floor(Math.random() * 4));
}

export function MindQuestPage() {
  const { soundEnabled, recordArcadeReward, pushToast } = useStore();
  const { lang } = useLanguage();

  const [mode, setMode] = useState('menu'); // 'menu' | 'playing' | 'gameover'
  const [level, setLevel] = useState(1);
  const [bestLevel, setBestLevel] = useState(() => Number(localStorage.getItem(BEST_LEVEL_KEY) || 1));
  const [lives, setLives] = useState(3);
  const [streak, setStreak] = useState(0);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(25);
  const [feedback, setFeedback] = useState(null); // 'correct' | 'wrong'
  const [reward, setReward] = useState(null);

  // Active challenge state
  const [challengeType, setChallengeType] = useState('math');
  const [quiz, setQuiz] = useState(null);

  // Memory state
  const [cards, setCards] = useState([]);
  const [flippedIds, setFlippedIds] = useState([]);
  const [lockBoard, setLockBoard] = useState(false);

  // Pattern state
  const [pattern, setPattern] = useState([]);
  const [patternInput, setPatternInput] = useState([]);
  const [litGem, setLitGem] = useState(-1);
  const [showingPattern, setShowingPattern] = useState(false);
  const timersRef = useRef([]);

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const loadLevel = useCallback((lvl) => {
    clearTimers();
    setFeedback(null);
    const cycle = ['math', 'pattern', 'series', 'memory'];
    const type = cycle[(lvl - 1) % cycle.length];
    setChallengeType(type);
    setTimeLeft(type === 'memory' ? 38 : type === 'pattern' ? 30 : 20);

    if (type === 'math') {
      setQuiz(generateMathPuzzle(lvl));
    } else if (type === 'series') {
      setQuiz(generateSeriesPuzzle(lvl));
    } else if (type === 'memory') {
      setCards(generateMemoryDeck(lvl));
      setFlippedIds([]);
      setLockBoard(false);
    } else if (type === 'pattern') {
      const seq = generatePattern(lvl);
      setPattern(seq);
      setPatternInput([]);
      setShowingPattern(true);
      seq.forEach((gemId, idx) => {
        timersRef.current.push(setTimeout(() => setLitGem(gemId), 450 + idx * 620));
        timersRef.current.push(setTimeout(() => setLitGem(-1), 850 + idx * 620));
      });
      timersRef.current.push(setTimeout(() => setShowingPattern(false), 500 + seq.length * 620));
    }
  }, []);

  const startGame = () => {
    setLevel(1);
    setLives(3);
    setStreak(0);
    setScore(0);
    setReward(null);
    setMode('playing');
    loadLevel(1);
    playCardSound('powerup', soundEnabled);
  };

  const endGame = useCallback(
    (finalLvl, finalScore) => {
      clearTimers();
      setMode('gameover');
      playCardSound('crash', soundEnabled);
      const pts = Math.min(400, Math.max(20, finalLvl * 25 + Math.round(finalScore / 15)));
      const xp = Math.min(250, 20 + finalLvl * 18);
      const rw = recordArcadeReward({
        gameId: 'mind_quest',
        gameName: 'Chanakya Mind Quest',
        points: pts,
        xp,
        summaryText: `Chanakya Mind Quest — Reached Level ${finalLvl}`,
      });
      setReward(rw);
    },
    [recordArcadeReward, soundEnabled]
  );

  const handleCorrect = useCallback(() => {
    const nextLvl = level + 1;
    const bonus = 100 + level * 25 + streak * 15;
    const nextScore = score + bonus;
    setScore(nextScore);
    setStreak((s) => s + 1);
    setFeedback('correct');
    playCardSound('win', soundEnabled);
    if (nextLvl > bestLevel) {
      setBestLevel(nextLvl);
      localStorage.setItem(BEST_LEVEL_KEY, String(nextLvl));
    }
    pushToast(`Level ${level} Cleared! +${bonus} Brain Score`, 'emerald');
    timersRef.current.push(
      setTimeout(() => {
        setLevel(nextLvl);
        loadLevel(nextLvl);
      }, 750)
    );
  }, [level, streak, score, bestLevel, loadLevel, pushToast, soundEnabled]);

  const handleWrong = useCallback(() => {
    setStreak(0);
    setFeedback('wrong');
    playCardSound('error', soundEnabled);
    setLives((prev) => {
      const rem = prev - 1;
      if (rem <= 0) {
        timersRef.current.push(setTimeout(() => endGame(level, score), 650));
      } else {
        timersRef.current.push(setTimeout(() => loadLevel(level), 850));
      }
      return rem;
    });
  }, [level, score, endGame, loadLevel, soundEnabled]);

  // Countdown timer
  useEffect(() => {
    if (mode !== 'playing' || showingPattern || feedback) return;
    if (timeLeft <= 0) {
      handleWrong();
      return;
    }
    const id = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(id);
  }, [mode, showingPattern, feedback, timeLeft, handleWrong]);

  const answerQuiz = (choice) => {
    if (feedback || !quiz) return;
    if (choice === quiz.answer) handleCorrect();
    else handleWrong();
  };

  const tapGem = (gemId) => {
    if (showingPattern || feedback) return;
    setLitGem(gemId);
    playCardSound('coin', soundEnabled);
    setTimeout(() => setLitGem(-1), 220);

    const nextInput = [...patternInput, gemId];
    setPatternInput(nextInput);
    const stepIdx = nextInput.length - 1;
    if (pattern[stepIdx] !== gemId) {
      handleWrong();
      return;
    }
    if (nextInput.length === pattern.length) {
      handleCorrect();
    }
  };

  const flipCard = (id) => {
    if (lockBoard || feedback) return;
    const card = cards.find((c) => c.id === id);
    if (!card || card.flipped || card.matched) return;

    playCardSound('flip', soundEnabled);
    const nextCards = cards.map((c) => (c.id === id ? { ...c, flipped: true } : c));
    const nextFlipped = [...flippedIds, id];
    setCards(nextCards);
    setFlippedIds(nextFlipped);

    if (nextFlipped.length === 2) {
      setLockBoard(true);
      const [aId, bId] = nextFlipped;
      const a = nextCards.find((c) => c.id === aId);
      const b = nextCards.find((c) => c.id === bId);
      if (a.symbol === b.symbol) {
        playCardSound('coin', soundEnabled);
        const updated = nextCards.map((c) =>
          c.id === aId || c.id === bId ? { ...c, matched: true } : c
        );
        setCards(updated);
        setFlippedIds([]);
        setLockBoard(false);
        if (updated.every((c) => c.matched)) handleCorrect();
      } else {
        setTimeout(() => {
          setCards((prev) =>
            prev.map((c) => (c.id === aId || c.id === bId ? { ...c, flipped: false } : c))
          );
          setFlippedIds([]);
          setLockBoard(false);
        }, 620);
      }
    }
  };

  const titleByType = {
    math: lang === 'hi' ? 'गणित तिजोरी' : 'Quick Math Vault',
    pattern: lang === 'hi' ? 'रत्न क्रम याद रखें' : 'Crystal Pattern Memory',
    series: lang === 'hi' ? 'तर्क संख्या श्रृंखला' : 'Logic Number Series',
    memory: lang === 'hi' ? 'शाही चिन्ह मिलान' : 'Royal Memory Match',
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/25 bg-royal-surface/90 px-4 py-3">
        <div className="flex items-center gap-3">
          <Link to="/games" className="rounded-lg border border-royal-border bg-royal-obsidian p-1.5 text-gold-light hover:border-gold">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="font-display text-base font-bold gold-text flex items-center gap-1.5">
              <Brain className="w-4 h-4 text-[#C084FC]" />
              {lang === 'hi' ? 'चाणक्य माइंड क्वेस्ट' : 'Chanakya Mind Quest'}
            </h1>
            <p className="text-[10px] text-[#A89EB5]">
              Level-up brain training • Best Level: <strong className="text-gold-light">Lv.{bestLevel}</strong>
            </p>
          </div>
        </div>
        {mode === 'playing' && (
          <div className="flex items-center gap-2 text-xs font-bold">
            <span className="rounded-lg border border-gold/30 bg-royal-obsidian px-2.5 py-1 text-gold-light">
              Lv.{level}
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg border border-red-400/35 bg-red-950/60 px-2.5 py-1 text-red-200">
              <Heart className="w-3.5 h-3.5 fill-current" /> {lives}
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg border border-amber-400/35 bg-amber-950/60 px-2.5 py-1 text-amber-200">
              <Clock className="w-3.5 h-3.5" /> {timeLeft}s
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-glow/35 bg-emerald-deep/60 px-2.5 py-1 text-emerald-glow">
              <Flame className="w-3.5 h-3.5" /> {streak}x
            </span>
          </div>
        )}
      </div>

      {/* Main Arena */}
      <div className="royal-card p-6 sm:p-8 border-gold/35 min-h-[420px] flex flex-col justify-center">
        {mode === 'menu' && (
          <div className="text-center space-y-5">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#C084FC]/60 bg-imperial-purple/60 text-[#E9D5FF] shadow-gold">
              <Brain className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h2 className="font-display text-3xl font-extrabold gold-text">
                {lang === 'hi' ? 'अपना दिमाग तेज़ करें!' : 'Level Up Your Mind'}
              </h2>
              <p className="text-xs sm:text-sm text-[#CFC6DA] max-w-md mx-auto leading-relaxed">
                Climb endless brain levels rotating through <strong>Quick Math Vault</strong>, <strong>Crystal Pattern Memory</strong>, <strong>Logic Number Series</strong>, and <strong>Royal Memory Match</strong>!
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-w-lg mx-auto text-[11px]">
              {['Math Vault', 'Pattern Gem', 'Logic Series', 'Memory Pair'].map((label) => (
                <div key={label} className="rounded-xl border border-gold/20 bg-royal-obsidian/80 py-2 font-semibold text-gold-light">
                  {label}
                </div>
              ))}
            </div>
            <button type="button" onClick={startGame} className="btn-gold px-9 py-3.5 text-sm">
              Start Level 1 Quest
            </button>
          </div>
        )}

        {mode === 'playing' && (
          <div className="space-y-6 text-center">
            <div className="space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#D8B4FE]">
                Level {level} • {titleByType[challengeType]}
              </div>
              <div className="text-xs text-[#A89EB5]">Brain Score: {score}</div>
            </div>

            {feedback === 'correct' && (
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-deep border border-emerald-glow px-4 py-1 text-xs font-bold text-emerald-glow">
                <CheckCircle2 className="w-4 h-4" /> Brilliant! Leveling Up...
              </div>
            )}
            {feedback === 'wrong' && (
              <div className="inline-flex items-center gap-2 rounded-full bg-red-950 border border-red-400 px-4 py-1 text-xs font-bold text-red-200">
                <XCircle className="w-4 h-4" /> Try Again!
              </div>
            )}

            {(challengeType === 'math' || challengeType === 'series') && quiz && (
              <div className="space-y-5">
                <div className="rounded-2xl border-2 border-gold/40 bg-royal-obsidian py-8 px-4 font-display text-3xl sm:text-4xl font-extrabold gold-text">
                  {quiz.prompt}
                </div>
                <div className="grid grid-cols-2 gap-3 max-w-md mx-auto">
                  {quiz.options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => answerQuiz(opt)}
                      className="rounded-2xl border border-gold/30 bg-royal-obsidian py-4 font-display text-xl font-bold text-[#F5EFE0] hover:border-gold hover:bg-gold/15 transition active:scale-95"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {challengeType === 'pattern' && (
              <div className="space-y-4">
                <p className="text-xs text-[#CFC6DA]">
                  {showingPattern ? 'Watch the royal crystal sequence closely...' : `Tap the sequence (${patternInput.length}/${pattern.length})`}
                </p>
                <div className="grid grid-cols-2 gap-4 max-w-xs mx-auto">
                  {GEMS.map((gem) => (
                    <button
                      key={gem.id}
                      type="button"
                      disabled={showingPattern}
                      onClick={() => tapGem(gem.id)}
                      className={`h-24 rounded-2xl border-2 border-white/30 text-3xl transition-all ${gem.bg} ${
                        litGem === gem.id ? `ring-4 ${gem.glow}` : 'opacity-80 hover:opacity-100'
                      }`}
                    >
                      {gem.emoji}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {challengeType === 'memory' && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 max-w-md mx-auto">
                {cards.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => flipCard(c.id)}
                    className={`h-20 rounded-2xl border-2 text-2xl font-bold transition-all ${
                      c.matched
                        ? 'border-emerald-glow bg-emerald-deep/65 opacity-80'
                        : c.flipped
                          ? 'border-gold bg-royal-obsidian scale-105'
                          : 'border-gold/30 bg-gradient-to-br from-imperial-purple to-royal-obsidian hover:border-gold'
                    }`}
                  >
                    {c.flipped || c.matched ? c.symbol : '✦'}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {mode === 'gameover' && (
          <div className="text-center space-y-4">
            <Trophy className="w-12 h-12 text-gold mx-auto" />
            <h2 className="font-display text-2xl sm:text-3xl font-bold gold-text">
              Reached Level {level}!
            </h2>
            <p className="text-xs text-[#BEB5CA]">Brain Score: {score} • Personal Best: Lv.{bestLevel}</p>
            {reward && (
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-glow/40 bg-emerald-deep/60 px-4 py-1 text-xs font-bold text-emerald-glow">
                <Sparkles className="w-3.5 h-3.5" /> +{reward.pointsEarned} Free Pts • +{reward.xpEarned} XP
              </div>
            )}
            <div>
              <button type="button" onClick={startGame} className="btn-gold px-7 py-3 text-sm">
                <RotateCcw className="w-4 h-4" /> Climb Again
              </button>
            </div>
          </div>
        )}
      </div>

      <AdBanner slot={AD_SLOTS.postMatch} compact />
    </div>
  );
}
