import assert from 'node:assert/strict';
import {
  createDoubleDeck,
  isPureSequence,
  isImpureSequence,
  isValidSet,
  evaluateHandGroups,
  dealNewGame,
  autoArrangeHand,
} from '../src/lib/rummyEngine.js';

const c = (suit, rank, isPrintedJoker = false, deck = 1) => ({
  id: `${deck}_${suit}_${rank}`,
  suit,
  rank,
  deck,
  isPrintedJoker,
});

// 1. Double deck has 106 cards (104 suited + 2 printed jokers)
const deck = createDoubleDeck();
assert.equal(deck.length, 106, 'Double deck must contain 106 cards');
assert.equal(deck.filter((x) => x.isPrintedJoker).length, 2, 'Double deck must contain 2 printed jokers');

// 2. Pure Sequence tests
assert.equal(isPureSequence([c('spades', '4'), c('spades', '5'), c('spades', '6')]), true);
assert.equal(isPureSequence([c('hearts', 'A'), c('hearts', '2'), c('hearts', '3')]), true); // Ace-low
assert.equal(isPureSequence([c('hearts', 'Q'), c('hearts', 'K'), c('hearts', 'A')]), true); // Ace-high
assert.equal(isPureSequence([c('hearts', 'K'), c('hearts', 'A'), c('hearts', '2')]), false); // Wrap-around invalid
assert.equal(isPureSequence([c('hearts', '4'), c('joker', 'PJ', true), c('hearts', '6')]), false); // PJ breaks purity
assert.equal(isPureSequence([c('hearts', '4'), c('spades', '5'), c('hearts', '6')]), false); // Mixed suits

// 3. Impure Sequence tests (with wild joker rank = '7')
assert.equal(isImpureSequence([c('spades', '4'), c('hearts', '7'), c('spades', '6')], '7'), true);
assert.equal(isImpureSequence([c('clubs', '9'), c('joker', 'PJ', true), c('clubs', 'J')], '7'), true);
assert.equal(isImpureSequence([c('clubs', '9'), c('clubs', '9'), c('joker', 'PJ', true)], '7'), false); // Duplicate rank

// 4. Set validation (strict distinct suits)
assert.equal(isValidSet([c('spades', 'K'), c('hearts', 'K'), c('clubs', 'K')], '7'), true);
assert.equal(isValidSet([c('spades', 'K'), c('hearts', 'K'), c('clubs', 'K'), c('diamonds', 'K')], '7'), true);
assert.equal(isValidSet([c('spades', 'K'), c('spades', 'K', false, 2), c('clubs', 'K')], '7'), false); // Duplicate suit invalid
assert.equal(isValidSet([c('spades', 'K'), c('hearts', 'K'), c('joker', 'PJ', true)], '7'), true); // Joker substitute

// 5. Full 13-card valid declaration
const winningGroups = [
  [c('hearts', 'A'), c('hearts', '2'), c('hearts', '3')], // Pure Seq (3)
  [c('spades', '8'), c('joker', 'PJ', true), c('spades', '10')], // Impure Seq (3)
  [c('clubs', 'K'), c('diamonds', 'K'), c('hearts', 'K')], // Set (3)
  [c('spades', 'Q'), c('hearts', 'Q'), c('clubs', 'Q'), c('diamonds', 'Q')], // Set (4)
];
const winEval = evaluateHandGroups(winningGroups, '7');
assert.equal(winEval.cardCount, 13);
assert.equal(winEval.isValidDeclaration, true);
assert.equal(winEval.points, 0);

// 6. Invalid declaration: 2 impure sequences, NO pure sequence -> capped at 80 pts
const noPureGroups = [
  [c('hearts', 'A'), c('joker', 'PJ', true), c('hearts', '3')],
  [c('spades', '8'), c('diamonds', '7'), c('spades', '10')],
  [c('clubs', 'K'), c('diamonds', 'K'), c('hearts', 'K')],
  [c('spades', 'Q'), c('hearts', 'Q'), c('clubs', 'Q'), c('diamonds', 'Q')],
];
const noPureEval = evaluateHandGroups(noPureGroups, '7');
assert.equal(noPureEval.isValidDeclaration, false);
assert.equal(noPureEval.points, 80); // capped at 80

// 7. Deal integrity check
const game = dealNewGame({
  players: [
    { id: 'p1', displayName: 'One', isHuman: true },
    { id: 'p2', displayName: 'Two', isHuman: false },
    { id: 'p3', displayName: 'Three', isHuman: false },
  ],
});
assert.equal(game.players[0].hand.length, 13);
assert.equal(game.players[1].hand.length, 13);
assert.equal(game.players[2].hand.length, 13);
assert.equal(game.openPile.length, 1);
assert.equal(game.deck.length, 106 - 39 - 1 - 1); // 65 cards remaining

// 8. Auto arrange preserves all 13 cards
const arranged = autoArrangeHand(game.players[0].hand, game.wildJokerRank);
assert.equal(arranged.flat().length, 13);

console.log('ALL DHAN KUBER RUMMY ENGINE TESTS PASSED!');
