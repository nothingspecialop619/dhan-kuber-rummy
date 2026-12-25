import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Play,
  BookOpen,
  ShieldCheck,
  Sparkles,
  Users,
  Trophy,
  Globe,
  Smartphone,
  ChevronDown,
  Crown,
  Flame,
  Gift,
  Layers,
  Lock,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { KuberEmblem } from '../components/KuberEmblem';
import { PlayingCard } from '../components/PlayingCard';
import { AdBanner } from '../components/AdBanner';
import { AD_SLOTS } from '../lib/monetization';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { ACHIEVEMENTS_CATALOG, FAQ_ITEMS } from '../lib/mockData';

export function LandingPage() {
  const { lang, t } = useLanguage();
  const { user } = useAuth();
  const [openFaq, setOpenFaq] = useState(0);

  const featuredGames = [
    {
      title: lang === 'hi' ? 'प्रैक्टिस बनाम शाही AI' : 'Practice vs Royal AI',
      desc:
        lang === 'hi'
          ? 'महाराजा विक्रम और रानी पद्मावती के साथ तुरंत 13-कार्ड रम्मी खेलें।'
          : 'Instant 13-card Indian Rummy matches against smart royal AI opponents.',
      badge: lang === 'hi' ? 'तुरंत खेलें' : 'Instant Play',
      icon: Crown,
      color: 'from-gold/25 to-royal-surface',
      to: '/lobby?mode=practice',
    },
    {
      title: lang === 'hi' ? 'पब्लिक प्रैक्टिस रूम' : 'Public Practice Rooms',
      desc:
        lang === 'hi'
          ? 'अन्य रम्मी प्रेमियों के साथ मुफ़्त मनोरंजन पॉइंट्स पर अभ्यास करें।'
          : 'Join live public tables with fellow card enthusiasts using free virtual points.',
      badge: lang === 'hi' ? 'लोकप्रिय' : 'Popular',
      icon: Users,
      color: 'from-emerald-bright/25 to-royal-surface',
      to: '/lobby',
    },
    {
      title: lang === 'hi' ? 'प्राइवेट फ्रेंड्स रूम' : 'Private Friends Room',
      desc:
        lang === 'hi'
          ? 'अपना 6-अक्षरों का रूम कोड बनाएं और दोस्तों व परिवार को आमंत्रित करें।'
          : 'Create a shareable 6-character room code and invite friends for a royal evening.',
      badge: lang === 'hi' ? 'कोड आमंत्रण' : 'Invite Code',
      icon: Lock,
      color: 'from-imperial-light/30 to-royal-surface',
      to: '/lobby?tab=private',
    },
    {
      title: lang === 'hi' ? 'कुबेर जेटपैक डैश (आर्केड)' : 'Kuber Jetpack Dash',
      desc:
        lang === 'hi'
          ? 'लेज़र और अग्नि रॉकेट से बचें, शाही सिक्के बटोरें और हाई स्कोर बनाएं!'
          : '60fps royal sky runner — dodge lasers & Agni rockets, grab coins, shields & magnets!',
      badge: lang === 'hi' ? 'नया गेम' : 'NEW ARCADE',
      icon: Flame,
      color: 'from-amber-500/25 via-imperial-purple/25 to-royal-surface',
      to: '/jetpack',
    },
  ];

  const platformFeatures = [
    {
      icon: Layers,
      title: lang === 'hi' ? 'स्मार्ट ऑटो-सॉर्ट और वैलिडेशन' : 'Smart Auto-Sort & Meld Check',
      desc:
        lang === 'hi'
          ? 'शुद्ध सीक्वेंस, अशुद्ध सीक्वेंस और सेट का रीयल-टाइम सत्यापन।'
          : 'Real-time detection of pure sequences, impure sequences, sets, and live deadwood score.',
    },
    {
      icon: ShieldCheck,
      title: lang === 'hi' ? 'सुरक्षित और निष्पक्ष RNG' : 'Fair Cryptographic Shuffle',
      desc:
        lang === 'hi'
          ? 'सर्वर-अधिकृत कार्ड वितरण और एंटी-चीट सुरक्षा लॉग।'
          : 'Server-authoritative CSPRNG Fisher-Yates shuffling backed by Supabase RLS security.',
    },
    {
      icon: Globe,
      title: lang === 'hi' ? 'हिंदी और अंग्रेज़ी समर्थन' : 'Hindi & English Bilingual',
      desc:
        lang === 'hi'
          ? 'एक क्लिक में पूरी वेबसाइट और गेम को हिंदी या अंग्रेज़ी में बदलें।'
          : 'Switch seamlessly between English and Hindi anywhere across the app.',
    },
    {
      icon: Gift,
      title: lang === 'hi' ? 'दैनिक मुफ़्त इनाम' : 'Daily Free Rewards & Streaks',
      desc:
        lang === 'hi'
          ? '7-दिन की स्ट्रीक से मुफ़्त वर्चुअल एंटरटेनमेंट पॉइंट्स कमाएं।'
          : 'Collect escalating 7-day virtual point bonuses and promotional gifts every day.',
    },
    {
      icon: Smartphone,
      title: lang === 'hi' ? 'मोबाइल-फ़र्स्ट PWA' : 'Mobile-First PWA Support',
      desc:
        lang === 'hi'
          ? 'एंड्रॉइड ब्राउज़र पर सीधे इंस्टॉल करें और ऐप जैसा अनुभव पाएं।'
          : 'Install directly onto Android home screens for smooth, fast, responsive play.',
    },
    {
      icon: Trophy,
      title: lang === 'hi' ? 'लीडरबोर्ड और उपलब्धियां' : 'Leaderboards & Achievements',
      desc:
        lang === 'hi'
          ? 'XP बढ़ाएं, बैज जीतें और अखिल भारतीय प्रैक्टिस रैंकिंग में शीर्ष पर आएं।'
          : 'Earn XP, unlock royal milestones, display badges, and climb the practice ranks.',
    },
  ];

  const faqs = FAQ_ITEMS[lang] || FAQ_ITEMS.en;

  return (
    <div className="space-y-20 pb-8">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden border-b border-gold/15">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_35%,rgba(17,122,88,0.22),transparent_50%),radial-gradient(circle_at_25%_20%,rgba(90,45,130,0.35),transparent_50%)] pointer-events-none" />
        <div className="mx-auto max-w-7xl px-4 py-14 sm:py-20 lg:py-24 relative">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 rounded-full border border-gold/35 bg-gold/10 px-4 py-1.5 text-xs font-semibold text-gold-light">
                <Sparkles className="w-3.5 h-3.5 text-gold" />
                <span>{t.hero.badge}</span>
              </div>

              <div className="space-y-2">
                <div className="font-hindi text-lg sm:text-xl text-gold-light/90 font-semibold tracking-wide">
                  धन कुबेर रम्मी • शाही अंदाज़, शानदार खेल
                </div>
                <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.1] tracking-wide gold-text">
                  {t.hero.title}
                </h1>
              </div>

              <p className="max-w-xl mx-auto lg:mx-0 text-sm sm:text-base text-[#CFC6DA] leading-relaxed">
                {t.hero.subtitle}
              </p>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-2">
                <Link to="/games" className="btn-gold px-7 py-3.5 text-sm sm:text-base">
                  <Play className="w-4 h-4 fill-current" />
                  {lang === 'hi' ? 'सभी 9 गेम खेलें' : 'Explore 9 Games'}
                </Link>
                <Link to="/battle-zone" className="btn-emerald px-6 py-3.5 text-sm sm:text-base">
                  <Flame className="w-4 h-4" />
                  {lang === 'hi' ? 'बैटल ज़ोन' : 'Battle Zone'}
                </Link>
                <Link to="/lobby?mode=practice" className="btn-ghost-gold px-5 py-3.5 text-sm sm:text-base">
                  <BookOpen className="w-4 h-4" />
                  {lang === 'hi' ? 'रम्मी खेलें' : 'Play Rummy'}
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-4 max-w-lg mx-auto lg:mx-0 pt-6 border-t border-gold/15">
                <div>
                  <div className="font-display text-lg sm:text-xl font-bold text-gold-light">{t.hero.statFree}</div>
                  <div className="text-[11px] text-[#A89EB5]">{t.hero.statFreeSub}</div>
                </div>
                <div>
                  <div className="font-display text-lg sm:text-xl font-bold text-emerald-glow">{t.hero.statCards}</div>
                  <div className="text-[11px] text-[#A89EB5]">{t.hero.statCardsSub}</div>
                </div>
                <div>
                  <div className="font-display text-lg sm:text-xl font-bold text-[#D8B4FE]">{t.hero.statLang}</div>
                  <div className="text-[11px] text-[#A89EB5]">{t.hero.statLangSub}</div>
                </div>
              </div>
            </div>

            {/* Royal emblem + animated fanned cards showcase */}
            <div className="lg:col-span-5 flex flex-col items-center justify-center">
              <div className="relative flex flex-col items-center">
                <div className="absolute -inset-8 rounded-full bg-gold/10 blur-3xl pointer-events-none" />
                <KuberEmblem size={136} animate className="relative z-10 drop-shadow-[0_0_28px_rgba(212,175,55,0.45)]" />

                <div className="relative -mt-6 flex items-end justify-center pt-6">
                  <PlayingCard
                    card={{ id: 'h1', suit: 'hearts', rank: 'A' }}
                    size="lg"
                    className="-rotate-12 -mr-5 origin-bottom-right"
                  />
                  <PlayingCard
                    card={{ id: 'h2', suit: 'hearts', rank: 'K' }}
                    size="lg"
                    className="-rotate-3 -mr-4 -translate-y-3 z-10"
                  />
                  <PlayingCard
                    card={{ id: 'h3', suit: 'hearts', rank: 'Q' }}
                    size="lg"
                    className="rotate-3 -mr-4 -translate-y-3 z-20"
                  />
                  <PlayingCard
                    card={{ id: 'h4', suit: 'joker', rank: 'PJ', isPrintedJoker: true }}
                    size="lg"
                    className="rotate-12 origin-bottom-left z-10"
                  />
                </div>
                <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-emerald-glow/40 bg-emerald-deep/60 px-4 py-1 text-[11px] font-semibold text-emerald-glow">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {lang === 'hi'
                    ? 'शुद्ध शाही सीक्वेंस तैयार • 0 अंक'
                    : 'Pure Royal Sequence Ready • 0 Points'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. PLAY FREE INTRODUCTION */}
      <section className="mx-auto max-w-7xl px-4">
        <div className="royal-card card-shimmer p-6 sm:p-10 border-gold/30 bg-gradient-to-br from-imperial-purple/30 via-royal-surface to-emerald-deep/25">
          <div className="grid md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-8 space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-emerald-glow">
                <ShieldCheck className="w-4 h-4" />
                {lang === 'hi' ? '100% मुफ़्त मनोरंजन संकल्प' : 'Free-to-Play Entertainment Pledge'}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold gold-text">
                {lang === 'hi'
                  ? 'बिना किसी जोखिम के शाही रम्मी का आनंद'
                  : 'Pure Strategy. Zero Real-Money Risk.'}
              </h2>
              <p className="text-sm text-[#D1C8DC] leading-relaxed">
                {lang === 'hi'
                  ? 'धन कुबेर रम्मी केवल कौशल, मनोरंजन और पारिवारिक अभ्यास के लिए बनाया गया है। सभी वर्चुअल चिप्स मुफ़्त दैनिक इनाम और गेमप्ले से प्राप्त होते हैं — न कोई जमा राशि, न सट्टेबाज़ी, न नकद पुरस्कार और न ही निकासी।'
                  : 'Dhan Kuber Rummy is designed purely for skill-building, entertainment, and friendly practice. Every virtual point is earned free through daily bonuses, promo gifts, and matches — no deposits, no wagering, no cash prizes, and no withdrawals.'}
              </p>
            </div>
            <div className="md:col-span-4 grid grid-cols-2 gap-3 text-center">
              {[
                { label: lang === 'hi' ? 'मुफ़्त शुरुआत' : 'Welcome Gift', val: '5,000 Pts' },
                { label: lang === 'hi' ? 'नकद दांव' : 'Real-Money Bets', val: '₹0 Never' },
                { label: lang === 'hi' ? 'निकासी / ट्रांसफ़र' : 'Withdrawals', val: 'None' },
                { label: lang === 'hi' ? 'कॉस्मेटिक शॉप' : 'Cosmetics', val: 'Visual Only' },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-gold/20 bg-royal-black/60 p-3">
                  <div className="font-display text-sm sm:text-base font-bold text-gold-light">{item.val}</div>
                  <div className="text-[10px] text-[#A298B0] mt-0.5">{item.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Non-intrusive Sponsor Banner */}
      <section className="mx-auto max-w-5xl px-4">
        <AdBanner slot={AD_SLOTS.landingLeaderboard} />
      </section>

      {/* 3. FEATURED GAMES */}
      <section className="mx-auto max-w-7xl px-4 space-y-8">
        <div className="text-center space-y-2">
          <div className="text-xs font-bold uppercase tracking-widest text-gold">
            {lang === 'hi' ? 'विशेष खेल मोड' : 'Featured Modes'}
          </div>
          <h2 className="font-display text-3xl font-bold gold-text">
            {lang === 'hi' ? 'अपना पसंदीदा शाही गेम चुनें' : 'Choose Your Royal Game'}
          </h2>
          <div className="pt-1">
            <Link to="/games" className="text-xs font-semibold text-emerald-glow hover:underline inline-flex items-center gap-1">
              {lang === 'hi' ? 'सभी 9 गेम और लाइव मैचमेकिंग देखें →' : 'View All 9 Games & Live Matchmaking →'}
            </Link>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {featuredGames.map((g) => {
            const Icon = g.icon;
            return (
              <Link
                key={g.title}
                to={g.to}
                className={`group rounded-2xl border border-gold/25 bg-gradient-to-b ${g.color} p-6 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:border-gold hover:shadow-gold`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold/30 bg-royal-black/60 text-gold">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="rounded-full border border-emerald-glow/35 bg-emerald-deep/60 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-glow">
                      {g.badge}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#F5EFE0] group-hover:text-gold-light transition">
                    {g.title}
                  </h3>
                  <p className="text-xs text-[#BEB5CA] leading-relaxed">{g.desc}</p>
                </div>
                <div className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-gold">
                  {g.to === '/jetpack'
                    ? lang === 'hi'
                      ? 'अभी उड़ान भरें'
                      : 'Fly Now'
                    : lang === 'hi'
                      ? 'प्रवेश करें'
                      : 'Enter Table'}
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 4. HOW TO PLAY */}
      <section id="how-to-play" className="mx-auto max-w-7xl px-4 space-y-8">
        <div className="text-center space-y-2">
          <div className="text-xs font-bold uppercase tracking-widest text-gold">
            {lang === 'hi' ? 'खेल के नियम' : 'Simple For Beginners'}
          </div>
          <h2 className="font-display text-3xl font-bold gold-text">
            {lang === 'hi' ? '13-कार्ड भारतीय रम्मी कैसे खेलें' : 'How to Play Indian 13-Card Rummy'}
          </h2>
          <p className="max-w-xl mx-auto text-sm text-[#BEB5CA]">
            {lang === 'hi'
              ? '13 कार्डों को सही सीक्वेंस और सेट में सजाएं — जीत के लिए कम से कम 2 सीक्वेंस (जिनमें 1 प्योर हो) अनिवार्य हैं।'
              : 'Group all 13 cards into valid sequences and sets. A valid declaration requires at least 2 sequences, including 1 pure sequence.'}
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="royal-card p-6 space-y-4 border-emerald-glow/30">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-glow">Step 1 • Required</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-glow" />
            </div>
            <h3 className="font-display text-lg font-bold text-[#F5EFE0]">
              {lang === 'hi' ? 'प्योर सीक्वेंस' : 'Pure Sequence'}
            </h3>
            <p className="text-xs text-[#BEB5CA]">
              {lang === 'hi'
                ? 'एक ही सूट के 3 या अधिक लगातार कार्ड (बिना प्रिंटेड जोकर के)।'
                : '3+ consecutive cards of the same suit with zero printed joker substitutions.'}
            </p>
            <div className="flex gap-2 pt-2">
              <PlayingCard size="sm" card={{ id: 'e1', suit: 'spades', rank: '5' }} />
              <PlayingCard size="sm" card={{ id: 'e2', suit: 'spades', rank: '6' }} />
              <PlayingCard size="sm" card={{ id: 'e3', suit: 'spades', rank: '7' }} />
            </div>
          </div>

          <div className="royal-card p-6 space-y-4 border-gold/30">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-gold">Step 2 • 2nd Sequence</span>
              <Sparkles className="w-4 h-4 text-gold" />
            </div>
            <h3 className="font-display text-lg font-bold text-[#F5EFE0]">
              {lang === 'hi' ? 'इम्प्योर सीक्वेंस' : 'Impure Sequence'}
            </h3>
            <p className="text-xs text-[#BEB5CA]">
              {lang === 'hi'
                ? 'जोकर की मदद से बनाया गया एक ही सूट का लगातार अनुक्रम।'
                : '3+ same-suit cards where a Wild Joker or Printed Joker completes the run.'}
            </p>
            <div className="flex gap-2 pt-2">
              <PlayingCard size="sm" card={{ id: 'e4', suit: 'hearts', rank: '9' }} />
              <PlayingCard size="sm" card={{ id: 'e5', suit: 'joker', rank: 'PJ', isPrintedJoker: true }} />
              <PlayingCard size="sm" card={{ id: 'e6', suit: 'hearts', rank: 'J' }} />
            </div>
          </div>

          <div className="royal-card p-6 space-y-4 border-imperial-accent/35">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#D8B4FE]">Step 3 • Complete Hand</span>
              <Layers className="w-4 h-4 text-[#D8B4FE]" />
            </div>
            <h3 className="font-display text-lg font-bold text-[#F5EFE0]">
              {lang === 'hi' ? 'वैध सेट' : 'Valid Set'}
            </h3>
            <p className="text-xs text-[#BEB5CA]">
              {lang === 'hi'
                ? 'अलग-अलग सूट के समान रैंक वाले 3 या 4 कार्ड।'
                : '3 or 4 cards of the same rank from strictly different suits.'}
            </p>
            <div className="flex gap-2 pt-2">
              <PlayingCard size="sm" card={{ id: 'e7', suit: 'clubs', rank: 'Q' }} />
              <PlayingCard size="sm" card={{ id: 'e8', suit: 'diamonds', rank: 'Q' }} />
              <PlayingCard size="sm" card={{ id: 'e9', suit: 'hearts', rank: 'Q' }} />
            </div>
          </div>
        </div>
      </section>

      {/* 5. FEATURES */}
      <section className="mx-auto max-w-7xl px-4 space-y-8">
        <div className="text-center space-y-2">
          <div className="text-xs font-bold uppercase tracking-widest text-gold">
            {lang === 'hi' ? 'प्रीमियम अनुभव' : 'Built For Excellence'}
          </div>
          <h2 className="font-display text-3xl font-bold gold-text">
            {lang === 'hi' ? 'मुख्य विशेषताएं' : 'Platform Features'}
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {platformFeatures.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="royal-card p-6 space-y-3 hover:border-gold/45 transition">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold/12 border border-gold/25 text-gold">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-base text-[#F5EFE0]">{f.title}</h3>
                <p className="text-xs text-[#B8AFC4] leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. ACHIEVEMENTS SHOWCASE */}
      <section className="mx-auto max-w-7xl px-4 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-bold uppercase tracking-widest text-gold">
              {lang === 'hi' ? 'शाही गौरव' : 'Milestones & Rewards'}
            </div>
            <h2 className="font-display text-3xl font-bold gold-text">
              {lang === 'hi' ? 'उपलब्धियां अनलॉक करें' : 'Royal Achievements'}
            </h2>
          </div>
          <Link to="/achievements" className="btn-ghost-gold text-xs self-start sm:self-auto">
            {t.common.viewAll} <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {ACHIEVEMENTS_CATALOG.slice(0, 4).map((ach) => (
            <div key={ach.id} className="royal-card p-5 space-y-3 border-gold/20">
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-deep/60 border border-emerald-glow/35 text-emerald-glow">
                  <Flame className="w-4 h-4" />
                </span>
                <span className="text-[11px] font-bold text-gold">+{ach.rewardChips} pts</span>
              </div>
              <div>
                <h3 className="font-semibold text-sm text-[#F5EFE0]">
                  {lang === 'hi' ? ach.titleHi : ach.titleEn}
                </h3>
                <p className="text-[11px] text-[#A89EB5] mt-1 leading-relaxed">
                  {lang === 'hi' ? ach.descHi : ach.descEn}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 7. FAQ */}
      <section className="mx-auto max-w-4xl px-4 space-y-6">
        <div className="text-center space-y-2">
          <div className="text-xs font-bold uppercase tracking-widest text-gold">FAQ</div>
          <h2 className="font-display text-3xl font-bold gold-text">
            {lang === 'hi' ? 'अक्सर पूछे जाने वाले प्रश्न' : 'Frequently Asked Questions'}
          </h2>
        </div>

        <div className="space-y-3">
          {faqs.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="royal-card overflow-hidden border-gold/20">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[#F5EFE0] hover:text-gold-light transition"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-gold shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-xs leading-relaxed text-[#BFB5CC] border-t border-royal-border/60 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
