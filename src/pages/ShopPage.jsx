import React, { useState } from 'react';
import { Sparkles, Check, Coins, ShieldCheck, Palette, Gem, Crown, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { COSMETICS_CATALOG } from '../lib/mockData';
import { PlayingCard } from '../components/PlayingCard';
import { AdBanner } from '../components/AdBanner';
import {
  AD_SLOTS,
  DIAMOND_PACKS,
  ROYAL_PASS_DIAMOND_COST,
  isMerchantGatewayConfigured,
} from '../lib/monetization';
import { useNavigate } from 'react-router-dom';

const CATEGORIES = [
  { id: 'all', label: 'All Cosmetics' },
  { id: 'card_back', label: 'Card Backs' },
  { id: 'table_background', label: 'Table Themes' },
  { id: 'avatar', label: 'Avatars' },
  { id: 'badge', label: 'Badges' },
  { id: 'theme', label: 'Visual Themes' },
  { id: 'diamonds', label: 'Shahi Diamonds & Royal Pass' },
];

const RARITY_STYLES = {
  common: 'text-[#CFC6DA] border-royal-border bg-royal-obsidian',
  rare: 'text-emerald-glow border-emerald-glow/40 bg-emerald-deep/50',
  epic: 'text-[#D8B4FE] border-imperial-accent/50 bg-imperial-purple/60',
  royal: 'text-gold-light border-gold/60 bg-gold/15',
};

export function ShopPage() {
  const { user } = useAuth();
  const {
    unlockCosmetic,
    equipCosmetic,
    simulateDiamondPackCheckout,
    activateRoyalPassWithDiamonds,
    pushToast,
  } = useStore();
  const { lang, t } = useLanguage();
  const navigate = useNavigate();
  const [category, setCategory] = useState('all');

  const handleDiamondPack = (packId) => {
    if (!user) {
      navigate('/auth', { state: { from: '/shop' } });
      return;
    }
    if (isMerchantGatewayConfigured) {
      pushToast('Invoke Supabase Edge Function diamond-checkout with your live Razorpay key.', 'gold');
      return;
    }
    simulateDiamondPackCheckout(packId);
  };

  const items =
    category === 'all'
      ? COSMETICS_CATALOG
      : COSMETICS_CATALOG.filter((c) => c.category === category);

  const isEquipped = (item) => {
    if (!user) return false;
    if (item.category === 'card_back') return user.equippedCardBack === item.id;
    if (item.category === 'table_background') return user.equippedTable === item.id;
    if (item.category === 'badge') return user.equippedBadge === item.id;
    if (item.category === 'theme') return user.equippedTheme === item.id;
    if (item.category === 'avatar') return user.avatarId === item.avatarKey;
    return false;
  };

  const isOwned = (item) => item.isDefault || (user?.ownedCosmetics || []).includes(item.id);

  const handleAction = (item) => {
    if (!user) {
      navigate('/auth', { state: { from: '/shop' } });
      return;
    }
    if (isOwned(item)) {
      equipCosmetic(item.id);
    } else {
      const res = unlockCosmetic(item.id);
      if (res.success) equipCosmetic(item.id);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-gold">
            <Palette className="w-4 h-4" /> Optional Visual Customization
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold gold-text">
            Royal Cosmetic Shop
          </h1>
          <p className="text-xs sm:text-sm text-[#BEB5CA] max-w-xl">
            Personalize your card backs, table felt, avatars, and badges using free virtual points. Equipped items appear live on your Rummy table!
          </p>
        </div>

        <div className="flex flex-col items-start md:items-end gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-glow/35 bg-emerald-deep/40 px-3 py-1 text-[11px] font-semibold text-emerald-glow">
            <ShieldCheck className="w-3.5 h-3.5" /> {t.common.freeOnly}
          </div>
          {user && (
            <div className="flex items-center gap-4 text-sm font-bold">
              <span className="inline-flex items-center gap-1.5 text-gold-light">
                <Coins className="w-4 h-4 text-gold" /> {(user.virtualChips || 0).toLocaleString()} Free Pts
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#C084FC]">
                <Gem className="w-4 h-4 text-[#C084FC]" /> {(user.shahiDiamonds || 0).toLocaleString()} Diamonds
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCategory(c.id)}
            className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
              category === c.id
                ? 'border-gold bg-gold/20 text-gold-light'
                : 'border-royal-border bg-royal-surface text-[#B8AFC4] hover:border-gold/40'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* BGMI-Style Dual-Currency Store: Shahi Diamonds & Ad-Free Royal Pass */}
      {category === 'diamonds' ? (
        <div className="space-y-6">
          <div className="royal-card p-5 border-[#C084FC]/40 bg-gradient-to-r from-imperial-purple/35 via-royal-surface to-royal-obsidian flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#D8B4FE]">
                <Lock className="w-3.5 h-3.5" /> BGMI UC-Style Strict Separation
              </div>
              <p className="text-xs text-[#CFC6DA] max-w-2xl leading-relaxed">
                <strong>Shahi Diamonds</strong> unlock <strong>only visual cosmetics</strong> (skins, table themes, badges, avatars) and the <strong>Ad-Free Royal Pass</strong>. They can <strong>never</strong> be converted into Rummy chips, entry fees, betting credits, or real money.
              </p>
            </div>
            <span className="rounded-full border border-gold/35 bg-gold/10 px-3 py-1 text-[10px] font-bold text-gold-light shrink-0">
              {isMerchantGatewayConfigured ? 'Razorpay Merchant Live' : 'Demo Checkout Preview'}
            </span>
          </div>

          {/* Royal Pass Card */}
          <div className="royal-card card-shimmer p-6 sm:p-7 border-gold/45 bg-gradient-to-br from-gold/15 via-imperial-purple/35 to-emerald-deep/25 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-gold-light">
                <Crown className="w-4 h-4 text-gold" /> Season 1 • Royal Pass
              </div>
              <h2 className="font-display text-2xl font-bold gold-text">
                Ad-Free Experience + 3 Exclusive Royal Skins
              </h2>
              <p className="text-xs text-[#CFC6DA] max-w-xl">
                Removes all display banners across the site and immediately unlocks <em>Maharaja Crimson Silk</em> card back, <em>Imperial Amethyst Court</em> table felt, and the <em>Kuber Crown</em> badge. Zero gameplay advantage!
              </p>
            </div>
            {user?.royalPassActive ? (
              <span className="inline-flex items-center gap-2 rounded-xl border border-emerald-glow/50 bg-emerald-deep/75 px-5 py-3 text-sm font-bold text-emerald-glow shrink-0">
                <Check className="w-4 h-4" /> Royal Pass Active
              </span>
            ) : (
              <button
                type="button"
                onClick={() => (user ? activateRoyalPassWithDiamonds() : navigate('/auth'))}
                className="btn-gold px-6 py-3 text-sm shrink-0"
              >
                <Gem className="w-4 h-4" /> Activate ({ROYAL_PASS_DIAMOND_COST} Diamonds)
              </button>
            )}
          </div>

          {/* Diamond Packs Grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {DIAMOND_PACKS.map((pack) => (
              <div key={pack.id} className="royal-card p-5 border-[#C084FC]/30 flex flex-col justify-between space-y-5 text-center hover:border-[#C084FC] transition">
                <div className="space-y-3">
                  <span className="inline-block rounded-full border border-[#C084FC]/40 bg-imperial-purple/60 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#E9D5FF]">
                    {pack.tag}
                  </span>
                  <div className="flex items-center justify-center gap-1.5 font-display text-3xl font-extrabold text-[#F5EFE0]">
                    <Gem className="w-7 h-7 text-[#C084FC]" />
                    {pack.diamonds}
                  </div>
                  {pack.bonus > 0 ? (
                    <div className="text-xs font-semibold text-emerald-glow">+{pack.bonus} Bonus Diamonds</div>
                  ) : (
                    <div className="text-xs text-[#8E849C]">Cosmetic-only currency</div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleDiamondPack(pack.id)}
                  className="btn-gold w-full py-2.5 text-xs"
                >
                  {isMerchantGatewayConfigured ? `Buy for ₹${pack.priceInr}` : `Demo Pack (₹${pack.priceInr})`}
                </button>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-center text-[#9A90A8]">
            Production payments require a verified merchant gateway (Razorpay / Cashfree) with HMAC webhook signature checks via{' '}
            <code>supabase/functions/diamond-checkout/index.ts</code> — never static personal UPI QR codes.
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {items.map((item) => {
          const owned = isOwned(item);
          const equipped = isEquipped(item);
          return (
            <div
              key={item.id}
              className={`royal-card p-5 flex flex-col justify-between space-y-5 transition hover:-translate-y-0.5 ${
                equipped ? 'border-gold shadow-gold' : 'border-gold/20 hover:border-gold/45'
              }`}
            >
              {/* Visual Preview */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${RARITY_STYLES[item.rarity]}`}>
                    {item.rarity}
                  </span>
                  <span className="text-[10px] uppercase tracking-wider text-[#A89EB5]">
                    {item.category.replace('_', ' ')}
                  </span>
                </div>

                <div className="h-36 rounded-2xl border border-gold/20 bg-royal-obsidian/80 flex items-center justify-center overflow-hidden p-4">
                  {item.category === 'card_back' && (
                    <PlayingCard faceDown cardBackId={item.id} size="lg" disabled />
                  )}
                  {item.category === 'table_background' && (
                    <div
                      className="w-full h-full rounded-2xl border-2 flex items-center justify-center text-xs font-display font-bold text-gold-light shadow-inner"
                      style={{ background: item.preview.bg, borderColor: item.preview.border }}
                    >
                      Royal Felt Preview
                    </div>
                  )}
                  {item.category === 'avatar' && (
                    <div
                      className="w-20 h-20 rounded-2xl border-2 border-gold flex items-center justify-center text-4xl shadow-gold"
                      style={{ background: item.preview.bg }}
                    >
                      {item.preview.emoji}
                    </div>
                  )}
                  {item.category === 'badge' && (
                    <div className="flex items-center gap-2 rounded-full border border-gold/50 bg-gold/10 px-5 py-2.5 text-sm font-bold text-gold-light">
                      <span className="text-xl">{item.preview.icon}</span>
                      <span>{item.preview.label}</span>
                    </div>
                  )}
                  {item.category === 'theme' && (
                    <div className="flex items-center gap-3">
                      <span className="h-12 w-12 rounded-xl border border-white/20" style={{ background: item.preview.primary }} />
                      <span className="h-12 w-12 rounded-xl border border-white/20" style={{ background: item.preview.secondary }} />
                      <span className="h-12 w-12 rounded-xl border border-white/20" style={{ background: item.preview.accent }} />
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="font-display text-base font-bold text-[#F5EFE0]">
                    {lang === 'hi' ? item.nameHi : item.nameEn}
                  </h3>
                  <p className="text-xs text-[#A89EB5] mt-1 leading-relaxed">
                    {lang === 'hi' ? item.descHi : item.descEn}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-royal-border/60">
                <div className="text-xs font-bold text-gold-light">
                  {item.virtualCost === 0 ? (
                    <span className="text-emerald-glow">Free Default</span>
                  ) : (
                    <span className="inline-flex items-center gap-1">
                      <Coins className="w-3.5 h-3.5 text-gold" /> {item.virtualCost.toLocaleString()} pts
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleAction(item)}
                  className={
                    equipped
                      ? 'inline-flex items-center gap-1.5 rounded-xl border border-emerald-glow/50 bg-emerald-deep/70 px-4 py-2 text-xs font-bold text-emerald-glow'
                      : owned
                        ? 'btn-ghost-gold px-4 py-2 text-xs'
                        : 'btn-gold px-4 py-2 text-xs'
                  }
                >
                  {equipped ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Equipped
                    </>
                  ) : owned ? (
                    'Equip'
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" /> Unlock
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
      )}

      <AdBanner slot={AD_SLOTS.shopBanner} />
    </div>
  );
}
