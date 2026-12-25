import React, { useState } from 'react';
import { Trophy, Crown, Search, Flame } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { AVATAR_STYLES, COSMETICS_CATALOG } from '../lib/mockData';

export function LeaderboardPage() {
  const { leaderboard } = useStore();
  const { user } = useAuth();
  const [query, setQuery] = useState('');

  const filtered = leaderboard.filter(
    (p) =>
      p.displayName.toLowerCase().includes(query.toLowerCase()) ||
      p.username.toLowerCase().includes(query.toLowerCase())
  );

  const top3 = leaderboard.slice(0, 3);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-widest text-gold">Royal Rankings</div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold gold-text">
            Practice Leaderboards
          </h1>
          <p className="text-xs text-[#BEB5CA] mt-1">
            Celebrating consistent sequence mastery, fair play, and entertainment XP.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-gold/60 absolute left-3 top-3" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search players..."
            className="royal-input pl-9 text-xs"
          />
        </div>
      </div>

      {/* Top 3 Podium */}
      <div className="grid sm:grid-cols-3 gap-4">
        {top3.map((p, idx) => {
          const av = AVATAR_STYLES[p.avatarId] || AVATAR_STYLES.royal_king;
          const badge = COSMETICS_CATALOG.find((c) => c.id === p.equippedBadge);
          const medalStyles = [
            'border-gold bg-gradient-to-b from-gold/25 to-royal-surface shadow-gold',
            'border-[#CBD5E1]/50 bg-gradient-to-b from-white/10 to-royal-surface',
            'border-[#D97706]/50 bg-gradient-to-b from-amber-700/20 to-royal-surface',
          ];
          return (
            <div key={p.id} className={`rounded-2xl border p-5 text-center space-y-3 ${medalStyles[idx]}`}>
              <div className="flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-widest text-gold-light">
                {idx === 0 ? <Crown className="w-4 h-4 text-gold" /> : <Trophy className="w-4 h-4" />}
                Rank #{idx + 1}
              </div>
              <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br ${av.bg} border-2 border-gold/50 text-3xl`}>
                {av.emoji}
              </div>
              <div>
                <div className="font-display text-base font-bold text-[#F5EFE0] flex items-center justify-center gap-1.5">
                  {p.displayName} {badge && <span>{badge.preview.icon}</span>}
                </div>
                <div className="text-[11px] text-[#A89EB5]">@{p.username} • Lv.{p.level}</div>
              </div>
              <div className="flex justify-center gap-4 text-xs pt-2 border-t border-white/10">
                <div>
                  <div className="font-bold text-gold-light">{p.xp.toLocaleString()}</div>
                  <div className="text-[10px] text-[#A89EB5]">XP</div>
                </div>
                <div>
                  <div className="font-bold text-emerald-glow">{p.matchesWon}</div>
                  <div className="text-[10px] text-[#A89EB5]">Wins</div>
                </div>
                <div>
                  <div className="font-bold text-[#D8B4FE]">{p.winRate}%</div>
                  <div className="text-[10px] text-[#A89EB5]">Win Rate</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Full Table */}
      <div className="royal-card p-5 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-royal-border text-[10px] uppercase text-[#A89EB5]">
            <tr>
              <th className="py-3 pr-3">Rank</th>
              <th className="py-3 pr-3">Player</th>
              <th className="py-3 pr-3">Level</th>
              <th className="py-3 pr-3">Wins / Played</th>
              <th className="py-3 pr-3">Win Rate</th>
              <th className="py-3 pr-3">Best Streak</th>
              <th className="py-3 text-right">XP</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-royal-border/50">
            {filtered.map((p, i) => {
              const av = AVATAR_STYLES[p.avatarId] || AVATAR_STYLES.royal_king;
              const badge = COSMETICS_CATALOG.find((c) => c.id === p.equippedBadge);
              const isMe = user?.username === p.username;
              return (
                <tr key={p.id} className={isMe ? 'bg-gold/10' : ''}>
                  <td className="py-3 pr-3 font-display font-bold text-gold-light">#{i + 1}</td>
                  <td className="py-3 pr-3">
                    <div className="flex items-center gap-2.5">
                      <span className={`flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br ${av.bg} text-base`}>
                        {av.emoji}
                      </span>
                      <div>
                        <div className="font-semibold text-[#F5EFE0] flex items-center gap-1">
                          {p.displayName} {badge && <span>{badge.preview.icon}</span>}
                          {isMe && <span className="text-[10px] text-emerald-glow ml-1">(You)</span>}
                        </div>
                        <div className="text-[10px] text-[#A89EB5]">@{p.username}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 pr-3">Lv.{p.level}</td>
                  <td className="py-3 pr-3">
                    {p.matchesWon} / {p.matchesPlayed}
                  </td>
                  <td className="py-3 pr-3 text-emerald-glow font-semibold">{p.winRate}%</td>
                  <td className="py-3 pr-3">
                    <span className="inline-flex items-center gap-1 text-amber-300">
                      <Flame className="w-3.5 h-3.5" /> {p.bestStreak}
                    </span>
                  </td>
                  <td className="py-3 text-right font-bold text-gold-light">
                    {p.xp.toLocaleString()}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
