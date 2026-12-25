import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Play,
  Users,
  Crosshair,
  Flame,
  Dices,
  Grid3x3,
  ArrowUpCircle,
  Blocks,
  Brain,
  Swords,
  Trophy,
  Sparkles,
  Radio,
  Zap,
  X,
} from 'lucide-react';
import { GAMES_CATALOG, GAME_CATEGORIES } from '../lib/gamesCatalog';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { AdBanner } from '../components/AdBanner';
import { AD_SLOTS } from '../lib/monetization';

const ICONS = {
  Spade: Trophy,
  Crosshair,
  Flame,
  Dices,
  Grid3x3,
  ArrowUpCircle,
  Blocks,
  Brain,
  Swords,
};

export function GamesHubPage() {
  const { user } = useAuth();
  const { lang } = useLanguage();
  const navigate = useNavigate();

  const [category, setCategory] = useState('all');
  const [onlineCount, setOnlineCount] = useState(1);
  const [queueGame, setQueueGame] = useState(null);
  const [queueTimer, setQueueTimer] = useState(0);

  // Real Supabase Realtime Presence counter across live connected browsers
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setOnlineCount(1);
      return;
    }
    const key = user?.id || `guest_${Math.random().toString(36).slice(2, 8)}`;
    const channel = supabase.channel('dkr_hub_presence', {
      config: { presence: { key } },
    });

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState();
        setOnlineCount(Math.max(1, Object.keys(state).length));
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({
            name: user?.displayName || 'Royal Player',
            online_at: new Date().toISOString(),
          });
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, user?.displayName]);

  // Quick Matchmaking countdown (pairs with live players + smart AI backfill so no one waits!)
  useEffect(() => {
    if (!queueGame) return;
    if (queueTimer <= 0) {
      const target = queueGame.path;
      setQueueGame(null);
      navigate(target, { state: { mode: 'quick_match' } });
      return;
    }
    const id = setTimeout(() => setQueueTimer((t) => t - 1), 1000);
    return () => clearTimeout(id);
  }, [queueGame, queueTimer, navigate]);

  const startQuickMatch = (game) => {
    if (!game.multiplayer) {
      navigate(game.path);
      return;
    }
    setQueueGame(game);
    setQueueTimer(3);
  };

  const filtered =
    category === 'all' ? GAMES_CATALOG : GAMES_CATALOG.filter((g) => g.category === category);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-8">
      {/* Header + Live Online Presence Pill */}
      <div className="royal-card card-shimmer p-6 sm:p-8 border-gold/35 bg-gradient-to-br from-imperial-purple/35 via-royal-surface to-emerald-deep/30">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-glow/40 bg-emerald-deep/65 px-3 py-1 text-[11px] font-bold text-emerald-glow">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              {isSupabaseConfigured
                ? `${onlineCount} Online Now • Supabase Realtime Live`
                : 'Live Matchmaking Ready • Instant AI Backfill'}
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold gold-text">
              {lang === 'hi' ? 'शाही मल्टी-गेम हब (9 गेम)' : 'Royal Multi-Game Hub (9 Games)'}
            </h1>
            <p className="text-xs sm:text-sm text-[#CFC6DA] max-w-2xl">
              {lang === 'hi'
                ? 'रम्मी, मिनी बैटल रॉयल, जेटपैक डैश, शाही लूडो, 2048, ब्रेन क्वेस्ट और माया ग्राम एडवेंचर RPG — एक ही वॉलेट, XP, रॉयल पास और लीडरबोर्ड के साथ!'
                : 'Play Rummy, Mini Battle Royale, Jetpack Dash, Shahi Ludo, 2048, Brain Quest & Maya Village Story RPG — all sharing one free Wallet, XP, Cosmetics & Royal Pass!'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => startQuickMatch(GAMES_CATALOG[1])}
            className="btn-gold px-6 py-3.5 text-sm shrink-0 shadow-gold"
          >
            <Zap className="w-4 h-4 fill-current" />
            {lang === 'hi' ? 'क्विक मैच: बैटल ज़ोन' : 'Quick Match: Battle Zone'}
          </button>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {GAME_CATEGORIES.map((c) => (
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
            {lang === 'hi' ? c.labelHi : c.labelEn}
          </button>
        ))}
      </div>

      {/* 7-Game Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((g) => {
          const Icon = ICONS[g.icon] || Play;
          return (
            <div
              key={g.id}
              className={`rounded-2xl border border-gold/25 bg-gradient-to-br ${g.accent} p-6 flex flex-col justify-between space-y-5 transition hover:-translate-y-1 hover:border-gold hover:shadow-gold`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-gold/35 bg-royal-black/65 text-gold">
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="rounded-full border border-emerald-glow/40 bg-emerald-deep/65 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-emerald-glow">
                    {lang === 'hi' ? g.badgeHi : g.badgeEn}
                  </span>
                </div>

                <div>
                  <h2 className="font-display text-lg font-bold text-[#F5EFE0]">
                    {lang === 'hi' ? g.titleHi : g.titleEn}
                  </h2>
                  <p className="text-xs text-[#C7BDD3] mt-1.5 leading-relaxed">
                    {lang === 'hi' ? g.descHi : g.descEn}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-[11px] text-gold-light/90">
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-gold" /> {g.playersLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 text-emerald-glow">
                    <Sparkles className="w-3.5 h-3.5" /> {g.rewardHint}
                  </span>
                </div>
              </div>

              <div className="flex gap-2">
                {g.multiplayer ? (
                  <>
                    <button
                      type="button"
                      onClick={() => startQuickMatch(g)}
                      className="btn-gold flex-1 py-2.5 text-xs"
                    >
                      <Zap className="w-3.5 h-3.5" /> Quick Match
                    </button>
                    <Link to={g.path} className="btn-ghost-gold px-4 py-2.5 text-xs">
                      Open
                    </Link>
                  </>
                ) : (
                  <Link to={g.path} className="btn-gold w-full py-2.5 text-xs">
                    <Play className="w-3.5 h-3.5 fill-current" /> Play Free Now
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <AdBanner slot={AD_SLOTS.lobbyBanner} />

      {/* Live Matchmaking Overlay */}
      {queueGame && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="royal-card max-w-sm w-full p-6 text-center space-y-4 border-gold/50">
            <div className="h-14 w-14 mx-auto rounded-full border-4 border-gold/25 border-t-gold animate-spin" />
            <div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-emerald-glow">
                Live Matchmaking
              </div>
              <h3 className="font-display text-xl font-bold gold-text mt-1">
                {lang === 'hi' ? queueGame.titleHi : queueGame.titleEn}
              </h3>
              <p className="text-xs text-[#CFC6DA] mt-1">
                Matching online players + royal AI bots • Starting in <strong className="text-gold-light">{queueTimer}s</strong>...
              </p>
            </div>
            <button
              type="button"
              onClick={() => setQueueGame(null)}
              className="btn-ghost-gold text-xs px-4 py-2 mx-auto"
            >
              <X className="w-3.5 h-3.5" /> Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
