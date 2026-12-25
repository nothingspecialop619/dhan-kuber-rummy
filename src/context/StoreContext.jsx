import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  ACHIEVEMENTS_CATALOG,
  COSMETICS_CATALOG,
  DAILY_STREAK_REWARDS,
  INITIAL_LEADERBOARD,
  INITIAL_PROMOS,
  INITIAL_ROOMS,
} from '../lib/mockData';
import { generateRoomCode, getClientErrorLogs, clearClientErrorLogs, sanitizeText } from '../lib/security';
import { MAX_REWARDED_ADS_PER_DAY, REWARDED_AD_POINTS, DIAMOND_PACKS, ROYAL_PASS_DIAMOND_COST } from '../lib/monetization';
import { playCardSound } from '../lib/sounds';
import { useAuth } from './AuthContext';

const StoreContext = createContext(null);
const STORE_KEY = 'dkr_app_store_v1';

function createInitialStore() {
  return {
    transactions: [
      {
        id: 'tx_welcome_seed',
        userId: 'usr_demo_player',
        type: 'welcome_bonus',
        amount: 5000,
        balanceAfter: 5000,
        description: 'Royal Welcome Bonus (Free Virtual Entertainment Points)',
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 6).toISOString(),
      },
      {
        id: 'tx_daily_seed',
        userId: 'usr_demo_player',
        type: 'daily_bonus',
        amount: 350,
        balanceAfter: 5350,
        description: 'Day 2 Daily Royal Bonus',
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
      },
      {
        id: 'tx_match_seed',
        userId: 'usr_demo_player',
        type: 'match_reward',
        amount: 1100,
        balanceAfter: 6450,
        description: 'Victory Bonus — Royal Emerald Practice Table',
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
      },
    ],
    matches: [
      {
        id: 'hist_1',
        userId: 'usr_demo_player',
        mode: 'practice_ai',
        roomName: 'Royal Practice Table',
        result: 'win',
        points: 0,
        chipsDelta: 500,
        xpEarned: 150,
        winnerName: 'Aarav Verma',
        opponents: ['Maharaja Vikram', 'Rani Padmavati'],
        wildJokerRank: '7',
        turnsCount: 14,
        completedAt: new Date(Date.now() - 1000 * 60 * 60 * 11).toISOString(),
      },
      {
        id: 'hist_2',
        userId: 'usr_demo_player',
        mode: 'practice_ai',
        roomName: 'Royal Practice Table',
        result: 'loss',
        points: 24,
        chipsDelta: 50,
        xpEarned: 45,
        winnerName: 'Rani Padmavati',
        opponents: ['Rani Padmavati', 'Pandit Aryaman'],
        wildJokerRank: 'Q',
        turnsCount: 19,
        completedAt: new Date(Date.now() - 1000 * 60 * 60 * 28).toISOString(),
      },
    ],
    rooms: INITIAL_ROOMS,
    promos: INITIAL_PROMOS,
    redeemedPromos: {}, // { [userId]: [promoCode] }
    claimedAchievements: {}, // { [userId]: [achievementId] }
    notifications: [
      {
        id: 'notif_welcome',
        userId: null, // broadcast
        titleEn: 'Welcome to Dhan Kuber Rummy!',
        titleHi: 'धन कुबेर रम्मी में आपका स्वागत है!',
        bodyEn: 'Try promo code KUBER2026 in your Virtual Wallet for 1,000 free entertainment points.',
        bodyHi: '1,000 मुफ़्त एंटरटेनमेंट पॉइंट्स के लिए वर्चुअल वॉलेट में प्रोमो कोड KUBER2026 आज़माएं।',
        category: 'reward',
        isRead: false,
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
      },
      {
        id: 'notif_fairplay',
        userId: null,
        titleEn: '100% Free-to-Play Pledge',
        titleHi: '100% मुफ़्त मनोरंजन संकल्प',
        bodyEn: 'All chips are strictly entertainment points with zero real-money value.',
        bodyHi: 'सभी चिप्स केवल मनोरंजन पॉइंट्स हैं और इनका कोई नकद मूल्य नहीं है।',
        category: 'info',
        isRead: false,
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
      },
    ],
    supportTickets: [
      {
        id: 'tkt_101',
        name: 'Suresh Menon',
        email: 'suresh@example.in',
        subject: 'Hindi language support praise',
        message: 'Love how smoothly the Hindi UI switches during practice games!',
        status: 'resolved',
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 36).toISOString(),
      },
    ],
    auditLogs: [
      {
        id: 'aud_1',
        actor: 'kuber_admin',
        action: 'promo_created',
        target: 'KUBER2026',
        details: 'Created launch festival reward code (1,000 virtual points)',
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
      },
    ],
    monetization: {
      adsEnabled: true,
      rewardedAdsEnabled: true,
      impressions: {}, // { [slotId]: number }
      rewardedClaimsByUserDay: {}, // { [`${userId}_${YYYY-MM-DD}`]: number }
    },
  };
}

