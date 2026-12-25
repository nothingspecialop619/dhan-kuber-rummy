import React, { useState } from 'react';
import { User, Save, Trophy, History, Globe } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { AVATAR_STYLES, COSMETICS_CATALOG } from '../lib/mockData';

export function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const { userMatches, pushToast } = useStore();
  const { lang, setLang } = useLanguage();

  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [username, setUsername] = useState(user?.username || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarId, setAvatarId] = useState(user?.avatarId || 'royal_king');
  const [saving, setSaving] = useState(false);

  if (!user) return null;

  const badge = COSMETICS_CATALOG.find((c) => c.id === user.equippedBadge);
  const avatar = AVATAR_STYLES[avatarId] || AVATAR_STYLES.royal_king;
  const winRate =
    user.matchesPlayed > 0 ? Math.round((user.matchesWon / user.matchesPlayed) * 100) : 0;

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const res = await updateProfile({ displayName, username, bio, avatarId, language: lang });
    setSaving(false);
    if (res.error) pushToast(res.error, 'error');
    else pushToast('Profile updated!', 'emerald');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center gap-5 royal-card p-6 border-gold/30">
        <div className={`flex h-20 w-20 items-center justify-center rounded-2xl border-2 border-gold bg-gradient-to-br ${avatar.bg} text-4xl shadow-gold`}>
          {avatar.emoji}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="font-display text-2xl font-bold gold-text">{user.displayName}</h1>
            {badge && (
              <span className="rounded-full border border-gold/40 bg-gold/10 px-2.5 py-0.5 text-[11px] font-semibold text-gold-light">
                {badge.preview.icon} {badge.nameEn}
              </span>
            )}
            <span className="rounded-full bg-emerald-deep/70 border border-emerald-glow/30 px-2 py-0.5 text-[10px] font-semibold uppercase text-emerald-glow">
              {user.role}
            </span>
          </div>
          <p className="text-xs text-[#A89EB5] mt-1">@{user.username} • {user.email}</p>
          <div className="flex flex-wrap gap-4 mt-3 text-xs">
            <span><strong className="text-gold-light">Lv.{user.level}</strong> ({user.xp} XP)</span>
            <span><strong className="text-emerald-glow">{user.matchesWon}</strong> Wins / {user.matchesPlayed} Played</span>
            <span><strong className="text-gold-light">{winRate}%</strong> Win Rate</span>
            <span><strong className="text-[#D8B4FE]">{user.bestStreak}</strong> Best Streak</span>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <form onSubmit={handleSave} className="lg:col-span-5 royal-card p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#F5EFE0] flex items-center gap-2">
            <User className="w-4 h-4 text-gold" /> Edit Profile
          </h2>

          <div>
            <label className="block text-xs text-[#B8AFC4] mb-1">Display Name</label>
            <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="royal-input" required />
          </div>

          <div>
            <label className="block text-xs text-[#B8AFC4] mb-1">Username</label>
            <input value={username} onChange={(e) => setUsername(e.target.value)} className="royal-input" required />
          </div>

          <div>
            <label className="block text-xs text-[#B8AFC4] mb-1">Bio</label>
            <textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={3} maxLength={200} className="royal-input" placeholder="Tell fellow players about your Rummy style..." />
          </div>

          <div>
            <label className="block text-xs text-[#B8AFC4] mb-2">Avatar Frame</label>
            <div className="grid grid-cols-3 gap-2">
              {Object.values(AVATAR_STYLES).map((av) => (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => setAvatarId(av.id)}
                  className={`flex items-center gap-2 rounded-xl border p-2 text-xs ${
                    avatarId === av.id ? 'border-gold bg-gold/15' : 'border-royal-border bg-royal-obsidian'
                  }`}
                >
                  <span className="text-lg">{av.emoji}</span>
                  <span className="truncate">{av.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#B8AFC4] mb-1 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-gold" /> Preferred Language
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`flex-1 rounded-xl border py-2 text-xs font-semibold ${lang === 'en' ? 'border-gold bg-gold/15 text-gold-light' : 'border-royal-border text-[#A89EB5]'}`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang('hi')}
                className={`flex-1 rounded-xl border py-2 text-xs font-semibold ${lang === 'hi' ? 'border-gold bg-gold/15 text-gold-light' : 'border-royal-border text-[#A89EB5]'}`}
              >
                हिंदी (Hindi)
              </button>
            </div>
          </div>

          <button type="submit" disabled={saving} className="btn-gold w-full text-sm">
            <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </form>

        <div className="lg:col-span-7 royal-card p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#F5EFE0] flex items-center gap-2">
            <History className="w-4 h-4 text-gold" /> Complete Game History
          </h2>
          {userMatches.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#A89EB5]">No matches played yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-royal-border text-[#A89EB5] uppercase text-[10px]">
                  <tr>
                    <th className="py-2.5 pr-3">Result</th>
                    <th className="py-2.5 pr-3">Table</th>
                    <th className="py-2.5 pr-3">Winner</th>
                    <th className="py-2.5 pr-3">Points</th>
                    <th className="py-2.5 pr-3 text-right">Reward</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-royal-border/50">
                  {userMatches.map((m) => (
                    <tr key={m.id}>
                      <td className="py-3 pr-3">
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                            m.result === 'win'
                              ? 'bg-emerald-deep text-emerald-glow'
                              : m.result === 'drop'
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-royal-elevated text-[#CFC6DA]'
                          }`}
                        >
                          {m.result}
                        </span>
                      </td>
                      <td className="py-3 pr-3 font-medium text-[#F5EFE0]">{m.roomName}</td>
                      <td className="py-3 pr-3 text-[#B8AFC4]">{m.winnerName}</td>
                      <td className="py-3 pr-3">{m.points}</td>
                      <td className="py-3 text-right text-gold-light font-semibold">
                        +{m.chipsDelta} pts
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="rounded-xl border border-gold/15 bg-royal-obsidian/60 p-3 flex items-center gap-2 text-[11px] text-[#A89EB5]">
            <Trophy className="w-4 h-4 text-gold shrink-0" />
            All match statistics and virtual points are strictly for free entertainment purposes.
          </div>
        </div>
      </div>
    </div>
  );
}
