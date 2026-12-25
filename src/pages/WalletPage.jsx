import React, { useState } from 'react';
import { Coins, Gift, ShieldCheck, Sparkles, ArrowUpRight, ArrowDownRight, CheckCircle2, PlayCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { DAILY_STREAK_REWARDS } from '../lib/mockData';
import { MAX_REWARDED_ADS_PER_DAY, REWARDED_AD_POINTS } from '../lib/monetization';

export function WalletPage() {
  const { user } = useAuth();
  const {
    store,
    canClaimDaily,
    claimDailyReward,
    redeemPromoCode,
    userTransactions,
    rewardedAdsWatchedToday,
    claimRewardedAdBonus,
  } = useStore();
  const [promoCode, setPromoCode] = useState('');
  const [promoResult, setPromoResult] = useState(null);
  const [watchingAd, setWatchingAd] = useState(false);
  const [adCountdown, setAdCountdown] = useState(0);
  const [filter, setFilter] = useState('all');

  if (!user) return null;

  const remainingBonusAds = Math.max(0, MAX_REWARDED_ADS_PER_DAY - rewardedAdsWatchedToday);
  const startOptionalRewardedAd = () => {
    if (watchingAd || remainingBonusAds <= 0) return;
    setWatchingAd(true);
    setAdCountdown(5);
    const interval = setInterval(() => {
      setAdCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setWatchingAd(false);
          claimRewardedAdBonus();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const filteredTx =
    filter === 'all' ? userTransactions : userTransactions.filter((t) => t.type === filter);
  const nextDay = (user.loginStreak % 7) + 1;

  const handlePromo = (e) => {
    e.preventDefault();
    const res = redeemPromoCode(promoCode);
    if (res.error) setPromoResult({ ok: false, text: res.error });
    else {
      setPromoResult({ ok: true, text: `Successfully redeemed ${res.code} (+${res.amount} virtual points)!` });
      setPromoCode('');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-8">
      {/* Header & Balance Card */}
      <div className="royal-card card-shimmer p-6 sm:p-8 border-gold/35 bg-gradient-to-br from-royal-surface via-imperial-purple/25 to-emerald-deep/30">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-glow/40 bg-emerald-deep/60 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-glow">
              <ShieldCheck className="w-3.5 h-3.5" /> Free Entertainment Points Wallet
            </div>
            <div className="flex items-baseline gap-3">
              <Coins className="w-8 h-8 text-gold self-center" />
              <span className="font-display text-4xl sm:text-5xl font-extrabold gold-text">
                {(user.virtualChips || 0).toLocaleString()}
              </span>
              <span className="text-sm text-[#CFC6DA] font-medium">Virtual Points</span>
            </div>
            <p className="text-xs text-[#B8AFC4] max-w-xl">
              Strictly non-purchasable, non-transferable, and non-redeemable. There are no real-money deposits, cash prizes, or withdrawals.
            </p>
          </div>
          <button
            type="button"
            onClick={claimDailyReward}
            disabled={!canClaimDaily}
            className="btn-gold px-6 py-3 text-sm shrink-0"
          >
            <Gift className="w-4 h-4" />
            {canClaimDaily ? `Claim Day ${nextDay} (+${DAILY_STREAK_REWARDS[nextDay - 1]} pts)` : 'Daily Reward Claimed'}
          </button>
        </div>
      </div>

      {/* Daily Streak & Promo Code */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 royal-card p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#F5EFE0]">7-Day Free Reward Streak</h2>
          <div className="grid grid-cols-4 sm:grid-cols-7 gap-2.5">
            {DAILY_STREAK_REWARDS.map((amt, i) => {
              const d = i + 1;
              const isClaimed = !canClaimDaily ? d <= (user.loginStreak || 0) : d < nextDay;
              const isReady = canClaimDaily && d === nextDay;
              return (
                <div
                  key={d}
                  className={`rounded-xl border p-3 text-center ${
                    isReady
                      ? 'border-gold bg-gold/15 ring-1 ring-gold'
                      : isClaimed
                        ? 'border-emerald-glow/40 bg-emerald-deep/45'
                        : 'border-royal-border bg-royal-obsidian/70'
                  }`}
                >
                  <div className="text-[10px] font-bold text-[#B8AFC4]">DAY {d}</div>
                  <div className="mt-1.5 font-display text-xs font-bold text-gold-light">
                    {isClaimed ? <CheckCircle2 className="w-4 h-4 mx-auto text-emerald-glow" /> : amt}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 royal-card p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#F5EFE0] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-gold" /> Promotional Gift Code
          </h2>
          <p className="text-xs text-[#A89EB5]">
            Available free launch codes: <strong className="text-gold-light">KUBER2026</strong>,{' '}
            <strong className="text-gold-light">SHAHI500</strong>,{' '}
            <strong className="text-gold-light">NAMASTE</strong>
          </p>
          <form onSubmit={handlePromo} className="flex gap-2">
            <input
              type="text"
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
              placeholder="PROMO CODE"
              className="royal-input uppercase tracking-widest font-semibold"
            />
            <button type="submit" className="btn-emerald px-5 text-xs shrink-0">
              Apply
            </button>
          </form>
          {promoResult && (
            <div className={`text-xs font-medium ${promoResult.ok ? 'text-emerald-glow' : 'text-red-300'}`}>
              {promoResult.text}
            </div>
          )}
        </div>
      </div>

      {/* Optional Rewarded Sponsor Bonus (Free Virtual Points Only) */}
      {store?.monetization?.rewardedAdsEnabled !== false && (
        <div className="royal-card p-5 border-gold/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-imperial-purple/25 via-royal-surface to-emerald-deep/20">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gold/35 bg-gold/12 text-gold">
              <PlayCircle className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-gold-light">
                Optional Sponsor Bonus (+{REWARDED_AD_POINTS} Free Points)
              </h2>
              <p className="text-xs text-[#B8AFC4]">
                100% optional rewarded video preview • {remainingBonusAds} of {MAX_REWARDED_ADS_PER_DAY} bonuses left today • Zero real-money value.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={startOptionalRewardedAd}
            disabled={watchingAd || remainingBonusAds <= 0}
            className="btn-emerald px-5 py-2.5 text-xs shrink-0"
          >
            {watchingAd
              ? `Sponsor Preview (${adCountdown}s)...`
              : remainingBonusAds > 0
                ? `Watch Bonus (+${REWARDED_AD_POINTS} pts)`
                : 'Daily Limit Reached'}
          </button>
        </div>
      )}

      {/* Transaction History Ledger */}
      <div className="royal-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold text-[#F5EFE0]">Virtual Transaction History</h2>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="royal-input w-auto text-xs py-1.5"
          >
            <option value="all">All Activity</option>
            <option value="daily_bonus">Daily Bonuses</option>
            <option value="promo_reward">Promo Rewards</option>
            <option value="match_reward">Match Rewards</option>
            <option value="achievement_reward">Achievements</option>
            <option value="cosmetic_unlock">Cosmetic Unlocks</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-royal-border text-[10px] uppercase text-[#A89EB5]">
              <tr>
                <th className="py-2.5 pr-4">Description</th>
                <th className="py-2.5 pr-4">Category</th>
                <th className="py-2.5 pr-4">Date</th>
                <th className="py-2.5 pr-4 text-right">Amount</th>
                <th className="py-2.5 text-right">Balance After</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-royal-border/50">
              {filteredTx.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[#A89EB5]">
                    No transactions in this category yet.
                  </td>
                </tr>
              ) : (
                filteredTx.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-3 pr-4 font-medium text-[#F5EFE0]">{tx.description}</td>
                    <td className="py-3 pr-4">
                      <span className="rounded-md border border-royal-border bg-royal-obsidian px-2 py-0.5 text-[10px] capitalize text-[#BFB5CC]">
                        {tx.type.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-[#A89EB5]">
                      {new Date(tx.createdAt).toLocaleString()}
                    </td>
                    <td
                      className={`py-3 pr-4 text-right font-bold ${
                        tx.amount >= 0 ? 'text-emerald-glow' : 'text-amber-300'
                      }`}
                    >
                      <span className="inline-flex items-center gap-0.5">
                        {tx.amount >= 0 ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                        {tx.amount >= 0 ? '+' : ''}
                        {tx.amount.toLocaleString()}
                      </span>
                    </td>
                    <td className="py-3 text-right text-gold-light font-semibold">
                      {(tx.balanceAfter || 0).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
