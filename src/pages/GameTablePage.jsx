import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Sparkles,
  Volume2,
  VolumeX,
  HelpCircle,
  Trophy,
  RotateCcw,
  Layers,
  Trash2,
  Flag,
  CheckCircle2,
  AlertCircle,
  Clock,
  FolderPlus,
  Send,
} from 'lucide-react';
import { PlayingCard } from '../components/PlayingCard';
import { HowToPlayModal } from '../components/HowToPlayModal';
import { AdBanner } from '../components/AdBanner';
import { AD_SLOTS } from '../lib/monetization';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import {
  dealNewGame,
  autoArrangeHand,
  evaluateHandGroups,
  classifyGroup,
  botChooseDrawSource,
  botChooseDiscardAndCheckDeclare,
  FIRST_DROP_POINTS,
  MIDDLE_DROP_POINTS,
  MAX_PENALTY_POINTS,
  secureShuffle,
} from '../lib/rummyEngine';
import { AVATAR_STYLES, ROYAL_BOTS } from '../lib/mockData';
import { playCardSound } from '../lib/sounds';

const ACTIVE_GAME_KEY = 'dkr_active_game_v1';
const TURN_SECONDS = 45;

function buildPlayers(user, totalPlayers) {
  const human = {
    id: user?.id || 'guest_player',
    displayName: user?.displayName || 'You (Royal Guest)',
    avatarId: user?.avatarId || 'royal_king',
    isHuman: true,
    isBot: false,
  };
  const bots = ROYAL_BOTS.slice(0, Math.max(1, Math.min(3, totalPlayers - 1)));
  return [human, ...bots];
}

