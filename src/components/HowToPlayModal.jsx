import React from 'react';
import { X, CheckCircle2, Sparkles } from 'lucide-react';
import { PlayingCard } from './PlayingCard';

export function HowToPlayModal({ open, onClose }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="royal-card max-w-2xl w-full max-h-[88vh] overflow-y-auto p-6 space-y-5 border-gold/40">
        <div className="flex items-center justify-between border-b border-royal-border pb-3">
          <div>
            <h2 className="font-display text-xl font-bold gold-text">
              Indian 13-Card Rummy Guide
            </h2>
            <p className="font-hindi text-xs text-gold-light/75">भारतीय 13-कार्ड रम्मी के नियम</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-royal-border p-1.5 text-[#CFC6DA] hover:border-gold"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 text-xs text-[#CFC6DA]">
          <div className="rounded-xl border border-emerald-glow/30 bg-emerald-deep/25 p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-emerald-glow font-bold text-sm">
              <CheckCircle2 className="w-4 h-4" /> 1. Pure Sequence (Required — Min 1)
            </div>
            <p>3 or more consecutive cards of the <strong>same suit</strong> without using a printed joker. A-2-3 and Q-K-A are valid (K-A-2 is invalid).</p>
            <div className="flex gap-2">
              <PlayingCard size="sm" card={{ id: 'g1', suit: 'hearts', rank: '4' }} />
              <PlayingCard size="sm" card={{ id: 'g2', suit: 'hearts', rank: '5' }} />
              <PlayingCard size="sm" card={{ id: 'g3', suit: 'hearts', rank: '6' }} />
            </div>
          </div>

          <div className="rounded-xl border border-gold/30 bg-gold/5 p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-gold-light font-bold text-sm">
              <Sparkles className="w-4 h-4 text-gold" /> 2. Impure Sequence (Min 2 Sequences Total)
            </div>
            <p>3 or more same-suit cards where a Printed Joker or Wild Joker fills a gap.</p>
            <div className="flex gap-2">
              <PlayingCard size="sm" card={{ id: 'g4', suit: 'spades', rank: '8' }} />
              <PlayingCard size="sm" card={{ id: 'g5', suit: 'joker', rank: 'PJ', isPrintedJoker: true }} />
              <PlayingCard size="sm" card={{ id: 'g6', suit: 'spades', rank: '10' }} />
            </div>
          </div>

          <div className="rounded-xl border border-imperial-accent/35 bg-imperial-purple/25 p-4 space-y-2.5">
            <div className="font-bold text-sm text-[#D8B4FE]">
              3. Valid Set (3 or 4 Cards)
            </div>
            <p>3 or 4 cards of the <strong>same rank</strong> from <strong>different suits</strong>. Duplicate suits in a set are not allowed.</p>
            <div className="flex gap-2">
              <PlayingCard size="sm" card={{ id: 'g7', suit: 'clubs', rank: 'K' }} />
              <PlayingCard size="sm" card={{ id: 'g8', suit: 'hearts', rank: 'K' }} />
              <PlayingCard size="sm" card={{ id: 'g9', suit: 'diamonds', rank: 'K' }} />
            </div>
          </div>

          <ul className="space-y-1.5 list-disc pl-5 text-[12px] text-[#BFB5CC]">
            <li><strong>To Win (Valid Declare):</strong> Arrange all 13 cards into valid groups with at least 2 sequences, of which at least 1 is a Pure Sequence.</li>
            <li><strong>Card Points:</strong> Jokers = 0, A/K/Q/J/10 = 10 pts, 2–9 = face value. Maximum penalty per hand is capped at <strong>80 pts</strong>.</li>
            <li><strong>Drops:</strong> First Drop = 20 pts (before drawing), Middle Drop = 40 pts.</li>
          </ul>
        </div>

        <div className="flex justify-end pt-2">
          <button type="button" onClick={onClose} className="btn-gold text-sm">
            Got It!
          </button>
        </div>
      </div>
    </div>
  );
}
