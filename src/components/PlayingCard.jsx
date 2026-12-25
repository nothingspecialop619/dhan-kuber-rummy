import React from 'react';
import { Crown } from 'lucide-react';
import { SUIT_SYMBOLS, isJokerCard } from '../lib/rummyEngine';

const CARD_BACK_PRESETS = {
  royal_obsidian_gold: {
    bg: 'linear-gradient(135deg, #1b1429 0%, #09070e 100%)',
    border: '#D4AF37',
    accent: '#F5DA8A',
  },
  emerald_peacock: {
    bg: 'linear-gradient(135deg, #0e6348 0%, #04241a 100%)',
    border: '#E5C25C',
    accent: '#48E5B0',
  },
  purple_lotus: {
    bg: 'linear-gradient(135deg, #4b206d 0%, #1a0829 100%)',
    border: '#F5DA8A',
    accent: '#C084FC',
  },
  maharaja_crimson: {
    bg: 'linear-gradient(135deg, #6e1526 0%, #24050b 100%)',
    border: '#F8E5A7',
    accent: '#F59E0B',
  },
};

export function PlayingCard({
  card,
  wildJokerRank = null,
  selected = false,
  faceDown = false,
  cardBackId = 'royal_obsidian_gold',
  size = 'md', // 'sm' | 'md' | 'lg'
  onClick,
  className = '',
  disabled = false,
  style,
}) {
  const sizeClasses = {
    sm: 'w-[48px] h-[70px] text-[11px] rounded-lg',
    md: 'w-[60px] h-[88px] sm:w-[68px] sm:h-[98px] text-sm rounded-xl',
    lg: 'w-[78px] h-[114px] text-base rounded-xl',
  };

  if (faceDown || !card) {
    const preset = CARD_BACK_PRESETS[cardBackId] || CARD_BACK_PRESETS.royal_obsidian_gold;
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        style={{ background: preset.bg, borderColor: preset.border, ...style }}
        className={`${sizeClasses[size]} relative shrink-0 border-2 shadow-card transition-all duration-200 ${
          onClick && !disabled ? 'cursor-pointer hover:-translate-y-1.5 hover:shadow-gold' : ''
        } ${className}`}
      >
        <div
          className="absolute inset-[4px] rounded-[7px] border border-dashed flex items-center justify-center"
          style={{ borderColor: `${preset.accent}88` }}
        >
          <div
            className="w-5 h-5 rotate-45 border flex items-center justify-center"
            style={{ borderColor: preset.accent }}
          >
            <div className="w-2 h-2" style={{ backgroundColor: preset.accent }} />
          </div>
        </div>
      </button>
    );
  }

  const isRed = card.suit === 'hearts' || card.suit === 'diamonds';
  const isPrinted = Boolean(card.isPrintedJoker);
  const isWild = !isPrinted && isJokerCard(card, wildJokerRank);
  const suitSymbol = SUIT_SYMBOLS[card.suit] || '★';

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      style={style}
      title={
        isPrinted
          ? 'Printed Joker (0 pts)'
          : isWild
            ? `Wild Joker (${card.rank}${suitSymbol} — 0 pts)`
            : `${card.rank}${suitSymbol}`
      }
      className={`${sizeClasses[size]} relative shrink-0 select-none border transition-all duration-200 flex flex-col justify-between p-1.5 shadow-card ${
        isPrinted
          ? 'bg-gradient-to-br from-[#2B1540] via-[#4A2269] to-[#1D0C2B] text-gold-light border-gold'
          : 'bg-gradient-to-br from-[#FFFDF7] to-[#EFE6D2] border-[#C9B78F]'
      } ${
        selected
          ? '-translate-y-3 ring-2 ring-gold shadow-gold-lg border-gold z-20'
          : onClick && !disabled
            ? 'hover:-translate-y-2 hover:border-gold cursor-pointer'
            : ''
      } ${isWild && !selected ? 'ring-1 ring-gold/90' : ''} ${className}`}
    >
      {/* Top-left rank & suit */}
      <div
        className={`flex flex-col items-start leading-none font-bold ${
          isPrinted ? 'text-gold-light' : isRed ? 'text-[#B91C1C]' : 'text-[#16131E]'
        }`}
      >
        <span className={size === 'sm' ? 'text-[11px]' : 'text-[13px] sm:text-[14px]'}>
          {isPrinted ? 'JOKER' : card.rank}
        </span>
        {!isPrinted && (
          <span className={size === 'sm' ? 'text-[10px]' : 'text-xs'}>{suitSymbol}</span>
        )}
      </div>

      {/* Center pip or royal joker */}
      <div className="flex-1 flex items-center justify-center">
        {isPrinted ? (
          <div className="flex flex-col items-center">
            <Crown className={size === 'sm' ? 'w-5 h-5 text-gold' : 'w-7 h-7 text-gold'} />
            <span className="text-[8px] tracking-widest uppercase text-gold-light/90 mt-0.5">
              Royal
            </span>
          </div>
        ) : (
          <span
            className={`${
              size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-4xl' : 'text-2xl sm:text-3xl'
            } leading-none ${isRed ? 'text-[#B91C1C]' : 'text-[#16131E]'}`}
          >
            {suitSymbol}
          </span>
        )}
      </div>

      {/* Wild Joker gold corner ribbon (bottom-left so fanned cards never cover it) */}
      {isWild && (
        <span
          className="absolute bottom-1 left-1 flex items-center gap-0.5 rounded bg-royal-black/90 px-1 py-0.5 text-[8px] font-bold uppercase tracking-wide text-gold-light border border-gold/60 z-10"
          aria-label="Wild Joker"
        >
          ★ W
        </span>
      )}
    </button>
  );
}
