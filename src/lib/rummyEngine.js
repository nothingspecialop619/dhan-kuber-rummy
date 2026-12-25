/**
 * DHAN KUBER RUMMY — Indian 13-Card Rummy Engine
 * Pure, deterministic, unit-testable rules implementation supporting:
 * - Double deck (106 cards) with CSPRNG Fisher-Yates shuffle
 * - Wild joker & printed joker rules (Ace becomes wild if PJ is cut)
 * - Natural-position wild joker recognition inside Pure Sequences
 * - Ace-low (A-2-3) and Ace-high (Q-K-A) sequences, rejecting wrap-around (K-A-2)
 * - Strict Set rules (3-4 cards, same rank, strictly distinct suits)
 * - Full 13-card declaration validation & 80-point capped deadwood scoring
 * - Automatic intelligent sorting & smart AI opponent decision logic
 */

export const SUITS = ['spades', 'hearts', 'diamonds', 'clubs'];
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export const SUIT_SYMBOLS = {
  spades: '♠',
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
  joker: '★',
};

export const SUIT_ORDER = {
  spades: 0,
  hearts: 1,
  clubs: 2,
  diamonds: 3,
  joker: 4,
};

export const RANK_LOW = {
  A: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7, 8: 8, 9: 9, 10: 10, J: 11, Q: 12, K: 13,
};

export const RANK_HIGH = {
  2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7, 8: 8, 9: 9, 10: 10, J: 11, Q: 12, K: 13, A: 14,
};

export const MAX_PENALTY_POINTS = 80;
export const FIRST_DROP_POINTS = 20;
export const MIDDLE_DROP_POINTS = 40;

export function createDoubleDeck() {
  const deck = [];
  for (let d = 1; d <= 2; d++) {
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        deck.push({
          id: `${d}_${suit}_${rank}`,
          suit,
          rank,
          deck: d,
          isPrintedJoker: false,
        });
      }
    }
    deck.push({
      id: `${d}_joker_PJ`,
      suit: 'joker',
      rank: 'PJ',
      deck: d,
      isPrintedJoker: true,
    });
  }
  return deck;
}

