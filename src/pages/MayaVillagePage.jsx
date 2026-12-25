import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Swords,
  Shield,
  Flame,
  Heart,
  Sparkles,
  Store,
  Map as MapIcon,
  Trophy,
  Lock,
  CheckCircle2,
  Coins,
  RotateCcw,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { playCardSound } from '../lib/sounds';
import { AdBanner } from '../components/AdBanner';
import { AD_SLOTS } from '../lib/monetization';

const SAVE_KEY = 'dkr_maya_village_v1';

const CHAPTERS = [
  {
    id: 1,
    locationEn: 'Whispering Banyan Gate',
    locationHi: 'बरगद द्वार (माया ग्राम)',
    monsterName: 'Forest Rakshas',
    monsterEmoji: '👹',
    monsterBg: 'from-emerald-900/70 to-royal-obsidian',
    storyEn:
      'Long ago, Maya Village glowed under golden lanterns. Tonight a mischievous Forest Rakshas blocks the Banyan Gate! Drive it back to restore the village path.',
    storyHi:
      'बहुत समय पहले माया ग्राम सुनहरे दीपों से जगमगाता था। आज रात एक वन राक्षस ने बरगद द्वार रोक लिया है! गांव का रास्ता खोलने के लिए उसे हराएं।',
    hp: 95,
    atk: 14,
    rewardGold: 60,
    rewardPts: 80,
    rewardXp: 70,
  },
  {
    id: 2,
    locationEn: 'Lantern Bazaar',
    locationHi: 'दीप बाज़ार',
    monsterName: 'Chhaya Chor (Shadow Thief)',
    monsterEmoji: '🥷',
    monsterBg: 'from-purple-900/70 to-royal-obsidian',
    storyEn:
      'The merchants of the Magic Bazaar whisper of a Shadow Thief stealing glowing mana lamps. Catch the thief before dusk falls completely!',
    storyHi:
      'जादुई बाज़ार के व्यापारी बताते हैं कि एक छाया चोर जादुई दीप चुरा रहा है। अंधेरा छाने से पहले उसे रोकें!',
    hp: 130,
    atk: 18,
    rewardGold: 95,
    rewardPts: 110,
    rewardXp: 95,
  },
  {
    id: 3,
    locationEn: 'Sunken Lotus Pond',
    locationHi: 'कमल सरोवर',
    monsterName: 'Naga Sentinel',
    monsterEmoji: '🐍',
    monsterBg: 'from-teal-900/70 to-royal-obsidian',
    storyEn:
      'Beneath the emerald lotus pond sleeps an ancient Naga Sentinel guarding the Village Healing Crystal. Prove your courage to claim its blessing.',
    storyHi:
      'हरे कमल सरोवर के नीचे एक प्राचीन नाग रक्षक गाँव के संजीवनी रत्न की रक्षा करता है। साहस दिखाकर उसका आशीर्वाद प्राप्त करें।',
    hp: 170,
    atk: 23,
    rewardGold: 130,
    rewardPts: 140,
    rewardXp: 120,
  },
  {
    id: 4,
    locationEn: 'Crystal Alchemy Mill',
    locationHi: 'रत्न जादूशाला',
    monsterName: 'Obsidian Golem',
    monsterEmoji: '🗿',
    monsterBg: 'from-stone-800/80 to-royal-obsidian',
    storyEn:
      'A rogue enchantment awakened the giant Obsidian Golem inside the village mill! Use Agni spells wisely to crack its stone armor.',
    storyHi:
      'एक भटके हुए मंत्र ने जादूशाला के विशाल पत्थर दैत्य को जगा दिया है! उसके कवच को तोड़ने के लिए अग्नि मंत्र का उपयोग करें।',
    hp: 215,
    atk: 27,
    rewardGold: 175,
    rewardPts: 180,
    rewardXp: 150,
  },
  {
    id: 5,
    locationEn: 'Sky Bridge Ruins',
    locationHi: 'आकाश सेतु खंडहर',
    monsterName: 'Garuda Phantom',
    monsterEmoji: '🦅',
    monsterBg: 'from-sky-900/70 to-royal-obsidian',
    storyEn:
      'High above the clouds stands the shattered Sky Bridge guarded by a spectral Garuda Phantom. Defeat it to reach the Dark Crown Citadel.',
    storyHi:
      'बादलों से ऊपर टूटे आकाश सेतु पर मायावी गरुड़ पहरा दे रहा है। अंधेरे मुकुट के किले तक पहुँचने के लिए इसे परास्त करें।',
    hp: 260,
    atk: 32,
    rewardGold: 220,
    rewardPts: 240,
    rewardXp: 190,
  },
  {
    id: 6,
    locationEn: 'Throne of the Dark Crown',
    locationHi: 'अंधकार मुकुट सिंहासन',
    monsterName: 'Mahasura — Storm Lord',
    monsterEmoji: '🐉',
    monsterBg: 'from-red-950/90 to-royal-obsidian',
    storyEn:
      'FINAL BOSS! Mahasura casts endless storm clouds over Maya Village. Summon every ounce of royal bravery, strike true, and return the Golden Dawn!',
    storyHi:
      'अंतिम महाबॉस! महासुर ने माया ग्राम पर तूफ़ान का अंधेरा फैला दिया है। अपने समस्त साहस से उसे हराएं और स्वर्णिम सवेरा वापस लाएं!',
    hp: 340,
    atk: 38,
    rewardGold: 400,
    rewardPts: 450,
    rewardXp: 300,
  },
];

