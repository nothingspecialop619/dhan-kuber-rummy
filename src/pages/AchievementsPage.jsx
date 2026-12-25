import React from 'react';
import { Trophy, Crown, Flame, Gift, Sparkles, Shield, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { ACHIEVEMENTS_CATALOG } from '../lib/mockData';
import { useNavigate } from 'react-router-dom';

const ICONS = { Trophy, Crown, Flame, Gift, Sparkles, Shield, Spade: Trophy };

export function AchievementsPage() {
  const { user } = useAuth();
  const { claimedAchievementsForUser, claimAchievement } = useStore();
  const { lang } = useLanguage();
  const navigate = useNavigate();

  const totalUnlocked = ACHIEVEMENTS_CATALOG.filter((ach) => {
    if (!user) return false;
    const val =
      ach.metric === 'ownedCosmeticsCount'
        ? (user.ownedCosmetics || []).length
        : user[ach.metric] || 0;
    return val >= ach.target;
  }).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-widest text-gold">Royal Milestones</div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold gold-text">
            Achievements & Rewards
          </h1>
          <p className="text-xs text-[#BEB5CA] mt-1">
            Complete challenges during free practice play to earn virtual entertainment points and XP.
          </p>
        </div>

        {user && (
          <div className="rounded-xl border border-gold/30 bg-royal-surface px-4 py-2 text-xs font-semibold text-gold-light">
            Completed: {totalUnlocked} / {ACHIEVEMENTS_CATALOG.length}
          </div>
        )}
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {ACHIEVEMENTS_CATALOG.map((ach) => {
          const Icon = ICONS[ach.icon] || Trophy;
          const val = !user
            ? 0
            : ach.metric === 'ownedCosmeticsCount'
              ? (user.ownedCosmetics || []).length
              : user[ach.metric] || 0;
          const done = val >= ach.target;
          const claimed = claimedAchievementsForUser.includes(ach.id);
          const pct = Math.min(100, Math.round((val / ach.target) * 100));

          return (
            <div
              key={ach.id}
              className={`royal-card p-6 space-y-4 flex flex-col justify-between ${
                claimed
                  ? 'border-emerald-glow/40 bg-emerald-deep/20'
                  : done
                    ? 'border-gold shadow-gold'
                    : 'border-gold/20'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-xl border ${
                      done
                        ? 'border-gold bg-gold/20 text-gold-light'
                        : 'border-royal-border bg-royal-obsidian text-[#8E849C]'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#A89EB5]">
                    {ach.category}
                  </span>
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-[#F5EFE0]">
                    {lang === 'hi' ? ach.titleHi : ach.titleEn}
                  </h3>
                  <p className="text-xs text-[#B8AFC4] mt-1 leading-relaxed">
                    {lang === 'hi' ? ach.descHi : ach.descEn}
                  </p>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#A89EB5]">Progress</span>
                    <span className="text-gold-light font-semibold">
                      {Math.min(val, ach.target)} / {ach.target}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-royal-obsidian overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-bright to-gold transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-royal-border/60">
                <div className="text-[11px] font-bold text-gold-light">
                  +{ach.rewardChips} pts • +{ach.rewardXp} XP
                </div>
                {claimed ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-glow">
                    <CheckCircle2 className="w-4 h-4" /> Claimed
                  </span>
                ) : done && user ? (
                  <button
                    type="button"
                    onClick={() => claimAchievement(ach.id)}
                    className="btn-gold px-3.5 py-1.5 text-xs"
                  >
                    Claim
                  </button>
                ) : !user ? (
                  <button
                    type="button"
                    onClick={() => navigate('/auth')}
                    className="btn-ghost-gold px-3 py-1.5 text-[11px]"
                  >
                    Sign in
                  </button>
                ) : (
                  <span className="text-[11px] text-[#8E849C]">In Progress</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