export function secureShuffle(items) {
  const arr = [...items];
  const getRandomInt = (max) => {
    if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
      const buf = new Uint32Array(1);
      globalThis.crypto.getRandomValues(buf);
      return buf[0] % max;
    }
    return Math.floor(Math.random() * max);
  };
  for (let i = arr.length - 1; i > 0; i--) {
    const j = getRandomInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function isJokerCard(card, wildJokerRank) {
  if (!card) return false;
  return Boolean(card.isPrintedJoker || (wildJokerRank && card.rank === wildJokerRank));
}

export function getCardPointValue(card, wildJokerRank) {
  if (!card || isJokerCard(card, wildJokerRank)) return 0;
  if (['A', 'K', 'Q', 'J', '10'].includes(card.rank)) return 10;
  const num = Number(card.rank);
  return Number.isFinite(num) ? num : 0;
}

/**
 * Checks if cards form consecutive ranks of the same suit with zero printed jokers.
 * Note: Wild-joker-ranked cards ARE allowed in their natural rank & suit inside a Pure Sequence.
 */
export function isPureSequence(cards) {
  if (!Array.isArray(cards) || cards.length < 3) return false;
  if (cards.some((c) => c.isPrintedJoker)) return false;

  const suit = cards[0].suit;
  if (suit === 'joker' || !cards.every((c) => c.suit === suit)) return false;

  const checkOrder = (rankMap) => {
    const vals = cards.map((c) => rankMap[c.rank]).sort((a, b) => a - b);
    for (let i = 1; i < vals.length; i++) {
      if (vals[i] !== vals[i - 1] + 1) return false;
    }
    return true;
  };

  return checkOrder(RANK_LOW) || checkOrder(RANK_HIGH);
}

/**
 * Checks if cards form a valid Impure Sequence (3+ cards, same suit for non-jokers,
 * gaps fillable by available jokers, no duplicate ranks).
 */
export function isImpureSequence(cards, wildJokerRank) {
  if (!Array.isArray(cards) || cards.length < 3) return false;

  const nonJokers = cards.filter((c) => !isJokerCard(c, wildJokerRank));
  const jokerCount = cards.length - nonJokers.length;

  // All jokers (e.g. 3 jokers) cannot form a pure sequence; treated as impure sequence.
  if (nonJokers.length === 0) return jokerCount >= 3;

  const suit = nonJokers[0].suit;
  if (suit === 'joker' || !nonJokers.every((c) => c.suit === suit)) return false;

  if (nonJokers.length === 1) return true; // e.g., [5♥, Joker, Joker]

  const canFill = (rankMap) => {
    const vals = nonJokers.map((c) => rankMap[c.rank]).sort((a, b) => a - b);
    let gapsNeeded = 0;
    for (let i = 1; i < vals.length; i++) {
      const diff = vals[i] - vals[i - 1];
      if (diff === 0) return false; // duplicate rank invalid in sequence
      gapsNeeded += diff - 1;
    }
    return gapsNeeded <= jokerCount;
  };

  return canFill(RANK_LOW) || canFill(RANK_HIGH);
}

/**
 * Checks if cards form a valid Set (3 or 4 cards, same rank, strictly distinct suits).
 */
export function isValidSet(cards, wildJokerRank) {
  if (!Array.isArray(cards) || cards.length < 3 || cards.length > 4) return false;

  const nonJokers = cards.filter((c) => !isJokerCard(c, wildJokerRank));
  if (nonJokers.length === 0) return false; // need at least one non-joker card to anchor rank

  const targetRank = nonJokers[0].rank;
  const suitsSeen = new Set();
  for (const c of nonJokers) {
    if (c.rank !== targetRank) return false;
    if (suitsSeen.has(c.suit)) return false; // duplicate suit invalid in Indian Rummy set
    suitsSeen.add(c.suit);
  }
  return true;
}

/**
 * Classifies a single group of cards.
 */
export function classifyGroup(cards, wildJokerRank) {
  if (!cards || cards.length === 0) {
    return { type: 'empty', valid: false, label: 'Empty', points: 0 };
  }
  if (isPureSequence(cards)) {
    return { type: 'pure_sequence', valid: true, label: 'Pure Sequence', points: 0 };
  }
  if (isImpureSequence(cards, wildJokerRank)) {
    return { type: 'impure_sequence', valid: true, label: 'Impure Sequence', points: 0 };
  }
  if (isValidSet(cards, wildJokerRank)) {
    return { type: 'set', valid: true, label: 'Set', points: 0 };
  }
  const rawPts = cards.reduce((sum, c) => sum + getCardPointValue(c, wildJokerRank), 0);
  return { type: 'invalid', valid: false, label: 'Invalid', points: rawPts };
}

/**
 * Full Indian 13-Card Rummy evaluation across a player's groups.
 */
export function evaluateHandGroups(groups, wildJokerRank) {
  const nonEmpty = (groups || []).filter((g) => Array.isArray(g) && g.length > 0);
  const allCards = nonEmpty.flat();
  const groupResults = nonEmpty.map((cards) => ({
    cards,
    ...classifyGroup(cards, wildJokerRank),
  }));

  const pureCount = groupResults.filter((g) => g.type === 'pure_sequence').length;
  const impureCount = groupResults.filter((g) => g.type === 'impure_sequence').length;
  const totalSequences = pureCount + impureCount;
  const setCount = groupResults.filter((g) => g.type === 'set').length;
  const allGroupsValid = groupResults.length > 0 && groupResults.every((g) => g.valid);

  const isValidDeclaration =
    allCards.length === 13 &&
    pureCount >= 1 &&
    totalSequences >= 2 &&
    allGroupsValid;

  // Standard Indian Rummy deadwood scoring
  let rawPoints = 0;
  if (isValidDeclaration) {
    rawPoints = 0;
  } else if (pureCount === 0) {
    rawPoints = allCards.reduce((sum, c) => sum + getCardPointValue(c, wildJokerRank), 0);
  } else if (totalSequences < 2) {
    // Only pure sequence(s) are exempt until at least 2 sequences exist
    rawPoints = groupResults
      .filter((g) => g.type !== 'pure_sequence')
      .reduce((sum, g) => sum + g.cards.reduce((s, c) => s + getCardPointValue(c, wildJokerRank), 0), 0);
  } else {
    // Both sequences met: only invalid groups count
    rawPoints = groupResults
      .filter((g) => !g.valid)
      .reduce((sum, g) => sum + g.cards.reduce((s, c) => s + getCardPointValue(c, wildJokerRank), 0), 0);
  }

  return {
    cardCount: allCards.length,
    groupResults,
    pureCount,
    impureCount,
    totalSequences,
    setCount,
    allGroupsValid,
    isValidDeclaration,
    points: Math.min(MAX_PENALTY_POINTS, rawPoints),
  };
}

/**
 * Sorts a flat list of cards nicely by suit, rank, and jokers at the end.
 */
export function sortCards(cards, wildJokerRank) {
  return [...cards].sort((a, b) => {
    const aIsJ = a.isPrintedJoker ? 1 : 0;
    const bIsJ = b.isPrintedJoker ? 1 : 0;
    if (aIsJ !== bIsJ) return aIsJ - bIsJ;

    const sDiff = (SUIT_ORDER[a.suit] ?? 9) - (SUIT_ORDER[b.suit] ?? 9);
    if (sDiff !== 0) return sDiff;

    const rDiff = (RANK_LOW[a.rank] ?? 99) - (RANK_LOW[b.rank] ?? 99);
    if (rDiff !== 0) return rDiff;

    return (a.deck || 1) - (b.deck || 1);
  });
}

/**
 * Automatically organizes a player's hand into smart groups:
 * Pure/impure suit sequences first, then sets, then remaining cards.
 */
export function autoArrangeHand(cards, wildJokerRank) {
  const remaining = new Map(cards.map((c) => [c.id, c]));
  const take = (id) => {
    const c = remaining.get(id);
    if (c) remaining.delete(id);
    return c;
  };
  const groups = [];

  // 1. Find Pure Sequences (same suit, consecutive >= 3, non-printed jokers)
  for (const suit of SUITS) {
    let keepSearching = true;
    while (keepSearching) {
      keepSearching = false;
      const suitCards = [...remaining.values()]
        .filter((c) => c.suit === suit && !c.isPrintedJoker)
        .sort((a, b) => RANK_LOW[a.rank] - RANK_LOW[b.rank]);

      // Build unique-rank chains
      const unique = [];
      for (const c of suitCards) {
        if (!unique.some((u) => u.rank === c.rank)) unique.push(c);
      }

      // Check A-high sequence Q-K-A first if present
      const q = unique.find((c) => c.rank === 'Q');
      const k = unique.find((c) => c.rank === 'K');
      const a = unique.find((c) => c.rank === 'A');
      if (q && k && a) {
        const j = unique.find((c) => c.rank === 'J');
        const seq = j ? [j, q, k, a] : [q, k, a];
        groups.push(seq.map((c) => take(c.id)));
        keepSearching = true;
        continue;
      }

      let best = [];
      let cur = [];
      for (const c of unique) {
        if (cur.length === 0 || RANK_LOW[c.rank] === RANK_LOW[cur[cur.length - 1].rank] + 1) {
          cur.push(c);
        } else {
          if (cur.length > best.length) best = cur;
          cur = [c];
        }
      }
      if (cur.length > best.length) best = cur;

      if (best.length >= 3) {
        groups.push(best.map((c) => take(c.id)));
        keepSearching = true;
      }
    }
  }

  // 2. Find Natural Sets (3-4 same rank, distinct suits, non-joker preferred)
  for (const rank of RANKS) {
    if (rank === wildJokerRank) continue;
    const candidates = [...remaining.values()].filter(
      (c) => c.rank === rank && !c.isPrintedJoker
    );
    const bySuit = [];
    const seen = new Set();
    for (const c of candidates) {
      if (!seen.has(c.suit)) {
        seen.add(c.suit);
        bySuit.push(c);
      }
    }
    if (bySuit.length >= 3) {
      groups.push(bySuit.slice(0, 4).map((c) => take(c.id)));
    }
  }

  // 3. Form Impure Sequences using pairs + available jokers
  const jokers = [...remaining.values()].filter((c) => isJokerCard(c, wildJokerRank));
  for (const suit of SUITS) {
    if (jokers.length === 0) break;
    const suitCards = [...remaining.values()]
      .filter((c) => c.suit === suit && !isJokerCard(c, wildJokerRank))
      .sort((a, b) => RANK_LOW[a.rank] - RANK_LOW[b.rank]);
    for (let i = 0; i < suitCards.length - 1; i++) {
      const c1 = suitCards[i];
      const c2 = suitCards[i + 1];
      if (!remaining.has(c1.id) || !remaining.has(c2.id)) continue;
      const diff = RANK_LOW[c2.rank] - RANK_LOW[c1.rank];
      if (diff === 1 || diff === 2) {
        const j = jokers.find((jk) => remaining.has(jk.id));
        if (j) {
          groups.push([take(c1.id), take(c2.id), take(j.id)]);
          break;
        }
      }
    }
  }

  // 4. Remaining cards grouped by suit + jokers group
  const rest = [...remaining.values()];
  const restJokers = rest.filter((c) => isJokerCard(c, wildJokerRank));
  const restNonJokers = rest.filter((c) => !isJokerCard(c, wildJokerRank));

  for (const suit of SUITS) {
    const sCards = restNonJokers
      .filter((c) => c.suit === suit)
      .sort((a, b) => RANK_LOW[a.rank] - RANK_LOW[b.rank]);
    if (sCards.length > 0) groups.push(sCards);
  }
  if (restJokers.length > 0) groups.push(restJokers);

  return groups;
}

/**
 * Deals a brand new 13-card Indian Rummy game state.
 */
export function dealNewGame({ players, seedHostSeat = 0 }) {
  const deck = secureShuffle(createDoubleDeck());
  const wildIndicator = deck.pop();
  const wildJokerRank = wildIndicator.isPrintedJoker ? 'A' : wildIndicator.rank;

  const dealtPlayers = players.map((p, idx) => {
    const hand = sortCards(deck.splice(0, 13), wildJokerRank);
    return {
      ...p,
      seat: idx,
      hand,
      groups: p.isHuman ? [hand] : autoArrangeHand(hand, wildJokerRank),
      hasDropped: false,
      dropType: null,
      turnsTaken: 0,
      score: 0,
    };
  });

  const firstOpen = deck.pop();
  return {
    id: `match_${Date.now()}`,
    deck,
    openPile: [firstOpen],
    wildIndicator,
    wildJokerRank,
    players: dealtPlayers,
    currentTurnSeat: seedHostSeat,
    phase: 'draw', // 'draw' | 'discard' | 'finished'
    turnsCount: 0,
    startedAt: Date.now(),
    winnerSeat: null,
    winReason: null,
  };
}

/**
 * Smart Bot AI Decision:
 * - Evaluates whether to take open discard card (if joker or connects with hand).
 * - After drawing, picks the highest-point deadwood card least connected to sequences/sets.
 * - Automatically declares if valid 13-card hand is achieved.
 */
export function botChooseDrawSource(botHand, topOpenCard, wildJokerRank, difficulty = 'royal') {
  if (!topOpenCard) return 'closed';
  if (isJokerCard(topOpenCard, wildJokerRank)) return 'open';

  if (difficulty === 'beginner') {
    return Math.random() < 0.25 ? 'open' : 'closed';
  }

  const sameSuitNear = botHand.some(
    (c) =>
      !isJokerCard(c, wildJokerRank) &&
      c.suit === topOpenCard.suit &&
      Math.abs(RANK_LOW[c.rank] - RANK_LOW[topOpenCard.rank]) <= 2
  );
  const sameRank = botHand.filter(
    (c) => !isJokerCard(c, wildJokerRank) && c.rank === topOpenCard.rank
  ).length;

  if (difficulty === 'master' && (sameSuitNear || sameRank >= 2)) return 'open';
  if (difficulty === 'royal' && (sameSuitNear || sameRank >= 1) && Math.random() < 0.65) return 'open';
  return 'closed';
}

export function botChooseDiscardAndCheckDeclare(botHand14, wildJokerRank) {
  // Check if discarding any single card yields a valid 13-card declaration
  for (let i = 0; i < botHand14.length; i++) {
    const candidate13 = botHand14.filter((_, idx) => idx !== i);
    const groups = autoArrangeHand(candidate13, wildJokerRank);
    const ev = evaluateHandGroups(groups, wildJokerRank);
    if (ev.isValidDeclaration) {
      return {
        shouldDeclare: true,
        discardCard: botHand14[i],
        arrangedGroups: groups,
        evaluation: ev,
      };
    }
  }

  // Otherwise discard the least useful highest-value non-joker card
  const arranged = autoArrangeHand(botHand14, wildJokerRank);
  const evalResult = evaluateHandGroups(arranged, wildJokerRank);

  let worstCard = null;
  let worstScore = -1;

  for (const g of evalResult.groupResults) {
    if (g.valid) continue;
    for (const c of g.cards) {
      if (isJokerCard(c, wildJokerRank)) continue;
      const pts = getCardPointValue(c, wildJokerRank);
      const hasNeighbor = botHand14.some(
        (o) =>
          o.id !== c.id &&
          !isJokerCard(o, wildJokerRank) &&
          ((o.suit === c.suit && Math.abs(RANK_LOW[o.rank] - RANK_LOW[c.rank]) <= 2) ||
            o.rank === c.rank)
      );
      const score = pts + (hasNeighbor ? -6 : 8);
      if (score > worstScore) {
        worstScore = score;
        worstCard = c;
      }
    }
  }

  if (!worstCard) {
    worstCard =
      botHand14.find((c) => !isJokerCard(c, wildJokerRank)) || botHand14[botHand14.length - 1];
  }

  const remaining13 = botHand14.filter((c) => c.id !== worstCard.id);
  return {
    shouldDeclare: false,
    discardCard: worstCard,
    arrangedGroups: autoArrangeHand(remaining13, wildJokerRank),
    evaluation: evaluateHandGroups(autoArrangeHand(remaining13, wildJokerRank), wildJokerRank),
  };
}