export function GameTablePage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    soundEnabled,
    toggleSound,
    pushToast,
    recordMatchResult,
    equippedCardBackObj,
    equippedTableObj,
  } = useStore();

  const navConfig = location.state || {};
  const totalPlayers = navConfig.totalPlayers || 3;
  const difficulty = navConfig.difficulty || 'royal';
  const roomName = navConfig.roomName || 'Royal Emerald Practice Table';

  const [game, setGame] = useState(() => {
    // Support mid-match reconnection
    if (!navConfig.mode) {
      try {
        const saved = JSON.parse(localStorage.getItem(ACTIVE_GAME_KEY) || 'null');
        if (saved && saved.phase !== 'finished' && Array.isArray(saved.players)) {
          return saved;
        }
      } catch {
        // start fresh
      }
    }
    return dealNewGame({ players: buildPlayers(user, totalPlayers) });
  });

  const [selectedIds, setSelectedIds] = useState([]);
  const [statusLog, setStatusLog] = useState('Your turn! Draw a card from the Closed Deck or Open Discard Pile.');
  const [timer, setTimer] = useState(TURN_SECONDS);
  const [helpOpen, setHelpOpen] = useState(false);
  const [rewardSummary, setRewardSummary] = useState(null);
  const botTimeoutRef = useRef(null);

  const humanSeat = 0;
  const human = game.players[humanSeat];
  const isHumanTurn = game.phase !== 'finished' && game.currentTurnSeat === humanSeat;
  const topOpenCard = game.openPile[game.openPile.length - 1] || null;
  const cardBackId = equippedCardBackObj?.id || 'royal_obsidian_gold';
  const tableStyle = equippedTableObj?.preview || {
    bg: 'radial-gradient(ellipse at center, #127858 0%, #094532 58%, #042118 100%)',
    border: '#D4AF37',
  };

  // Persist active game for reconnection
  useEffect(() => {
    if (game.phase !== 'finished') {
      localStorage.setItem(ACTIVE_GAME_KEY, JSON.stringify(game));
    } else {
      localStorage.removeItem(ACTIVE_GAME_KEY);
    }
  }, [game]);

  // Clear pending bot timer on unmount
  useEffect(() => {
    return () => {
      if (botTimeoutRef.current) clearTimeout(botTimeoutRef.current);
    };
  }, []);

  // Reset turn timer on turn change
  useEffect(() => {
    setTimer(TURN_SECONDS);
  }, [game.currentTurnSeat, game.turnsCount, game.phase]);

  // Countdown tick
  useEffect(() => {
    if (game.phase === 'finished') return;
    const id = setInterval(() => {
      setTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [game.phase]);

  const handEvaluation = useMemo(
    () => evaluateHandGroups(human?.groups || [], game.wildJokerRank),
    [human?.groups, game.wildJokerRank]
  );

  const finishMatch = useCallback(
    (nextGame, winnerSeat, resultType, playerPenalty, reasonText) => {
      const updatedPlayers = nextGame.players.map((p, idx) => {
        if (idx === winnerSeat) return { ...p, score: 0 };
        if (p.hasDropped) return p;
        const ev = evaluateHandGroups(p.groups, nextGame.wildJokerRank);
        return {
          ...p,
          score: idx === humanSeat && playerPenalty !== null ? playerPenalty : ev.points,
        };
      });

      const finalState = {
        ...nextGame,
        players: updatedPlayers,
        phase: 'finished',
        winnerSeat,
        winReason: reasonText,
      };
      setGame(finalState);
      setSelectedIds([]);
      setStatusLog(reasonText);

      const finalHumanScore = updatedPlayers[humanSeat].score;
      const outcome =
        resultType === 'drop' ? 'drop' : winnerSeat === humanSeat ? 'win' : 'loss';

      playCardSound(outcome === 'win' ? 'win' : 'error', soundEnabled);

      const summary = recordMatchResult({
        mode: navConfig.mode || 'practice_ai',
        roomName,
        result: outcome,
        points: finalHumanScore,
        winnerName: updatedPlayers[winnerSeat]?.displayName || 'Winner',
        opponents: updatedPlayers.filter((_, i) => i !== humanSeat).map((p) => p.displayName),
        wildJokerRank: nextGame.wildJokerRank,
        turnsCount: nextGame.turnsCount,
      });
      setRewardSummary(summary);
    },
    [humanSeat, navConfig.mode, roomName, recordMatchResult, soundEnabled]
  );

  // Reshuffle open pile into closed deck if deck runs dry
  const ensureDeckAvailable = (g) => {
    if (g.deck.length > 0) return g;
    if (g.openPile.length <= 1) return g;
    const top = g.openPile[g.openPile.length - 1];
    const recycled = secureShuffle(g.openPile.slice(0, -1));
    return { ...g, deck: recycled, openPile: [top] };
  };

  // Automated Bot Turn Engine
  useEffect(() => {
    if (game.phase === 'finished') return;
    const current = game.players[game.currentTurnSeat];
    if (!current || current.isHuman) return;

    botTimeoutRef.current = setTimeout(() => {
      setGame((prev) => {
        if (prev.phase === 'finished') return prev;
        let g = ensureDeckAvailable(prev);
        const seat = g.currentTurnSeat;
        const bot = g.players[seat];
        if (!bot || bot.isHuman) return prev;

        // If bot dropped earlier, skip turn
        if (bot.hasDropped) {
          const nextSeat = (seat + 1) % g.players.length;
          return { ...g, currentTurnSeat: nextSeat };
        }

        const topOpen = g.openPile[g.openPile.length - 1];
        const source = botChooseDrawSource(bot.hand, topOpen, g.wildJokerRank, difficulty);
        let deck = [...g.deck];
        let openPile = [...g.openPile];
        const drawn = source === 'open' && topOpen ? openPile.pop() : deck.pop();
        if (!drawn) return prev;

        const hand14 = [...bot.hand, drawn];
        const decision = botChooseDiscardAndCheckDeclare(hand14, g.wildJokerRank);
        const remaining13 = hand14.filter((c) => c.id !== decision.discardCard.id);
        openPile.push(decision.discardCard);

        const nextPlayers = g.players.map((p, idx) =>
          idx === seat
            ? {
                ...p,
                hand: remaining13,
                groups: decision.arrangedGroups,
                turnsTaken: p.turnsTaken + 1,
              }
            : p
        );

        const updatedGame = {
          ...g,
          deck,
          openPile,
          players: nextPlayers,
          turnsCount: g.turnsCount + 1,
        };

        if (decision.shouldDeclare) {
          setTimeout(() => {
            finishMatch(
              updatedGame,
              seat,
              'loss',
              null,
              `${bot.displayName} made a valid declaration!`
            );
          }, 50);
          return updatedGame;
        }

        let nextSeat = (seat + 1) % g.players.length;
        setStatusLog(
          `${bot.displayName} drew from ${source === 'open' ? 'Open Pile' : 'Closed Deck'} & discarded ${decision.discardCard.isPrintedJoker ? 'Joker' : decision.discardCard.rank}.`
        );
        playCardSound('flip', soundEnabled);
        return {
          ...updatedGame,
          currentTurnSeat: nextSeat,
          phase: 'draw',
        };
      });
    }, 950);

    return () => {
      if (botTimeoutRef.current) clearTimeout(botTimeoutRef.current);
    };
  }, [game.currentTurnSeat, game.turnsCount, game.phase, difficulty, finishMatch, soundEnabled]);

  // Human Actions
  const handleDraw = (source) => {
    if (!isHumanTurn || game.phase !== 'draw') {
      pushToast('Wait for your draw phase.', 'gold');
      return;
    }
    setGame((prev) => {
      const g = ensureDeckAvailable(prev);
      const deck = [...g.deck];
      const openPile = [...g.openPile];
      const drawn = source === 'open' ? openPile.pop() : deck.pop();
      if (!drawn) {
        pushToast('No cards left to draw.', 'error');
        return prev;
      }

      const nextPlayers = g.players.map((p, idx) => {
        if (idx !== humanSeat) return p;
        const nextGroups = [...p.groups];
        if (nextGroups.length === 0) nextGroups.push([drawn]);
        else nextGroups[nextGroups.length - 1] = [...nextGroups[nextGroups.length - 1], drawn];
        return {
          ...p,
          hand: [...p.hand, drawn],
          groups: nextGroups,
          turnsTaken: p.turnsTaken + 1,
        };
      });

      playCardSound('flip', soundEnabled);
      setStatusLog(
        `You drew ${drawn.isPrintedJoker ? 'Printed Joker' : `${drawn.rank} of ${drawn.suit}`}. Select 1 card to Discard or Declare!`
      );
      return { ...g, deck, openPile, players: nextPlayers, phase: 'discard' };
    });
  };

  const toggleSelectCard = (cardId) => {
    setSelectedIds((prev) =>
      prev.includes(cardId) ? prev.filter((id) => id !== cardId) : [...prev, cardId]
    );
  };

  const handleAutoSort = () => {
    setGame((prev) => ({
      ...prev,
      players: prev.players.map((p, idx) =>
        idx === humanSeat
          ? { ...p, groups: autoArrangeHand(p.hand, prev.wildJokerRank) }
          : p
      ),
    }));
    setSelectedIds([]);
    playCardSound('flip', soundEnabled);
    pushToast('Hand automatically organized by sequences & sets!', 'gold');
  };

  const handleGroupSelected = () => {
    if (selectedIds.length < 2) {
      pushToast('Select 2 or more cards to form a new group.', 'gold');
      return;
    }
    setGame((prev) => {
      const p = prev.players[humanSeat];
      const picked = [];
      const nextGroups = p.groups
        .map((grp) => {
          const kept = [];
          for (const c of grp) {
            if (selectedIds.includes(c.id)) picked.push(c);
            else kept.push(c);
          }
          return kept;
        })
        .filter((g) => g.length > 0);
      nextGroups.push(picked);
      return {
        ...prev,
        players: prev.players.map((pl, idx) =>
          idx === humanSeat ? { ...pl, groups: nextGroups } : pl
        ),
      };
    });
    setSelectedIds([]);
    playCardSound('flip', soundEnabled);
  };

  const handleDiscard = () => {
    if (!isHumanTurn || game.phase !== 'discard') {
      pushToast('Draw a card first before discarding.', 'gold');
      return;
    }
    if (selectedIds.length !== 1) {
      pushToast('Select exactly 1 card to discard.', 'gold');
      return;
    }
    const discardId = selectedIds[0];

    setGame((prev) => {
      const p = prev.players[humanSeat];
      const cardObj = p.hand.find((c) => c.id === discardId);
      if (!cardObj) return prev;
      const nextHand = p.hand.filter((c) => c.id !== discardId);
      const nextGroups = p.groups
        .map((grp) => grp.filter((c) => c.id !== discardId))
        .filter((grp) => grp.length > 0);

      const nextPlayers = prev.players.map((pl, idx) =>
        idx === humanSeat ? { ...pl, hand: nextHand, groups: nextGroups } : pl
      );
      const nextSeat = (humanSeat + 1) % prev.players.length;
      playCardSound('discard', soundEnabled);
      setStatusLog(`You discarded ${cardObj.isPrintedJoker ? 'Joker' : cardObj.rank}. Opponent's turn...`);
      return {
        ...prev,
        openPile: [...prev.openPile, cardObj],
        players: nextPlayers,
        currentTurnSeat: nextSeat,
        phase: 'draw',
        turnsCount: prev.turnsCount + 1,
      };
    });
    setSelectedIds([]);
  };

  const handleDeclare = () => {
    if (!isHumanTurn || game.phase !== 'discard') {
      pushToast('Draw a card first, then select 1 finish card to Declare.', 'gold');
      return;
    }
    if (selectedIds.length !== 1) {
      pushToast('Select 1 extra card to place in the Finish slot and declare your 13 cards.', 'gold');
      return;
    }
    const finishId = selectedIds[0];
    const p = game.players[humanSeat];
    const finishCard = p.hand.find((c) => c.id === finishId);
    if (!finishCard) return;

    const remainingGroups = p.groups
      .map((grp) => grp.filter((c) => c.id !== finishId))
      .filter((grp) => grp.length > 0);

    // Check player's exact grouping OR smart auto-check so fair arrangements always pass
    const playerEval = evaluateHandGroups(remainingGroups, game.wildJokerRank);
    const autoGroups = autoArrangeHand(
      p.hand.filter((c) => c.id !== finishId),
      game.wildJokerRank
    );
    const autoEval = evaluateHandGroups(autoGroups, game.wildJokerRank);

    const bestEval = playerEval.isValidDeclaration ? playerEval : autoEval;
    const finalGroups = playerEval.isValidDeclaration ? remainingGroups : autoGroups;

    const updatedPlayers = game.players.map((pl, idx) =>
      idx === humanSeat
        ? {
            ...pl,
            hand: p.hand.filter((c) => c.id !== finishId),
            groups: finalGroups,
          }
        : pl
    );
    const nextGame = {
      ...game,
      openPile: [...game.openPile, finishCard],
      players: updatedPlayers,
      turnsCount: game.turnsCount + 1,
    };

    if (bestEval.isValidDeclaration) {
      finishMatch(
        nextGame,
        humanSeat,
        'win',
        0,
        'Royal Victory! Your 13-card declaration is 100% VALID!'
      );
    } else {
      // Standard Indian Rummy invalid declaration penalty (80 pts max)
      finishMatch(
        nextGame,
        1,
        'loss',
        MAX_PENALTY_POINTS,
        `Invalid Declaration (${MAX_PENALTY_POINTS} pts penalty). Remember: 2 sequences including 1 Pure Sequence required, all 13 cards grouped validly.`
      );
    }
  };

  const handleDrop = () => {
    if (game.phase === 'finished') return;
    const dropPts = human.turnsTaken === 0 ? FIRST_DROP_POINTS : MIDDLE_DROP_POINTS;
    const updatedPlayers = game.players.map((pl, idx) =>
      idx === humanSeat ? { ...pl, hasDropped: true, score: dropPts } : pl
    );
    finishMatch(
      { ...game, players: updatedPlayers },
      1,
      'drop',
      dropPts,
      `You chose ${human.turnsTaken === 0 ? 'First Drop' : 'Middle Drop'} (${dropPts} pts).`
    );
  };

  const handleNewGame = () => {
    setRewardSummary(null);
    setSelectedIds([]);
    setGame(dealNewGame({ players: buildPlayers(user, totalPlayers) }));
    setStatusLog('Fresh double-deck shuffled! Your turn to draw.');
    playCardSound('flip', soundEnabled);
  };

  const opponents = game.players.slice(1);

  return (
    <div className="mx-auto max-w-7xl px-2 sm:px-4 py-4 space-y-3">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-gold/25 bg-royal-surface/90 px-3 sm:px-4 py-2.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/lobby')}
            className="rounded-lg border border-royal-border bg-royal-obsidian p-1.5 text-gold-light hover:border-gold"
            aria-label="Back to lobby"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="font-display text-xs sm:text-sm font-bold gold-text">{roomName}</div>
            <div className="text-[10px] text-[#A89EB5]">
              Wild Joker: <strong className="text-gold-light">{game.wildJokerRank}</strong> • Turn #{game.turnsCount + 1} • Free Virtual Table
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold ${
              timer <= 10
                ? 'border-red-400/50 bg-red-500/15 text-red-200 animate-pulse'
                : 'border-gold/30 bg-royal-obsidian text-gold-light'
            }`}
          >
            <Clock className="w-3.5 h-3.5" /> {timer}s
          </span>
          <button
            type="button"
            onClick={toggleSound}
            className="rounded-lg border border-royal-border bg-royal-obsidian p-1.5 text-gold-light hover:border-gold"
            aria-label="Toggle sound"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-[#8E849C]" />}
          </button>
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className="rounded-lg border border-royal-border bg-royal-obsidian p-1.5 text-gold-light hover:border-gold"
            aria-label="How to play"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Royal Felt Table Surface (Live Cosmetic Table Background!) */}
      <div
        className="relative rounded-[28px] border-[3px] p-3 sm:p-6 shadow-table overflow-hidden"
        style={{ background: tableStyle.bg, borderColor: tableStyle.border }}
      >
        {/* Inner golden inlay ring */}
        <div
          className="pointer-events-none absolute inset-2.5 rounded-[22px] border border-dashed opacity-35"
          style={{ borderColor: tableStyle.border }}
        />

        {/* Opponents Row */}
        <div className="relative z-10 flex flex-wrap items-center justify-around gap-3 mb-5">
          {opponents.map((op) => {
            const av = AVATAR_STYLES[op.avatarId] || AVATAR_STYLES.royal_king;
            const isActive = game.phase !== 'finished' && game.currentTurnSeat === op.seat;
            return (
              <div
                key={op.id}
                className={`flex items-center gap-2.5 rounded-2xl border px-3 py-2 backdrop-blur-md transition ${
                  isActive
                    ? 'border-gold bg-royal-black/80 shadow-gold ring-1 ring-gold'
                    : 'border-white/15 bg-royal-black/55'
                }`}
              >
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${av.bg} text-lg border border-gold/40`}>
                  {av.emoji}
                </div>
                <div className="leading-tight">
                  <div className="text-xs font-bold text-[#F5EFE0]">{op.displayName}</div>
                  <div className="text-[10px] text-gold-light/85 flex items-center gap-1">
                    {isActive ? (
                      <>
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-glow animate-ping" />
                        Thinking...
                      </>
                    ) : (
                      `${op.hand.length} cards`
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Center Decks Area */}
        <div className="relative z-10 flex flex-wrap items-center justify-center gap-6 sm:gap-10 py-4">
          {/* Wild Joker + Closed Draw Deck */}
          <div className="flex flex-col items-center gap-1.5">
            <div className="relative flex items-center">
              <div className="-rotate-90 -mr-10 opacity-90">
                <PlayingCard
                  card={game.wildIndicator}
                  wildJokerRank={game.wildJokerRank}
                  size="sm"
                  disabled
                />
              </div>
              <PlayingCard
                faceDown
                cardBackId={cardBackId}
                size="lg"
                onClick={() => handleDraw('closed')}
                disabled={!isHumanTurn || game.phase !== 'draw'}
                className={isHumanTurn && game.phase === 'draw' ? 'ring-2 ring-gold animate-pulseGold' : ''}
              />
            </div>
            <span className="rounded-full bg-royal-black/75 border border-gold/30 px-2.5 py-0.5 text-[10px] font-semibold text-gold-light">
              Closed Deck ({game.deck.length}) • Wild: {game.wildJokerRank}
            </span>
          </div>

          {/* Open Discard Pile */}
          <div className="flex flex-col items-center gap-1.5">
            {topOpenCard ? (
              <PlayingCard
                card={topOpenCard}
                wildJokerRank={game.wildJokerRank}
                size="lg"
                onClick={() => handleDraw('open')}
                disabled={!isHumanTurn || game.phase !== 'draw'}
                className={isHumanTurn && game.phase === 'draw' ? 'ring-2 ring-emerald-glow' : ''}
              />
            ) : (
              <div className="w-[78px] h-[114px] rounded-xl border-2 border-dashed border-white/30 flex items-center justify-center text-[10px] text-white/60">
                Empty
              </div>
            )}
            <span className="rounded-full bg-royal-black/75 border border-emerald-glow/40 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-glow">
              Open Pile ({game.openPile.length})
            </span>
          </div>
        </div>

        {/* Live Status Banner */}
        <div className="relative z-10 mx-auto max-w-2xl my-3 rounded-xl border border-gold/25 bg-royal-black/75 px-4 py-2 text-center text-xs font-medium text-gold-light backdrop-blur-sm">
          {statusLog}
        </div>

        {/* Validation Checklist HUD */}
        <div className="relative z-10 flex flex-wrap items-center justify-center gap-2 mb-4 text-[11px]">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-3 py-0.5 font-semibold ${
              handEvaluation.pureCount >= 1
                ? 'border-emerald-glow/60 bg-emerald-deep/80 text-emerald-glow'
                : 'border-white/20 bg-royal-black/60 text-[#D1C8DC]'
            }`}
          >
            {handEvaluation.pureCount >= 1 ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
            Pure Seq: {handEvaluation.pureCount}/1
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-3 py-0.5 font-semibold ${
              handEvaluation.totalSequences >= 2
                ? 'border-emerald-glow/60 bg-emerald-deep/80 text-emerald-glow'
                : 'border-white/20 bg-royal-black/60 text-[#D1C8DC]'
            }`}
          >
            {handEvaluation.totalSequences >= 2 ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
            Sequences: {handEvaluation.totalSequences}/2
          </span>
          <span className="rounded-full border border-gold/40 bg-royal-black/75 px-3 py-0.5 font-bold text-gold-light">
            Live Score: {handEvaluation.points} pts
          </span>
          <span className="rounded-full border border-white/15 bg-royal-black/60 px-3 py-0.5 text-[#CFC6DA]">
            Cards: {human.hand.length}
          </span>
        </div>

        {/* Player's Grouped Hand Area */}
        <div className="relative z-10 rounded-2xl border border-gold/25 bg-royal-black/50 p-3 sm:p-4 backdrop-blur-sm">
          <div className="flex flex-wrap items-end justify-center gap-4 min-h-[124px]">
            {human.groups.map((grp, gIdx) => {
              const cls = classifyGroup(grp, game.wildJokerRank);
              const pillStyle =
                cls.type === 'pure_sequence'
                  ? 'bg-emerald-deep text-emerald-glow border-emerald-glow/50'
                  : cls.type === 'impure_sequence'
                    ? 'bg-gold/20 text-gold-light border-gold/50'
                    : cls.type === 'set'
                      ? 'bg-imperial-purple text-[#E9D5FF] border-imperial-accent/60'
                      : 'bg-red-950/80 text-red-200 border-red-400/40';
              return (
                <div key={`grp_${gIdx}`} className="flex flex-col items-center gap-1.5">
                  <div className="flex items-end">
                    {grp.map((card, cIdx) => (
                      <PlayingCard
                        key={card.id}
                        card={card}
                        wildJokerRank={game.wildJokerRank}
                        selected={selectedIds.includes(card.id)}
                        onClick={() => toggleSelectCard(card.id)}
                        size="md"
                        className={cIdx > 0 ? '-ml-4 sm:-ml-3' : ''}
                      />
                    ))}
                  </div>
                  <span className={`rounded-full border px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${pillStyle}`}>
                    {cls.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Action Buttons Bar */}
        <div className="relative z-10 mt-4 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={handleAutoSort}
            className="btn-ghost-gold text-xs px-3.5 py-2"
          >
            <Layers className="w-3.5 h-3.5" /> Auto Sort
          </button>

          <button
            type="button"
            onClick={handleGroupSelected}
            disabled={selectedIds.length < 2}
            className="btn-ghost-gold text-xs px-3.5 py-2"
          >
            <FolderPlus className="w-3.5 h-3.5" /> Group ({selectedIds.length})
          </button>

          <button
            type="button"
            onClick={handleDiscard}
            disabled={!isHumanTurn || game.phase !== 'discard' || selectedIds.length !== 1}
            className="btn-gold text-xs px-4 py-2"
          >
            <Trash2 className="w-3.5 h-3.5" /> Discard
          </button>

          <button
            type="button"
            onClick={handleDeclare}
            disabled={!isHumanTurn || game.phase !== 'discard' || selectedIds.length !== 1}
            className="btn-emerald text-xs px-4 py-2"
          >
            <Send className="w-3.5 h-3.5" /> Finish & Declare
          </button>

          <button
            type="button"
            onClick={handleDrop}
            disabled={game.phase === 'finished'}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-400/40 bg-red-950/60 px-3.5 py-2 text-xs font-semibold text-red-200 hover:bg-red-900/60 transition disabled:opacity-40"
          >
            <Flag className="w-3.5 h-3.5" /> Drop ({human.turnsTaken === 0 ? 20 : 40} pts)
          </button>
        </div>
      </div>

      {/* Result Showdown Modal */}
      {game.phase === 'finished' && (
        <div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="royal-card max-w-3xl w-full max-h-[88vh] overflow-y-auto p-6 space-y-5 border-gold/50">
            <div className="text-center space-y-2">
              <Trophy
                className={`w-12 h-12 mx-auto ${
                  game.winnerSeat === humanSeat ? 'text-gold' : 'text-[#A89EB5]'
                }`}
              />
              <h2 className="font-display text-2xl sm:text-3xl font-bold gold-text">
                {game.winnerSeat === humanSeat ? 'Royal Victory!' : 'Round Complete'}
              </h2>
              <p className="text-xs text-[#CFC6DA] max-w-lg mx-auto">{game.winReason}</p>
              {rewardSummary && (
                <div className="inline-flex items-center gap-3 rounded-full border border-emerald-glow/40 bg-emerald-deep/60 px-4 py-1 text-xs font-bold text-emerald-glow">
                  <Sparkles className="w-3.5 h-3.5" />
                  +{rewardSummary.chipsDelta} Free Virtual Pts • +{rewardSummary.xpEarned} XP
                </div>
              )}
            </div>

            <div className="space-y-3">
              {game.players.map((p) => (
                <div
                  key={p.id}
                  className={`rounded-xl border p-3.5 space-y-2 ${
                    p.seat === game.winnerSeat
                      ? 'border-gold/60 bg-gold/10'
                      : 'border-royal-border bg-royal-obsidian/80'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#F5EFE0]">
                      {p.displayName}{' '}
                      {p.seat === game.winnerSeat && (
                        <span className="text-gold ml-1">★ WINNER</span>
                      )}
                    </span>
                    <span className="font-bold text-gold-light">{p.score} pts</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {p.hand.slice(0, 13).map((c) => (
                      <PlayingCard
                        key={c.id}
                        card={c}
                        wildJokerRank={game.wildJokerRank}
                        size="sm"
                        disabled
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button type="button" onClick={handleNewGame} className="btn-gold px-7 py-2.5 text-sm">
                <RotateCcw className="w-4 h-4" /> Play Another Hand
              </button>
              <button
                type="button"
                onClick={() => navigate('/lobby')}
                className="btn-ghost-gold px-6 py-2.5 text-sm"
              >
                Back to Lobby
              </button>
            </div>

            {/* Post-match only AdSense unit — never shown over active gameplay */}
            <div className="pt-2">
              <AdBanner slot={AD_SLOTS.postMatch} compact />
            </div>
          </div>
        </div>
      )}

      <HowToPlayModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}