const DEFAULT_HERO = {
  level: 1,
  xp: 0,
  maxHp: 120,
  maxMp: 60,
  atk: 24,
  def: 6,
  gold: 80,
  potions: 2,
  unlockedChapter: 1,
  clearedChapters: [],
  weaponTier: 0,
  shieldTier: 0,
};

function loadHero() {
  try {
    return { ...DEFAULT_HERO, ...JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') };
  } catch {
    return DEFAULT_HERO;
  }
}

export function MayaVillagePage() {
  const { soundEnabled, recordArcadeReward, pushToast } = useStore();
  const { lang } = useLanguage();

  const [hero, setHero] = useState(loadHero);
  const [view, setView] = useState('map'); // 'map' | 'shop' | 'story' | 'battle' | 'victory' | 'defeat'
  const [activeChapter, setActiveChapter] = useState(null);

  // Battle state
  const [battle, setBattle] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(hero));
    } catch {
      // ignore
    }
  }, [hero]);

  const openChapter = (ch) => {
    if (ch.id > hero.unlockedChapter) {
      pushToast(`Clear Chapter ${ch.id - 1} first!`, 'gold');
      return;
    }
    setActiveChapter(ch);
    setView('story');
  };

  const startBattle = () => {
    if (!activeChapter) return;
    setBattle({
      heroHp: hero.maxHp,
      heroMp: hero.maxMp,
      guarding: false,
      monsterHp: activeChapter.hp,
      monsterMaxHp: activeChapter.hp,
      log: `${activeChapter.monsterName} appears! Choose your royal move.`,
      shakeMonster: false,
      shakeHero: false,
    });
    setView('battle');
    playCardSound('powerup', soundEnabled);
  };

  const finishVictory = (ch) => {
    playCardSound('win', soundEnabled);
    const alreadyCleared = hero.clearedChapters.includes(ch.id);
    const newCleared = Array.from(new Set([...hero.clearedChapters, ch.id]));
    const newUnlocked = Math.min(CHAPTERS.length, Math.max(hero.unlockedChapter, ch.id + 1));

    const newXp = hero.xp + ch.rewardXp;
    const newLevel = 1 + Math.floor(newXp / 120);
    const leveledUp = newLevel > hero.level;

    setHero((prev) => ({
      ...prev,
      gold: prev.gold + ch.rewardGold,
      xp: newXp,
      level: newLevel,
      maxHp: prev.maxHp + (leveledUp ? 20 : 0),
      maxMp: prev.maxMp + (leveledUp ? 10 : 0),
      atk: prev.atk + (leveledUp ? 4 : 0),
      def: prev.def + (leveledUp ? 2 : 0),
      unlockedChapter: newUnlocked,
      clearedChapters: newCleared,
    }));

    recordArcadeReward({
      gameId: 'maya_village',
      gameName: 'Maya Village RPG',
      points: alreadyCleared ? Math.round(ch.rewardPts * 0.4) : ch.rewardPts,
      xp: alreadyCleared ? Math.round(ch.rewardXp * 0.4) : ch.rewardXp,
      summaryText: `Maya Village Ch.${ch.id}: Defeated ${ch.monsterName}`,
    });

    if (leveledUp) {
      pushToast(`HERO LEVEL UP! You are now Level ${newLevel}!`, 'gold');
    }
    setView('victory');
  };

  const performAction = (action) => {
    if (!battle || !activeChapter || busy) return;
    setBusy(true);

    let nextHeroHp = battle.heroHp;
    let nextHeroMp = battle.heroMp;
    let nextMonsterHp = battle.monsterHp;
    let guarding = false;
    let msg = '';

    if (action === 'strike') {
      const dmg = Math.max(8, hero.atk + Math.floor(Math.random() * 10));
      nextMonsterHp = Math.max(0, nextMonsterHp - dmg);
      msg = `You strike ${activeChapter.monsterName} for ${dmg} damage!`;
      playCardSound('flip', soundEnabled);
    } else if (action === 'spell') {
      if (nextHeroMp < 18) {
        setBattle((prev) => ({ ...prev, log: 'Not enough Mana (need 18 MP)!' }));
        setBusy(false);
        return;
      }
      nextHeroMp -= 18;
      const dmg = Math.round(hero.atk * 1.9 + Math.floor(Math.random() * 14));
      nextMonsterHp = Math.max(0, nextMonsterHp - dmg);
      msg = `🔥 Agni Spell blazes for ${dmg} magic damage!`;
      playCardSound('powerup', soundEnabled);
    } else if (action === 'heal') {
      if (hero.potions <= 0) {
        setBattle((prev) => ({ ...prev, log: 'No Amrit Potions left! Visit the Village Shop.' }));
        setBusy(false);
        return;
      }
      setHero((prev) => ({ ...prev, potions: Math.max(0, prev.potions - 1) }));
      const heal = 65;
      nextHeroHp = Math.min(hero.maxHp, nextHeroHp + heal);
      msg = `🪷 Amrit Potion restores +${heal} HP!`;
      playCardSound('coin', soundEnabled);
    } else if (action === 'guard') {
      guarding = true;
      nextHeroMp = Math.min(hero.maxMp, nextHeroMp + 16);
      msg = `🛡️ Royal Guard active! +16 MP restored.`;
      playCardSound('flip', soundEnabled);
    }

    setBattle((prev) => ({
      ...prev,
      heroHp: nextHeroHp,
      heroMp: nextHeroMp,
      monsterHp: nextMonsterHp,
      guarding,
      log: msg,
      shakeMonster: action === 'strike' || action === 'spell',
    }));

    // Check win
    if (nextMonsterHp <= 0) {
      setTimeout(() => {
        setBusy(false);
        finishVictory(activeChapter);
      }, 650);
      return;
    }

    // Monster counter-attack
    setTimeout(() => {
      const raw = activeChapter.atk + Math.floor(Math.random() * 8) - hero.def;
      const mDmg = Math.max(4, guarding ? Math.round(raw * 0.4) : raw);
      const afterHp = Math.max(0, nextHeroHp - mDmg);
      setBattle((prev) => ({
        ...prev,
        heroHp: afterHp,
        monsterHp: nextMonsterHp,
        heroMp: Math.min(hero.maxMp, nextHeroMp + 5),
        shakeMonster: false,
        shakeHero: true,
        log: `${msg} ${activeChapter.monsterName} hits back for ${mDmg} dmg!`,
      }));
      playCardSound('crash', soundEnabled);
      setTimeout(() => {
        setBattle((prev) => (prev ? { ...prev, shakeHero: false } : prev));
        setBusy(false);
        if (afterHp <= 0) setView('defeat');
      }, 360);
    }, 520);
  };

  const buyItem = (item) => {
    if (hero.gold < item.cost) {
      pushToast('Not enough Village Gold! Defeat monsters to earn more.', 'error');
      return;
    }
    playCardSound('reward', soundEnabled);
    setHero((prev) => {
      if (item.id === 'potion') return { ...prev, gold: prev.gold - item.cost, potions: prev.potions + 1 };
      if (item.id === 'sword') return { ...prev, gold: prev.gold - item.cost, atk: prev.atk + 8, weaponTier: prev.weaponTier + 1 };
      if (item.id === 'shield') return { ...prev, gold: prev.gold - item.cost, def: prev.def + 4, maxHp: prev.maxHp + 15, shieldTier: prev.shieldTier + 1 };
      if (item.id === 'mana') return { ...prev, gold: prev.gold - item.cost, maxMp: prev.maxMp + 20 };
      return prev;
    });
    pushToast(`Purchased ${item.name}!`, 'emerald');
  };

  const shopItems = [
    { id: 'potion', name: 'Amrit Potion', desc: 'Restores +65 HP in battle', cost: 40, icon: '🧪' },
    { id: 'sword', name: 'Vajra Blade Upgrade', desc: 'Permanent +8 Attack Power', cost: 95 + hero.weaponTier * 40, icon: '⚔️' },
    { id: 'shield', name: 'Lotus Aegis Upgrade', desc: 'Permanent +4 DEF & +15 Max HP', cost: 90 + hero.shieldTier * 35, icon: '🛡️' },
    { id: 'mana', name: 'Mana Crystal', desc: 'Permanent +20 Max MP', cost: 85, icon: '🔮' },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 space-y-5">
      {/* Header & Hero Stats */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/25 bg-royal-surface/90 px-4 py-3">
        <div className="flex items-center gap-3">
          <Link to="/games" className="rounded-lg border border-royal-border bg-royal-obsidian p-1.5 text-gold-light hover:border-gold">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="font-display text-sm sm:text-base font-bold gold-text">
              {lang === 'hi' ? 'माया ग्राम — शाही राक्षस यात्रा' : 'Maya Village — Royal Monster Quest'}
            </h1>
            <p className="text-[10px] text-[#A89EB5]">
              Lv.{hero.level} Hero • ATK {hero.atk} • DEF {hero.def} • HP {hero.maxHp} • Potions: {hero.potions}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 rounded-lg border border-gold/35 bg-gold/10 px-2.5 py-1 font-bold text-gold-light">
            <Coins className="w-3.5 h-3.5 text-gold" /> {hero.gold} Gold
          </span>
          <button type="button" onClick={() => setView('map')} className={view === 'map' ? 'btn-gold px-3 py-1.5 text-xs' : 'btn-ghost-gold px-3 py-1.5 text-xs'}>
            <MapIcon className="w-3.5 h-3.5" /> Map
          </button>
          <button type="button" onClick={() => setView('shop')} className={view === 'shop' ? 'btn-emerald px-3 py-1.5 text-xs' : 'btn-ghost-gold px-3 py-1.5 text-xs'}>
            <Store className="w-3.5 h-3.5" /> Village Shop
          </button>
        </div>
      </div>

      {/* 1. STORY CHAPTER MAP */}
      {view === 'map' && (
        <div className="space-y-4">
          <div className="royal-card p-5 border-gold/25 bg-gradient-to-r from-emerald-deep/35 via-royal-surface to-imperial-purple/30 text-center">
            <div className="text-[11px] font-bold uppercase tracking-widest text-emerald-glow">
              {lang === 'hi' ? 'जादुई गांव की कहानी' : 'Magic Village Adventure Map'}
            </div>
            <p className="text-xs text-[#CFC6DA] mt-1">
              Cleared {hero.clearedChapters.length} / {CHAPTERS.length} Chapters • Defeat monsters to earn Gold, Free Virtual Points & save Maya Village!
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {CHAPTERS.map((ch) => {
              const unlocked = ch.id <= hero.unlockedChapter;
              const cleared = hero.clearedChapters.includes(ch.id);
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => openChapter(ch)}
                  className={`text-left rounded-2xl border p-5 transition space-y-3 bg-gradient-to-br ${ch.monsterBg} ${
                    cleared
                      ? 'border-emerald-glow/55 hover:border-emerald-glow'
                      : unlocked
                        ? 'border-gold/55 hover:border-gold hover:-translate-y-0.5 shadow-gold'
                        : 'border-royal-border opacity-55'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gold-light">
                      Chapter {ch.id}
                    </span>
                    {cleared ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-glow" />
                    ) : unlocked ? (
                      <Swords className="w-4 h-4 text-gold" />
                    ) : (
                      <Lock className="w-4 h-4 text-[#8E849C]" />
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-4xl">{unlocked ? ch.monsterEmoji : '🔒'}</span>
                    <div>
                      <div className="font-display text-sm font-bold text-[#F5EFE0]">
                        {lang === 'hi' ? ch.locationHi : ch.locationEn}
                      </div>
                      <div className="text-[11px] text-gold-light/85">{ch.monsterName}</div>
                    </div>
                  </div>
                  <div className="flex justify-between text-[10px] text-[#CFC6DA] pt-2 border-t border-white/10">
                    <span>+{ch.rewardGold} Gold</span>
                    <span className="text-emerald-glow">+{ch.rewardPts} Free Pts</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. MAGIC VILLAGE SHOP */}
      {view === 'shop' && (
        <div className="grid sm:grid-cols-2 gap-4">
          {shopItems.map((item) => (
            <div key={item.id} className="royal-card p-5 flex items-center justify-between gap-4 border-gold/25">
              <div className="flex items-center gap-3.5">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-royal-obsidian border border-gold/30 text-2xl">
                  {item.icon}
                </span>
                <div>
                  <div className="font-display text-sm font-bold text-[#F5EFE0]">{item.name}</div>
                  <div className="text-xs text-[#A89EB5]">{item.desc}</div>
                </div>
              </div>
              <button type="button" onClick={() => buyItem(item)} className="btn-gold px-4 py-2 text-xs shrink-0">
                {item.cost} Gold
              </button>
            </div>
          ))}
        </div>
      )}

      {/* 3. STORY INTRO */}
      {view === 'story' && activeChapter && (
        <div className={`royal-card p-8 text-center space-y-5 border-gold/45 bg-gradient-to-b ${activeChapter.monsterBg}`}>
          <div className="text-xs font-bold uppercase tracking-widest text-gold">
            Chapter {activeChapter.id} • {lang === 'hi' ? activeChapter.locationHi : activeChapter.locationEn}
          </div>
          <div className="text-7xl animate-float">{activeChapter.monsterEmoji}</div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold gold-text">
            {activeChapter.monsterName}
          </h2>
          <p className="max-w-lg mx-auto text-sm text-[#E5DCEB] leading-relaxed">
            {lang === 'hi' ? activeChapter.storyHi : activeChapter.storyEn}
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button type="button" onClick={() => setView('map')} className="btn-ghost-gold px-5 py-2.5 text-sm">
              Back
            </button>
            <button type="button" onClick={startBattle} className="btn-gold px-7 py-2.5 text-sm">
              <Swords className="w-4 h-4" /> Begin Battle!
            </button>
          </div>
        </div>
      )}

      {/* 4. BATTLE ARENA */}
      {view === 'battle' && activeChapter && battle && (
        <div className={`royal-card p-6 sm:p-8 space-y-6 border-gold/45 bg-gradient-to-b ${activeChapter.monsterBg}`}>
          <div className="grid grid-cols-2 gap-6 items-center text-center">
            {/* Hero */}
            <div className={`space-y-3 transition-transform ${battle.shakeHero ? 'translate-x-2' : ''}`}>
              <div className="text-6xl sm:text-7xl">🧙‍♂️</div>
              <div className="font-display text-sm font-bold text-gold-light">Royal Hero (Lv.{hero.level})</div>
              <div className="space-y-1.5 max-w-[180px] mx-auto">
                <div className="h-3 rounded-full bg-royal-black/80 overflow-hidden border border-emerald-glow/40">
                  <div className="h-full bg-emerald-500 transition-all" style={{ width: `${(battle.heroHp / hero.maxHp) * 100}%` }} />
                </div>
                <div className="text-[11px] font-bold text-emerald-glow">HP {battle.heroHp}/{hero.maxHp}</div>
                <div className="h-2 rounded-full bg-royal-black/80 overflow-hidden border border-[#C084FC]/40">
                  <div className="h-full bg-purple-500 transition-all" style={{ width: `${(battle.heroMp / hero.maxMp) * 100}%` }} />
                </div>
                <div className="text-[10px] font-bold text-[#D8B4FE]">MP {battle.heroMp}/{hero.maxMp}</div>
              </div>
            </div>

            {/* Monster */}
            <div className={`space-y-3 transition-transform ${battle.shakeMonster ? '-translate-x-2 scale-95' : ''}`}>
              <div className="text-6xl sm:text-7xl">{activeChapter.monsterEmoji}</div>
              <div className="font-display text-sm font-bold text-red-200">{activeChapter.monsterName}</div>
              <div className="space-y-1.5 max-w-[180px] mx-auto">
                <div className="h-3 rounded-full bg-royal-black/80 overflow-hidden border border-red-400/40">
                  <div className="h-full bg-red-500 transition-all" style={{ width: `${(battle.monsterHp / battle.monsterMaxHp) * 100}%` }} />
                </div>
                <div className="text-[11px] font-bold text-red-200">HP {battle.monsterHp}/{battle.monsterMaxHp}</div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-gold/30 bg-royal-black/75 px-4 py-2.5 text-center text-xs font-medium text-gold-light">
            {battle.log}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <button type="button" disabled={busy} onClick={() => performAction('strike')} className="btn-gold py-3 text-xs">
              <Swords className="w-4 h-4" /> Strike
            </button>
            <button type="button" disabled={busy} onClick={() => performAction('spell')} className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#C084FC]/50 bg-imperial-purple py-3 text-xs font-bold text-[#F3E8FF] hover:brightness-110 disabled:opacity-50">
              <Flame className="w-4 h-4 text-amber-300" /> Agni (18 MP)
            </button>
            <button type="button" disabled={busy} onClick={() => performAction('heal')} className="btn-emerald py-3 text-xs">
              <Heart className="w-4 h-4" /> Potion ({hero.potions})
            </button>
            <button type="button" disabled={busy} onClick={() => performAction('guard')} className="btn-ghost-gold py-3 text-xs">
              <Shield className="w-4 h-4" /> Guard (+MP)
            </button>
          </div>
        </div>
      )}

      {/* 5. VICTORY */}
      {view === 'victory' && activeChapter && (
        <div className="royal-card p-8 text-center space-y-4 border-emerald-glow/50">
          <Trophy className="w-14 h-14 text-gold mx-auto" />
          <h2 className="font-display text-3xl font-bold gold-text">
            {activeChapter.id === 6 ? 'Maya Village Saved Forever!' : 'Chapter Cleared!'}
          </h2>
          <p className="text-xs text-[#CFC6DA]">You defeated {activeChapter.monsterName}!</p>
          <div className="inline-flex items-center gap-3 rounded-full border border-emerald-glow/40 bg-emerald-deep/60 px-5 py-1.5 text-xs font-bold text-emerald-glow">
            <Sparkles className="w-4 h-4" /> +{activeChapter.rewardGold} Village Gold • +{activeChapter.rewardPts} Free Pts • +{activeChapter.rewardXp} XP
          </div>
          <div className="flex justify-center gap-3 pt-2">
            <button type="button" onClick={() => setView('shop')} className="btn-ghost-gold px-5 py-2.5 text-sm">
              <Store className="w-4 h-4" /> Upgrade Gear
            </button>
            <button type="button" onClick={() => setView('map')} className="btn-gold px-6 py-2.5 text-sm">
              Continue Story
            </button>
          </div>
        </div>
      )}

      {/* 6. DEFEAT */}
      {view === 'defeat' && activeChapter && (
        <div className="royal-card p-8 text-center space-y-4 border-red-400/40">
          <div className="text-5xl">💫</div>
          <h2 className="font-display text-2xl font-bold text-red-200">Defeated in Battle</h2>
          <p className="text-xs text-[#CFC6DA]">Visit the Magic Village Shop to stock Amrit Potions or upgrade your Vajra Blade!</p>
          <div className="flex justify-center gap-3">
            <button type="button" onClick={() => setView('shop')} className="btn-emerald px-5 py-2.5 text-sm">
              <Store className="w-4 h-4" /> Village Shop
            </button>
            <button type="button" onClick={startBattle} className="btn-gold px-6 py-2.5 text-sm">
              <RotateCcw className="w-4 h-4" /> Retry Battle
            </button>
          </div>
        </div>
      )}

      <AdBanner slot={AD_SLOTS.postMatch} compact />
    </div>
  );
}