function loadStore() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) {
      const seed = createInitialStore();
      localStorage.setItem(STORE_KEY, JSON.stringify(seed));
      return seed;
    }
    return { ...createInitialStore(), ...JSON.parse(raw) };
  } catch {
    return createInitialStore();
  }
}

export function StoreProvider({ children }) {
  const { user, allUsers, updateUserRecord } = useAuth();
  const [store, setStore] = useState(loadStore);
  const [toasts, setToasts] = useState([]);
  const [soundEnabled, setSoundEnabled] = useState(() => localStorage.getItem('dkr_sound') !== 'off');
  const [errorLogs, setErrorLogs] = useState(() => getClientErrorLogs());

  // Persist store changes & broadcast across browser tabs for real-time room sync
  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(store));
    } catch {
      // ignore quota error
    }
  }, [store]);

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel('dkr_realtime_sync');
    ch.onmessage = (ev) => {
      if (ev.data?.type === 'rooms_update' && Array.isArray(ev.data.rooms)) {
        setStore((prev) => ({ ...prev, rooms: ev.data.rooms }));
      }
    };
    return () => ch.close();
  }, []);

  const broadcastRooms = useCallback((rooms) => {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel('dkr_realtime_sync');
      ch.postMessage({ type: 'rooms_update', rooms });
      ch.close();
    }
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      localStorage.setItem('dkr_sound', next ? 'on' : 'off');
      return next;
    });
  }, []);

  const pushToast = useCallback((message, type = 'gold') => {
    const id = `tst_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addNotification = useCallback((notif) => {
    setStore((prev) => ({
      ...prev,
      notifications: [
        {
          id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          isRead: false,
          createdAt: new Date().toISOString(),
          category: 'info',
          ...notif,
        },
        ...prev.notifications,
      ].slice(0, 40),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setStore((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, isRead: true })),
    }));
  }, []);

  const userNotifications = useMemo(
    () => store.notifications.filter((n) => !n.userId || n.userId === user?.id),
    [store.notifications, user?.id]
  );

  const unreadCount = useMemo(
    () => userNotifications.filter((n) => !n.isRead).length,
    [userNotifications]
  );

  const canClaimDaily = useMemo(() => {
    if (!user?.lastDailyClaimAt) return true;
    const elapsed = Date.now() - new Date(user.lastDailyClaimAt).getTime();
    return elapsed >= 20 * 60 * 60 * 1000;
  }, [user?.lastDailyClaimAt]);

  const claimDailyReward = useCallback(() => {
    if (!user) return { error: 'Please sign in first.' };
    if (!canClaimDaily) return { error: 'Already claimed today! Come back tomorrow.' };

    const last = user.lastDailyClaimAt ? new Date(user.lastDailyClaimAt).getTime() : 0;
    const keepStreak = last > 0 && Date.now() - last < 48 * 60 * 60 * 1000;
    const newStreak = keepStreak ? (user.loginStreak % 7) + 1 : 1;
    const amount = DAILY_STREAK_REWARDS[newStreak - 1];
    const newBalance = (user.virtualChips || 0) + amount;

    updateUserRecord(user.id, {
      virtualChips: newBalance,
      loginStreak: newStreak,
      lastDailyClaimAt: new Date().toISOString(),
    });

    setStore((prev) => ({
      ...prev,
      transactions: [
        {
          id: `tx_${Date.now()}`,
          userId: user.id,
          type: 'daily_bonus',
          amount,
          balanceAfter: newBalance,
          description: `Day ${newStreak} Daily Royal Bonus`,
          createdAt: new Date().toISOString(),
        },
        ...prev.transactions,
      ],
    }));

    playCardSound('reward', soundEnabled);
    pushToast(`+${amount.toLocaleString()} Virtual Points claimed (Day ${newStreak} Streak)!`, 'emerald');
    return { amount, streak: newStreak, balance: newBalance };
  }, [user, canClaimDaily, updateUserRecord, pushToast, soundEnabled]);

  const redeemPromoCode = useCallback(
    (rawCode) => {
      if (!user) return { error: 'Please sign in first.' };
      const code = sanitizeText(String(rawCode || '').toUpperCase(), 24);
      const promo = store.promos.find((p) => p.code === code);
      if (!promo || !promo.isActive) {
        playCardSound('error', soundEnabled);
        return { error: 'Invalid or inactive promotional code.' };
      }
      if (promo.expiresAt && new Date(promo.expiresAt).getTime() < Date.now()) {
        return { error: 'This promo code has expired.' };
      }
      const userUsed = store.redeemedPromos[user.id] || [];
      if (userUsed.includes(code)) {
        return { error: 'You have already redeemed this promo code.' };
      }
      if (promo.redemptionCount >= promo.maxRedemptions) {
        return { error: 'Promo code redemption limit reached.' };
      }

      const newBalance = (user.virtualChips || 0) + promo.rewardChips;
      updateUserRecord(user.id, { virtualChips: newBalance });

      setStore((prev) => ({
        ...prev,
        promos: prev.promos.map((p) =>
          p.code === code ? { ...p, redemptionCount: p.redemptionCount + 1 } : p
        ),
        redeemedPromos: {
          ...prev.redeemedPromos,
          [user.id]: [...(prev.redeemedPromos[user.id] || []), code],
        },
        transactions: [
          {
            id: `tx_${Date.now()}`,
            userId: user.id,
            type: 'promo_reward',
            amount: promo.rewardChips,
            balanceAfter: newBalance,
            description: `Promo Code Redeemed: ${code}`,
            createdAt: new Date().toISOString(),
          },
          ...prev.transactions,
        ],
      }));

      playCardSound('reward', soundEnabled);
      pushToast(`+${promo.rewardChips.toLocaleString()} Virtual Points from ${code}!`, 'emerald');
      return { amount: promo.rewardChips, code };
    },
    [user, store.promos, store.redeemedPromos, updateUserRecord, pushToast, soundEnabled]
  );

  const unlockCosmetic = useCallback(
    (cosmeticId) => {
      if (!user) return { error: 'Please sign in first.' };
      const item = COSMETICS_CATALOG.find((c) => c.id === cosmeticId);
      if (!item) return { error: 'Cosmetic item not found.' };
      const owned = user.ownedCosmetics || [];
      if (owned.includes(cosmeticId)) return { success: true, alreadyOwned: true };
      if ((user.virtualChips || 0) < item.virtualCost) {
        playCardSound('error', soundEnabled);
        return { error: 'Not enough free virtual points. Claim daily rewards or play matches!' };
      }

      const newBalance = user.virtualChips - item.virtualCost;
      updateUserRecord(user.id, {
        virtualChips: newBalance,
        ownedCosmetics: [...owned, cosmeticId],
      });

      if (item.virtualCost > 0) {
        setStore((prev) => ({
          ...prev,
          transactions: [
            {
              id: `tx_${Date.now()}`,
              userId: user.id,
              type: 'cosmetic_unlock',
              amount: -item.virtualCost,
              balanceAfter: newBalance,
              description: `Unlocked Cosmetic: ${item.nameEn}`,
              createdAt: new Date().toISOString(),
            },
            ...prev.transactions,
          ],
        }));
      }

      playCardSound('reward', soundEnabled);
      pushToast(`Unlocked "${item.nameEn}"!`, 'gold');
      return { success: true };
    },
    [user, updateUserRecord, pushToast, soundEnabled]
  );

  const equipCosmetic = useCallback(
    (cosmeticId) => {
      if (!user) return { error: 'Please sign in first.' };
      const item = COSMETICS_CATALOG.find((c) => c.id === cosmeticId);
      if (!item) return { error: 'Item not found.' };
      const owned = user.ownedCosmetics || [];
      if (!item.isDefault && !owned.includes(cosmeticId)) {
        return { error: 'Unlock this cosmetic first.' };
      }

      const patch = {};
      if (item.category === 'card_back') patch.equippedCardBack = cosmeticId;
      if (item.category === 'table_background') patch.equippedTable = cosmeticId;
      if (item.category === 'badge') patch.equippedBadge = user.equippedBadge === cosmeticId ? null : cosmeticId;
      if (item.category === 'theme') patch.equippedTheme = cosmeticId;
      if (item.category === 'avatar' && item.avatarKey) patch.avatarId = item.avatarKey;

      updateUserRecord(user.id, patch);
      pushToast(`Equipped "${item.nameEn}"`, 'gold');
      return { success: true };
    },
    [user, updateUserRecord, pushToast]
  );

  const recordJetpackResult = useCallback(
    ({ distance, coins, score }) => {
      if (!user) return { pointsEarned: 0, xpEarned: 0, isNewBest: false };
      const pointsEarned = Math.max(10, Math.min(600, Math.round(coins * 2 + distance / 15)));
      const xpEarned = Math.max(15, Math.min(250, Math.round(distance / 12 + coins)));
      const prevBest = user.jetpackBestDistance || 0;
      const isNewBest = distance > prevBest;
      const newBalance = (user.virtualChips || 0) + pointsEarned;

      updateUserRecord(user.id, (prev) => ({
        virtualChips: newBalance,
        xp: (prev.xp || 0) + xpEarned,
        jetpackBestDistance: Math.max(prev.jetpackBestDistance || 0, distance),
        jetpackRuns: (prev.jetpackRuns || 0) + 1,
      }));

      setStore((prev) => ({
        ...prev,
        transactions: [
          {
            id: `tx_jp_${Date.now()}`,
            userId: user.id,
            type: 'match_reward',
            amount: pointsEarned,
            balanceAfter: newBalance,
            description: `Kuber Jetpack Dash — ${distance}m (${coins} coins)`,
            createdAt: new Date().toISOString(),
          },
          ...prev.transactions,
        ],
      }));

      return { pointsEarned, xpEarned, isNewBest, best: Math.max(prevBest, distance), score };
    },
    [user, updateUserRecord]
  );

  const recordArcadeReward = useCallback(
    ({ gameId, gameName, points = 0, xp = 0, summaryText = '' }) => {
      const safePts = Math.max(0, Math.min(800, Math.round(points)));
      const safeXp = Math.max(0, Math.min(350, Math.round(xp)));
      if (!user) return { pointsEarned: 0, xpEarned: 0 };

      const newBalance = (user.virtualChips || 0) + safePts;
      updateUserRecord(user.id, (prev) => ({
        virtualChips: newBalance,
        xp: (prev.xp || 0) + safeXp,
        arcadeRuns: {
          ...(prev.arcadeRuns || {}),
          [gameId]: ((prev.arcadeRuns || {})[gameId] || 0) + 1,
        },
      }));

      if (safePts > 0) {
        setStore((prev) => ({
          ...prev,
          transactions: [
            {
              id: `tx_arc_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
              userId: user.id,
              type: 'match_reward',
              amount: safePts,
              balanceAfter: newBalance,
              description: summaryText || `${gameName} Reward`,
              createdAt: new Date().toISOString(),
            },
            ...prev.transactions,
          ],
        }));
      }

      return { pointsEarned: safePts, xpEarned: safeXp };
    },
    [user, updateUserRecord]
  );

  const recordMatchResult = useCallback(
    ({ mode = 'practice_ai', roomName = 'Royal Practice Table', result, points, winnerName, opponents, wildJokerRank, turnsCount }) => {
      if (!user) return null;
      const isWin = result === 'win';
      const chipsDelta = isWin ? 500 : result === 'drop' ? 0 : 75;
      const xpEarned = isWin ? 180 : result === 'drop' ? 20 : 60;

      const newBalance = (user.virtualChips || 0) + chipsDelta;
      const newStreak = isWin ? (user.currentStreak || 0) + 1 : 0;

      updateUserRecord(user.id, (prev) => ({
        virtualChips: newBalance,
        xp: (prev.xp || 0) + xpEarned,
        matchesPlayed: (prev.matchesPlayed || 0) + 1,
        matchesWon: (prev.matchesWon || 0) + (isWin ? 1 : 0),
        currentStreak: newStreak,
        bestStreak: Math.max(prev.bestStreak || 0, newStreak),
      }));

      const matchRecord = {
        id: `hist_${Date.now()}`,
        userId: user.id,
        mode,
        roomName,
        result,
        points,
        chipsDelta,
        xpEarned,
        winnerName,
        opponents,
        wildJokerRank,
        turnsCount,
        completedAt: new Date().toISOString(),
      };

      setStore((prev) => ({
        ...prev,
        matches: [matchRecord, ...prev.matches].slice(0, 60),
        transactions:
          chipsDelta > 0
            ? [
                {
                  id: `tx_${Date.now()}`,
                  userId: user.id,
                  type: 'match_reward',
                  amount: chipsDelta,
                  balanceAfter: newBalance,
                  description: isWin ? `Victory Bonus — ${roomName}` : `Practice Participation — ${roomName}`,
                  createdAt: new Date().toISOString(),
                },
                ...prev.transactions,
              ]
            : prev.transactions,
      }));

      return { chipsDelta, xpEarned };
    },
    [user, updateUserRecord]
  );

  const claimAchievement = useCallback(
    (achievementId) => {
      if (!user) return { error: 'Sign in first' };
      const ach = ACHIEVEMENTS_CATALOG.find((a) => a.id === achievementId);
      if (!ach) return { error: 'Achievement not found' };
      const claimed = store.claimedAchievements[user.id] || [];
      if (claimed.includes(achievementId)) return { error: 'Already claimed' };

      const metricVal =
        ach.metric === 'ownedCosmeticsCount'
          ? (user.ownedCosmetics || []).length
          : user[ach.metric] || 0;
      if (metricVal < ach.target) return { error: 'Achievement not yet completed' };

      const newBalance = (user.virtualChips || 0) + ach.rewardChips;
      updateUserRecord(user.id, (prev) => ({
        virtualChips: newBalance,
        xp: (prev.xp || 0) + ach.rewardXp,
      }));

      setStore((prev) => ({
        ...prev,
        claimedAchievements: {
          ...prev.claimedAchievements,
          [user.id]: [...(prev.claimedAchievements[user.id] || []), achievementId],
        },
        transactions: [
          {
            id: `tx_${Date.now()}`,
            userId: user.id,
            type: 'achievement_reward',
            amount: ach.rewardChips,
            balanceAfter: newBalance,
            description: `Achievement: ${ach.titleEn}`,
            createdAt: new Date().toISOString(),
          },
          ...prev.transactions,
        ],
      }));

      playCardSound('reward', soundEnabled);
      pushToast(`Achievement claimed: +${ach.rewardChips} pts & +${ach.rewardXp} XP!`, 'emerald');
      return { success: true };
    },
    [user, store.claimedAchievements, updateUserRecord, pushToast, soundEnabled]
  );

  // Room Management (Local + Cross-tab BroadcastChannel real-time sync)
  const createRoom = useCallback(
    ({ name, mode = 'private_room', maxPlayers = 4, difficulty = 'royal' }) => {
      if (!user) return { error: 'Please sign in first' };
      const room = {
        id: `room_${Date.now()}`,
        roomCode: generateRoomCode(),
        name: sanitizeText(name || `${user.displayName}'s Royal Court`, 48),
        mode,
        status: 'waiting',
        maxPlayers: Math.min(4, Math.max(2, Number(maxPlayers) || 4)),
        hostId: user.id,
        hostName: user.displayName,
        difficulty,
        players: [
          { id: user.id, displayName: user.displayName, avatarId: user.avatarId, isReady: true, isBot: false },
        ],
        createdAt: new Date().toISOString(),
      };
      setStore((prev) => {
        const nextRooms = [room, ...prev.rooms];
        broadcastRooms(nextRooms);
        return { ...prev, rooms: nextRooms };
      });
      pushToast(`Room ${room.roomCode} created!`, 'emerald');
      return { room };
    },
    [user, broadcastRooms, pushToast]
  );

  const joinRoomByCode = useCallback(
    (code) => {
      if (!user) return { error: 'Please sign in first' };
      const clean = String(code || '').trim().toUpperCase();
      const target = store.rooms.find((r) => r.roomCode === clean);
      if (!target) return { error: 'No active room found with that code.' };
      if (!target.players.some((p) => p.id === user.id) && target.players.length >= target.maxPlayers) {
        return { error: 'This room is already full.' };
      }
      setStore((prev) => {
        const nextRooms = prev.rooms.map((r) => {
          if (r.roomCode !== clean) return r;
          if (r.players.some((p) => p.id === user.id)) return r;
          return {
            ...r,
            players: [
              ...r.players,
              { id: user.id, displayName: user.displayName, avatarId: user.avatarId, isReady: true, isBot: false },
            ],
          };
        });
        broadcastRooms(nextRooms);
        return { ...prev, rooms: nextRooms };
      });
      return { room: target };
    },
    [user, store.rooms, broadcastRooms]
  );

  // Support Tickets
  const submitSupportTicket = useCallback(
    ({ name, email, subject, message }) => {
      const ticket = {
        id: `tkt_${Date.now()}`,
        userId: user?.id || null,
        name: sanitizeText(name, 60),
        email: sanitizeText(email, 80),
        subject: sanitizeText(subject, 100),
        message: sanitizeText(message, 600),
        status: 'open',
        createdAt: new Date().toISOString(),
      };
      setStore((prev) => ({ ...prev, supportTickets: [ticket, ...prev.supportTickets] }));
      pushToast('Support request submitted! Our team will review it shortly.', 'emerald');
      return { ticket };
    },
    [user?.id, pushToast]
  );

  // Admin Actions (RBAC protected in UI + server-side in Supabase)
  const adminToggleSuspension = useCallback(
    (targetUserId, suspend, reason = 'Policy compliance review') => {
      if (user?.role !== 'admin') return { error: 'Unauthorized' };
      if (targetUserId === user.id) return { error: 'Cannot suspend your own admin account.' };
      updateUserRecord(targetUserId, {
        isSuspended: suspend,
        suspendedReason: suspend ? sanitizeText(reason, 160) : null,
      });
      setStore((prev) => ({
        ...prev,
        auditLogs: [
          {
            id: `aud_${Date.now()}`,
            actor: user.username,
            action: suspend ? 'user_suspended' : 'user_unsuspended',
            target: targetUserId,
            details: suspend ? reason : 'Suspension lifted',
            createdAt: new Date().toISOString(),
          },
          ...prev.auditLogs,
        ],
      }));
      pushToast(suspend ? 'Account suspended' : 'Account restored', suspend ? 'error' : 'emerald');
      return { success: true };
    },
    [user, updateUserRecord, pushToast]
  );

  const adminCreatePromo = useCallback(
    ({ code, title, rewardChips, maxRedemptions = 1000, expiresAt = '2027-12-31' }) => {
      if (user?.role !== 'admin') return { error: 'Unauthorized' };
      const cleanCode = sanitizeText(String(code || '').toUpperCase(), 20).replace(/[^A-Z0-9]/g, '');
      if (cleanCode.length < 4) return { error: 'Code must be 4–20 alphanumeric characters.' };
      if (store.promos.some((p) => p.code === cleanCode)) return { error: 'Code already exists.' };

      const promo = {
        id: `promo_${Date.now()}`,
        code: cleanCode,
        title: sanitizeText(title || cleanCode, 60),
        rewardChips: Math.min(10000, Math.max(50, Number(rewardChips) || 500)),
        maxRedemptions: Math.max(1, Number(maxRedemptions) || 500),
        redemptionCount: 0,
        isActive: true,
        expiresAt,
      };
      setStore((prev) => ({
        ...prev,
        promos: [promo, ...prev.promos],
        auditLogs: [
          {
            id: `aud_${Date.now()}`,
            actor: user.username,
            action: 'promo_created',
            target: cleanCode,
            details: `${promo.rewardChips} free virtual points (${promo.title})`,
            createdAt: new Date().toISOString(),
          },
          ...prev.auditLogs,
        ],
      }));
      pushToast(`Promo code ${cleanCode} created!`, 'emerald');
      return { promo };
    },
    [user, store.promos, pushToast]
  );

  const adminTogglePromo = useCallback(
    (promoId) => {
      if (user?.role !== 'admin') return;
      setStore((prev) => ({
        ...prev,
        promos: prev.promos.map((p) => (p.id === promoId ? { ...p, isActive: !p.isActive } : p)),
      }));
    },
    [user]
  );

  const adminResolveTicket = useCallback(
    (ticketId) => {
      if (user?.role !== 'admin') return;
      setStore((prev) => ({
        ...prev,
        supportTickets: prev.supportTickets.map((t) =>
          t.id === ticketId ? { ...t, status: t.status === 'resolved' ? 'open' : 'resolved' } : t
        ),
      }));
    },
    [user]
  );

  const refreshErrorLogs = useCallback(() => setErrorLogs(getClientErrorLogs()), []);
  const clearAllErrorLogs = useCallback(() => {
    clearClientErrorLogs();
    setErrorLogs([]);
  }, []);

  // Monetization Helpers (Compliant Display Ads + Optional Rewarded Free-Point Bonus)
  const recordAdImpression = useCallback((slotId) => {
    if (!slotId) return;
    setStore((prev) => {
      const m = prev.monetization || { adsEnabled: true, rewardedAdsEnabled: true, impressions: {}, rewardedClaimsByUserDay: {} };
      return {
        ...prev,
        monetization: {
          ...m,
          impressions: {
            ...m.impressions,
            [slotId]: (m.impressions?.[slotId] || 0) + 1,
          },
        },
      };
    });
  }, []);

  const todayKey = new Date().toISOString().slice(0, 10);
  const rewardedAdsWatchedToday = useMemo(() => {
    if (!user) return 0;
    return store.monetization?.rewardedClaimsByUserDay?.[`${user.id}_${todayKey}`] || 0;
  }, [user, store.monetization, todayKey]);

  const claimRewardedAdBonus = useCallback(() => {
    if (!user) return { error: 'Please sign in first.' };
    if (store.monetization?.rewardedAdsEnabled === false) {
      return { error: 'Optional bonus ads are currently paused.' };
    }
    const key = `${user.id}_${todayKey}`;
    const used = store.monetization?.rewardedClaimsByUserDay?.[key] || 0;
    if (used >= MAX_REWARDED_ADS_PER_DAY) {
      return { error: `Daily limit reached (${MAX_REWARDED_ADS_PER_DAY}/${MAX_REWARDED_ADS_PER_DAY}). Come back tomorrow!` };
    }

    const newBalance = (user.virtualChips || 0) + REWARDED_AD_POINTS;
    updateUserRecord(user.id, { virtualChips: newBalance });

    setStore((prev) => {
      const m = prev.monetization || { adsEnabled: true, rewardedAdsEnabled: true, impressions: {}, rewardedClaimsByUserDay: {} };
      return {
        ...prev,
        monetization: {
          ...m,
          rewardedClaimsByUserDay: {
            ...m.rewardedClaimsByUserDay,
            [key]: used + 1,
          },
        },
        transactions: [
          {
            id: `tx_${Date.now()}`,
            userId: user.id,
            type: 'promo_reward',
            amount: REWARDED_AD_POINTS,
            balanceAfter: newBalance,
            description: `Optional Sponsor Bonus Ad (${used + 1}/${MAX_REWARDED_ADS_PER_DAY})`,
            createdAt: new Date().toISOString(),
          },
          ...prev.transactions,
        ],
      };
    });

    playCardSound('reward', soundEnabled);
    pushToast(`+${REWARDED_AD_POINTS} Free Virtual Points earned from sponsor bonus!`, 'emerald');
    return { amount: REWARDED_AD_POINTS, used: used + 1 };
  }, [user, store.monetization, todayKey, updateUserRecord, pushToast, soundEnabled]);

  // BGMI-style Shahi Diamonds (STRICTLY cosmetic-only / Ad-Free Pass — NEVER converts to Rummy chips)
  const simulateDiamondPackCheckout = useCallback(
    (packId) => {
      if (!user) return { error: 'Please sign in first.' };
      const pack = DIAMOND_PACKS.find((p) => p.id === packId);
      if (!pack) return { error: 'Invalid cosmetic diamond pack.' };
      const total = pack.diamonds + (pack.bonus || 0);
      const nextDiamonds = (user.shahiDiamonds || 0) + total;
      updateUserRecord(user.id, { shahiDiamonds: nextDiamonds });
      setStore((prev) => ({
        ...prev,
        transactions: [
          {
            id: `tx_dia_${Date.now()}`,
            userId: user.id,
            type: 'cosmetic_unlock',
            amount: total,
            balanceAfter: user.virtualChips || 0,
            description: `Demo Preview: +${total} Shahi Diamonds (Cosmetic-Only Currency, Non-Convertible)`,
            createdAt: new Date().toISOString(),
          },
          ...prev.transactions,
        ],
      }));
      playCardSound('reward', soundEnabled);
      pushToast(`Demo Checkout: +${total} Shahi Diamonds added (Cosmetics & Royal Pass Only)!`, 'gold');
      return { total, nextDiamonds };
    },
    [user, updateUserRecord, pushToast, soundEnabled]
  );

  const activateRoyalPassWithDiamonds = useCallback(() => {
    if (!user) return { error: 'Please sign in first.' };
    if (user.royalPassActive) return { error: 'Royal Pass is already active!' };
    if ((user.shahiDiamonds || 0) < ROYAL_PASS_DIAMOND_COST) {
      playCardSound('error', soundEnabled);
      return { error: `Need ${ROYAL_PASS_DIAMOND_COST} Shahi Diamonds to activate Ad-Free Royal Pass.` };
    }
    const nextDiamonds = (user.shahiDiamonds || 0) - ROYAL_PASS_DIAMOND_COST;
    const owned = user.ownedCosmetics || [];
    const bonusSkins = ['maharaja_crimson', 'imperial_amethyst_felt', 'badge_kuber_crown'];
    const mergedOwned = Array.from(new Set([...owned, ...bonusSkins]));

    updateUserRecord(user.id, {
      shahiDiamonds: nextDiamonds,
      royalPassActive: true,
      ownedCosmetics: mergedOwned,
    });
    playCardSound('win', soundEnabled);
    pushToast('Royal Pass Activated! Display ads disabled + 3 exclusive royal skins unlocked!', 'emerald');
    return { success: true };
  }, [user, updateUserRecord, pushToast, soundEnabled]);

  const adminToggleMonetization = useCallback(
    (field) => {
      if (user?.role !== 'admin') return;
      setStore((prev) => {
        const m = prev.monetization || { adsEnabled: true, rewardedAdsEnabled: true, impressions: {}, rewardedClaimsByUserDay: {} };
        const nextVal = !m[field];
        return {
          ...prev,
          monetization: { ...m, [field]: nextVal },
          auditLogs: [
            {
              id: `aud_${Date.now()}`,
              actor: user.username,
              action: 'monetization_updated',
              target: field,
              details: `${field} set to ${nextVal}`,
              createdAt: new Date().toISOString(),
            },
            ...prev.auditLogs,
          ],
        };
      });
    },
    [user]
  );

  // Combined live leaderboard
  const leaderboard = useMemo(() => {
    const merged = [...INITIAL_LEADERBOARD];
    for (const u of allUsers) {
      if (u.isSuspended) continue;
      if (!merged.some((m) => m.username === u.username)) {
        merged.push({
          id: u.id,
          username: u.username,
          displayName: u.displayName,
          avatarId: u.avatarId,
          equippedBadge: u.equippedBadge,
          level: u.level || 1,
          xp: u.xp || 0,
          matchesPlayed: u.matchesPlayed || 0,
          matchesWon: u.matchesWon || 0,
          bestStreak: u.bestStreak || 0,
          virtualChips: u.virtualChips || 0,
        });
      }
    }
    return merged
      .map((entry) => ({
        ...entry,
        winRate:
          entry.matchesPlayed > 0
            ? Math.round((entry.matchesWon / entry.matchesPlayed) * 100)
            : 0,
      }))
      .sort((a, b) => b.xp - a.xp || b.matchesWon - a.matchesWon);
  }, [allUsers]);

  const userTransactions = useMemo(
    () => store.transactions.filter((tx) => tx.userId === user?.id),
    [store.transactions, user?.id]
  );

  const userMatches = useMemo(
    () => store.matches.filter((m) => m.userId === user?.id),
    [store.matches, user?.id]
  );

  const equippedCardBackObj = useMemo(
    () =>
      COSMETICS_CATALOG.find((c) => c.id === (user?.equippedCardBack || 'royal_obsidian_gold')) ||
      COSMETICS_CATALOG[0],
    [user?.equippedCardBack]
  );

  const equippedTableObj = useMemo(
    () =>
      COSMETICS_CATALOG.find((c) => c.id === (user?.equippedTable || 'emerald_maharaja')) ||
      COSMETICS_CATALOG.find((c) => c.category === 'table_background'),
    [user?.equippedTable]
  );

  return (
    <StoreContext.Provider
      value={{
        store,
        toasts,
        soundEnabled,
        errorLogs,
        toggleSound,
        pushToast,
        dismissToast,
        userNotifications,
        unreadCount,
        addNotification,
        markAllNotificationsRead,
        canClaimDaily,
        claimDailyReward,
        redeemPromoCode,
        unlockCosmetic,
        equipCosmetic,
        recordMatchResult,
        recordJetpackResult,
        recordArcadeReward,
        claimAchievement,
        claimedAchievementsForUser: store.claimedAchievements[user?.id] || [],
        createRoom,
        joinRoomByCode,
        submitSupportTicket,
        adminToggleSuspension,
        adminCreatePromo,
        adminTogglePromo,
        adminResolveTicket,
        refreshErrorLogs,
        clearAllErrorLogs,
        recordAdImpression,
        rewardedAdsWatchedToday,
        claimRewardedAdBonus,
        simulateDiamondPackCheckout,
        activateRoyalPassWithDiamonds,
        adminToggleMonetization,
        leaderboard,
        userTransactions,
        userMatches,
        equippedCardBackObj,
        equippedTableObj,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
