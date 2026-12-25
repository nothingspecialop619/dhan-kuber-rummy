import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Play,
  Coins,
  Gift,
  Trophy,
  Flame,
  TrendingUp,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { ACHIEVEMENTS_CATALOG, AVATAR_STYLES, COSMETICS_CATALOG, DAILY_STREAK_REWARDS } from '../lib/mockData';
import { AdBanner } from '../components/AdBanner';
import { AD_SLOTS } from '../lib/monetization';

export function DashboardPage() {
  const { user } = useAuth();
  const { canClaimDaily, claimDailyReward, redeemPromoCode, userMatches } = useStore();
  const { lang } = useLanguage();
  const [promoInput, setPromoInput] = useState('');
  const [promoMsg, setPromoMsg] = useState(null);

  if (!user) return null;

  const avatar = AVATAR_STYLES[user.avatarId] || AVATAR_STYLES.royal_king;
  const badge = COSMETICS_CATALOG.find((c) => c.id === user.equippedBadge);
  const winRate =
    user.matchesPlayed > 0 ? Math.round((user.matchesWon / user.matchesPlayed) * 100) : 0;
  const xpIntoLevel = (user.xp || 0) % 400;
  const xpPct = Math.round((xpIntoLevel / 400) * 100);
  const nextDailyDay = (user.loginStreak % 7) + 1;

  const handlePromo = (e) => {
    e.preventDefault();
    const res = redeemPromoCode(promoInput);
    if (res.error) {
      setPromoMsg({ type: 'error', text: res.error });
    } else {
      setPromoMsg({ type: 'ok', text: `+${res.amount} virtual points added!` });
      setPromoInput('');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-8">
      {/* Royal Welcome Banner */}
      <div className="royal-card card-shimmer p-6 sm:p-8 border-gold/30 bg-gradient-to-r from-imperial-purple/40 via-royal-surface to-emerald-deep/35">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-2 border-gold/60 bg-gradient-to-br ${avatar.bg} text-3xl shadow-gold`}>
              {avatar.emoji}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-display text-2xl sm:text-3xl font-bold gold-text">
                  {lang === 'hi' ? `नमस्ते, ${user.displayName}` : `Welcome, ${user.displayName}`}
                </h1>
                {badge && (
                  <span className="rounded-full border border-gold/40 bg-gold/10 px-2.5 py-0.5 text-[11px] font-semibold text-gold-light">
                    {badge.preview.icon} {badge.nameEn}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#CFC6DA] mt-1">
                @{user.username} • Level {user.level} • {xpIntoLevel}/400 XP to Level {user.level + 1}
              </p>
              <div className="mt-2 h-1.5 w-48 max-w-full rounded-full bg-royal-black/70 overflow-hidden">
                <div className="h-full bg-gradient-to-r from-gold-deep via-gold to-gold-light" style={{ width: `${xpPct}%` }} />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link to="/lobby?mode=practice" className="btn-gold px-6 py-3 text-sm">
              <Play className="w-4 h-4 fill-current" /> Play 13-Card Rummy
            </Link>
            <Link to="/jetpack" className="btn-emerald px-5 py-3 text-sm">
              <Flame className="w-4 h-4" /> Jetpack Dash
            </Link>
            <Link to="/lobby?tab=private" className="btn-ghost-gold px-5 py-3 text-sm">
              Create Private Room
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="royal-card p-5 border-gold/25">
          <div className="flex items-center justify-between text-xs text-[#A89EB5]">
            <span>Virtual Balance</span>
            <Coins className="w-4 h-4 text-gold" />
          </div>
          <div className="font-display text-2xl font-bold text-gold-light mt-2">
            {(user.virtualChips || 0).toLocaleString()}
          </div>
          <div className="text-[10px] text-emerald-glow mt-1">Free entertainment points</div>
        </div>

        <div className="royal-card p-5 border-emerald-glow/25">
          <div className="flex items-center justify-between text-xs text-[#A89EB5]">
            <span>Matches Won</span>
            <Trophy className="w-4 h-4 text-emerald-glow" />
          </div>
          <div className="font-display text-2xl font-bold text-[#F5EFE0] mt-2">
            {user.matchesWon || 0}{' '}
            <span className="text-sm font-normal text-[#8E849C]">/ {user.matchesPlayed || 0}</span>
          </div>
          <div className="text-[10px] text-[#B8AFC4] mt-1">Total games played</div>
        </div>

        <div className="royal-card p-5">
          <div className="flex items-center justify-between text-xs text-[#A89EB5]">
            <span>Win Rate</span>
            <TrendingUp className="w-4 h-4 text-gold" />
          </div>
          <div className="font-display text-2xl font-bold text-[#F5EFE0] mt-2">{winRate}%</div>
          <div className="text-[10px] text-[#B8AFC4] mt-1">Valid declarations</div>
        </div>

        <div className="royal-card p-5">
          <div className="flex items-center justify-between text-xs text-[#A89EB5]">
            <span>Best Streak</span>
            <Flame className="w-4 h-4 text-amber-400" />
          </div>
          <div className="font-display text-2xl font-bold text-[#F5EFE0] mt-2">
            {user.bestStreak || 0} Wins
          </div>
          <div className="text-[10px] text-[#B8AFC4] mt-1">Current streak: {user.currentStreak || 0}</div>
        </div>
      </div>

      {/* Daily Bonus + Promo Code */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 royal-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold gold-text flex items-center gap-2">
                <Gift className="w-5 h-5 text-gold" /> Daily Royal Streak
              </h2>
              <p className="text-xs text-[#A89EB5]">Claim free virtual points every day to unlock bigger rewards.</p>
            </div>
            <button
              type="button"
              onClick={claimDailyReward}
              disabled={!canClaimDaily}
              className="btn-emerald text-xs px-4 py-2"
            >
              {canClaimDaily ? `Claim Day ${nextDailyDay} (+${DAILY_STREAK_REWARDS[nextDailyDay - 1]})` : 'Claimed Today'}
            </button>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {DAILY_STREAK_REWARDS.map((amt, i) => {
              const dayNum = i + 1;
              const isDone = (user.loginStreak || 0) >= dayNum && !canClaimDaily ? true : (user.loginStreak || 0) >= dayNum && dayNum < nextDailyDay;
              const isNext = dayNum === nextDailyDay && canClaimDaily;
              return (
                <div
                  key={dayNum}
                  className={`rounded-xl border p-2 text-center transition ${
                    isNext
                      ? 'border-gold bg-gold/15 ring-1 ring-gold animate-pulseGold'
                      : isDone
                        ? 'border-emerald-glow/40 bg-emerald-deep/40 text-emerald-glow'
                        : 'border-royal-border bg-royal-obsidian/70 text-[#A89EB5]'
                  }`}
                >
                  <div className="text-[10px] font-semibold">D{dayNum}</div>
                  <div className="text-[11px] font-bold text-gold-light mt-1">
                    {isDone ? <CheckCircle2 className="w-4 h-4 mx-auto text-emerald-glow" /> : `+${amt}`}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 royal-card p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-bold gold-text flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-gold" /> Redeem Promo Gift
            </h2>
            <p className="text-xs text-[#A89EB5]">
              Try launch code <code className="text-gold-light font-semibold">KUBER2026</code> or <code className="text-gold-light font-semibold">SHAHI500</code>.
            </p>
          </div>
          <form onSubmit={handlePromo} className="flex gap-2">
            <input
              type="text"
              value={promoInput}
              onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
              placeholder="ENTER CODE"
              className="royal-input uppercase tracking-widest font-semibold"
            />
            <button type="submit" className="btn-gold px-5 text-xs shrink-0">
              Redeem
            </button>
          </form>
          {promoMsg && (
            <div className={`text-xs font-medium ${promoMsg.type === 'ok' ? 'text-emerald-glow' : 'text-red-300'}`}>
              {promoMsg.text}
            </div>
          )}
        </div>
      </div>

      {/* Recent Match History & Achievement Progress */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 royal-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#F5EFE0]">Recent Matches</h2>
            <Link to="/profile" className="text-xs text-gold hover:underline inline-flex items-center gap-1">
              Full History <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {userMatches.length === 0 ? (
            <div className="rounded-xl border border-royal-border bg-royal-obsidian/60 p-8 text-center text-xs text-[#A89EB5]">
              No matches yet — jump into a practice table to play your first royal deal!
            </div>
          ) : (
            <div className="space-y-2.5">
              {userMatches.slice(0, 5).map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between rounded-xl border border-royal-border bg-royal-obsidian/70 px-4 py-3 text-xs"
                >
                  <div>
                    <div className="font-semibold text-[#F5EFE0] flex items-center gap-2">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                          m.result === 'win'
                            ? 'bg-emerald-deep text-emerald-glow'
                            : 'bg-royal-elevated text-[#B8AFC4]'
                        }`}
                      >
                        {m.result}
                      </span>
                      {m.roomName}
                    </div>
                    <div className="text-[11px] text-[#8E849C] mt-0.5 flex items-center gap-2">
                      <Clock className="w-3 h-3" /> {new Date(m.completedAt).toLocaleString()} • {m.points} pts penalty
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-gold-light">+{m.chipsDelta} pts</div>
                    <div className="text-[10px] text-emerald-glow">+{m.xpEarned} XP</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 royal-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#F5EFE0]">Achievement Progress</h2>
            <Link to="/achievements" className="text-xs text-gold hover:underline">
              View All
            </Link>
          </div>
          <div className="space-y-3">
            {ACHIEVEMENTS_CATALOG.slice(0, 4).map((ach) => {
              const val =
                ach.metric === 'ownedCosmeticsCount'
                  ? (user.ownedCosmetics || []).length
                  : user[ach.metric] || 0;
              const pct = Math.min(100, Math.round((val / ach.target) * 100));
              return (
                <div key={ach.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#E5DCEB]">{lang === 'hi' ? ach.titleHi : ach.titleEn}</span>
                    <span className="text-[11px] text-gold">{Math.min(val, ach.target)}/{ach.target}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-royal-obsidian overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-emerald-bright to-gold" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <AdBanner slot={AD_SLOTS.dashboardInline} compact />
    </div>
  );
}
