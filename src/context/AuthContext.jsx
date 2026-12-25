import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { sanitizeText, validateEmail, validateUsername, logClientError } from '../lib/security';

const AuthContext = createContext(null);
const USERS_KEY = 'dkr_users_db_v1';
const SESSION_KEY = 'dkr_session_v1';

// Simple non-cryptographic local-demo password obfuscation (Supabase Auth handles real bcrypt/scrypt in production)
function demoHash(pwd) {
  let h = 2166136261;
  const s = `dkr_salt_${pwd}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `dkr_${(h >>> 0).toString(16)}`;
}

function createInitialUsers() {
  return [
    {
      id: 'usr_demo_admin',
      email: 'admin@dhankuberrummy.in',
      passwordHash: demoHash('Admin@1234'),
      username: 'kuber_admin',
      displayName: 'Royal Custodian',
      avatarId: 'kuber_sage',
      bio: 'Platform guardian & fair-play administrator.',
      role: 'admin',
      language: 'en',
      virtualChips: 12500,
      shahiDiamonds: 500,
      royalPassActive: true,
      xp: 4200,
      level: 10,
      matchesPlayed: 22,
      matchesWon: 14,
      currentStreak: 2,
      bestStreak: 5,
      loginStreak: 3,
      lastDailyClaimAt: null,
      equippedCardBack: 'maharaja_crimson',
      equippedTable: 'imperial_amethyst_felt',
      equippedBadge: 'badge_kuber_crown',
      equippedTheme: 'kuber_classic',
      ownedCosmetics: ['royal_obsidian_gold', 'emerald_maharaja', 'kuber_classic', 'maharaja_crimson', 'imperial_amethyst_felt', 'badge_kuber_crown'],
      isSuspended: false,
      suspendedReason: null,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30).toISOString(),
      lastSeenAt: new Date().toISOString(),
    },
    {
      id: 'usr_demo_player',
      email: 'player@dhankuberrummy.in',
      passwordHash: demoHash('Player@1234'),
      username: 'royal_guest',
      displayName: 'Aarav Verma',
      avatarId: 'royal_king',
      bio: 'Pure sequence enthusiast playing free practice Rummy!',
      role: 'user',
      language: 'en',
      virtualChips: 6450,
      shahiDiamonds: 120,
      royalPassActive: false,
      xp: 1280,
      level: 4,
      matchesPlayed: 9,
      matchesWon: 5,
      currentStreak: 1,
      bestStreak: 3,
      loginStreak: 2,
      lastDailyClaimAt: null,
      equippedCardBack: 'emerald_peacock',
      equippedTable: 'emerald_maharaja',
      equippedBadge: null,
      equippedTheme: 'kuber_classic',
      ownedCosmetics: ['royal_obsidian_gold', 'emerald_maharaja', 'kuber_classic', 'emerald_peacock'],
      isSuspended: false,
      suspendedReason: null,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString(),
      lastSeenAt: new Date().toISOString(),
    },
    {
      id: 'usr_sample_1',
      email: 'priya@example.in',
      passwordHash: demoHash('Priya@1234'),
      username: 'priya_royale',
      displayName: 'Priya Nair',
      avatarId: 'royal_queen',
      bio: 'Evening Rummy strategist.',
      role: 'user',
      language: 'hi',
      virtualChips: 8200,
      xp: 2100,
      level: 6,
      matchesPlayed: 16,
      matchesWon: 10,
      currentStreak: 3,
      bestStreak: 4,
      loginStreak: 4,
      lastDailyClaimAt: new Date().toISOString(),
      equippedCardBack: 'purple_lotus',
      equippedTable: 'emerald_maharaja',
      equippedBadge: 'badge_shahi_lotus',
      equippedTheme: 'rajwada_purple',
      ownedCosmetics: ['royal_obsidian_gold', 'emerald_maharaja', 'kuber_classic', 'purple_lotus', 'badge_shahi_lotus'],
      isSuspended: false,
      suspendedReason: null,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 14).toISOString(),
      lastSeenAt: new Date(Date.now() - 1000 * 60 * 28).toISOString(),
    },
  ];
}

function loadUsersDb() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) {
      const seeded = createInitialUsers();
      localStorage.setItem(USERS_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : createInitialUsers();
  } catch {
    return createInitialUsers();
  }
}

function saveUsersDb(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function stripSensitive(u) {
  if (!u) return null;
  const { passwordHash, ...safe } = u;
  return safe;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [allUsers, setAllUsers] = useState(() => loadUsersDb().map(stripSensitive));
  const [loading, setLoading] = useState(true);

  const syncUsersList = useCallback((db) => {
    setAllUsers(db.map(stripSensitive));
  }, []);

  const mapSupabaseProfile = useCallback((profile, email) => ({
    id: profile.id,
    email,
    username: profile.username,
    displayName: profile.display_name,
    avatarId: profile.avatar_id,
    bio: profile.bio || '',
    role: profile.role,
    language: profile.language,
    virtualChips: Number(profile.virtual_chips),
    shahiDiamonds: Number(profile.shahi_diamonds || 0),
    royalPassActive: Boolean(profile.royal_pass_active),
    jetpackBestDistance: Number(profile.jetpack_best_distance || 0),
    xp: profile.xp,
    level: profile.level,
    matchesPlayed: profile.matches_played,
    matchesWon: profile.matches_won,
    currentStreak: profile.current_streak,
    bestStreak: profile.best_streak,
    loginStreak: profile.login_streak,
    lastDailyClaimAt: profile.last_daily_claim_at,
    equippedCardBack: profile.equipped_card_back,
    equippedTable: profile.equipped_table,
    equippedBadge: profile.equipped_badge,
    equippedTheme: profile.equipped_theme,
    ownedCosmetics: ['royal_obsidian_gold', 'emerald_maharaja', 'kuber_classic'],
    isSuspended: profile.is_suspended,
    suspendedReason: profile.suspended_reason,
    createdAt: profile.created_at,
  }), []);

  // Load initial session & listen for Google OAuth redirects
  useEffect(() => {
    let active = true;
    let subscription = null;

    async function loadProfileForSession(session) {
      const sUser = session?.user;
      if (!sUser?.id) {
        if (active) setUser(null);
        return;
      }

      // Immediately hydrate a safe fallback from the verified Supabase session so
      // Google OAuth users never get bounced back to /auth while the profile loads.
      const meta = sUser.user_metadata || {};
      const emailPrefix = String(sUser.email || 'player').split('@')[0].replace(/[^a-zA-Z0-9_]/g, '').slice(0, 20) || 'royal_player';
      const fallbackUser = {
        id: sUser.id,
        email: sUser.email,
        username: meta.username || emailPrefix,
        displayName: meta.full_name || meta.name || meta.display_name || emailPrefix,
        avatarId: meta.avatar_id || 'royal_king',
        avatarUrl: meta.avatar_url || meta.picture || null,
        bio: '',
        role: 'user',
        language: meta.language || 'en',
        virtualChips: 5000,
        shahiDiamonds: 0,
        royalPassActive: false,
        jetpackBestDistance: 0,
        xp: 0,
        level: 1,
        matchesPlayed: 0,
        matchesWon: 0,
        currentStreak: 0,
        bestStreak: 0,
        loginStreak: 0,
        lastDailyClaimAt: null,
        equippedCardBack: 'royal_obsidian_gold',
        equippedTable: 'emerald_maharaja',
        equippedBadge: null,
        equippedTheme: 'kuber_classic',
        ownedCosmetics: ['royal_obsidian_gold', 'emerald_maharaja', 'kuber_classic'],
        isSuspended: false,
        suspendedReason: null,
        createdAt: sUser.created_at || new Date().toISOString(),
      };

      try {
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', sUser.id)
          .maybeSingle();
        if (profile && !error && active) {
          setUser({
            ...mapSupabaseProfile(profile, sUser.email),
            avatarUrl: meta.avatar_url || meta.picture || null,
          });
        } else if (active) {
          setUser(fallbackUser);
        }
      } catch (err) {
        logClientError({ source: 'load_profile', message: err.message });
        if (active) setUser(fallbackUser);
      }
    }

    async function bootstrap() {
      try {
        if (isSupabaseConfigured && supabase) {
          // Listen first so PKCE / hash OAuth events are never missed
          const sub = supabase.auth.onAuthStateChange(async (_event, session) => {
            if (!active) return;
            await loadProfileForSession(session);
            if (active) setLoading(false);
          });
          subscription = sub?.data?.subscription || null;

          const { data } = await supabase.auth.getSession();
          if (data?.session && active) {
            await loadProfileForSession(data.session);
          }
        } else {
          const sessionId = localStorage.getItem(SESSION_KEY);
          if (sessionId) {
            const db = loadUsersDb();
            const found = db.find((u) => u.id === sessionId);
            if (found && active) setUser(stripSensitive(found));
          }
        }
      } catch (err) {
        logClientError({ source: 'auth_bootstrap', message: err.message, stack: err.stack });
      } finally {
        if (active) setLoading(false);
      }
    }
    bootstrap();
    return () => {
      active = false;
      subscription?.unsubscribe?.();
    };
  }, [mapSupabaseProfile]);

  const updateUserRecord = useCallback(
    (userId, updater) => {
      const db = loadUsersDb();
      const idx = db.findIndex((u) => u.id === userId);
      if (idx === -1) return null;
      const updated = typeof updater === 'function' ? updater(db[idx]) : { ...db[idx], ...updater };
      updated.level = Math.max(1, Math.floor((updated.xp || 0) / 400) + 1);
      updated.lastSeenAt = new Date().toISOString();
      db[idx] = updated;
      saveUsersDb(db);
      syncUsersList(db);
      if (user?.id === userId) {
        setUser(stripSensitive(updated));
      }
      return stripSensitive(updated);
    },
    [user?.id, syncUsersList]
  );

  const register = useCallback(
    async ({ email, password, username, displayName, avatarId = 'royal_king', language = 'en' }) => {
      const emailCheck = validateEmail(email);
      if (!emailCheck.valid) return { error: emailCheck.error };
      const userCheck = validateUsername(username);
      if (!userCheck.valid) return { error: userCheck.error };
      if (!password || password.length < 6) {
        return { error: 'Password must be at least 6 characters.' };
      }
      const cleanDisplay = sanitizeText(displayName || userCheck.value, 40);

      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signUp({
          email: emailCheck.value,
          password,
          options: {
            data: { username: userCheck.value, display_name: cleanDisplay, avatar_id: avatarId, language },
          },
        });
        if (error) return { error: error.message };
        return { user: data.user, requiresEmailConfirm: !data.session };
      }

      const db = loadUsersDb();
      if (db.some((u) => u.email.toLowerCase() === emailCheck.value)) {
        return { error: 'An account with this email already exists.' };
      }
      if (db.some((u) => u.username.toLowerCase() === userCheck.value.toLowerCase())) {
        return { error: 'This username is already taken.' };
      }

      const newUser = {
        id: `usr_${Date.now()}`,
        email: emailCheck.value,
        passwordHash: demoHash(password),
        username: userCheck.value,
        displayName: cleanDisplay,
        avatarId,
        bio: '',
        role: 'user',
        language,
        virtualChips: 5000,
        shahiDiamonds: 0,
        royalPassActive: false,
        xp: 0,
        level: 1,
        matchesPlayed: 0,
        matchesWon: 0,
        currentStreak: 0,
        bestStreak: 0,
        loginStreak: 0,
        lastDailyClaimAt: null,
        equippedCardBack: 'royal_obsidian_gold',
        equippedTable: 'emerald_maharaja',
        equippedBadge: null,
        equippedTheme: 'kuber_classic',
        ownedCosmetics: ['royal_obsidian_gold', 'emerald_maharaja', 'kuber_classic'],
        isSuspended: false,
        suspendedReason: null,
        createdAt: new Date().toISOString(),
        lastSeenAt: new Date().toISOString(),
      };
      db.push(newUser);
      saveUsersDb(db);
      syncUsersList(db);
      localStorage.setItem(SESSION_KEY, newUser.id);
      const safe = stripSensitive(newUser);
      setUser(safe);
      return { user: safe, isNew: true };
    },
    [syncUsersList]
  );

  const login = useCallback(async ({ email, password }) => {
    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) return { error: emailCheck.error };

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: emailCheck.value,
        password,
      });
      if (error) return { error: error.message };
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single();
      if (profile) {
        const mapped = {
          id: profile.id,
          email: data.user.email,
          username: profile.username,
          displayName: profile.display_name,
          avatarId: profile.avatar_id,
          bio: profile.bio || '',
          role: profile.role,
          language: profile.language,
          virtualChips: Number(profile.virtual_chips),
          xp: profile.xp,
          level: profile.level,
          matchesPlayed: profile.matches_played,
          matchesWon: profile.matches_won,
          currentStreak: profile.current_streak,
          bestStreak: profile.best_streak,
          loginStreak: profile.login_streak,
          lastDailyClaimAt: profile.last_daily_claim_at,
          equippedCardBack: profile.equipped_card_back,
          equippedTable: profile.equipped_table,
          equippedBadge: profile.equipped_badge,
          equippedTheme: profile.equipped_theme,
          ownedCosmetics: ['royal_obsidian_gold', 'emerald_maharaja', 'kuber_classic'],
          isSuspended: profile.is_suspended,
          suspendedReason: profile.suspended_reason,
        };
        setUser(mapped);
        return { user: mapped };
      }
      return { user: data.user };
    }

    const db = loadUsersDb();
    const found = db.find((u) => u.email.toLowerCase() === emailCheck.value);
    if (!found || found.passwordHash !== demoHash(password)) {
      return { error: 'Invalid email or password.' };
    }
    localStorage.setItem(SESSION_KEY, found.id);
    found.lastSeenAt = new Date().toISOString();
    saveUsersDb(db);
    const safe = stripSensitive(found);
    setUser(safe);
    return { user: safe };
  }, []);

  const loginWithGoogle = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      return { error: 'Google Sign-In requires Supabase live backend.' };
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth`,
      },
    });
    if (error) return { error: error.message };
    return { ok: true };
  }, []);

  const logout = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    localStorage.removeItem(SESSION_KEY);
    setUser(null);
  }, []);

  const updateProfile = useCallback(
    async (patch) => {
      if (!user) return { error: 'Not logged in' };
      const safePatch = {};
      if (patch.displayName !== undefined) safePatch.displayName = sanitizeText(patch.displayName, 40);
      if (patch.username !== undefined) {
        const chk = validateUsername(patch.username);
        if (!chk.valid) return { error: chk.error };
        safePatch.username = chk.value;
      }
      if (patch.avatarId !== undefined) safePatch.avatarId = patch.avatarId;
      if (patch.bio !== undefined) safePatch.bio = sanitizeText(patch.bio, 200);
      if (patch.language !== undefined) safePatch.language = patch.language === 'hi' ? 'hi' : 'en';
      if (patch.equippedCardBack !== undefined) safePatch.equippedCardBack = patch.equippedCardBack;
      if (patch.equippedTable !== undefined) safePatch.equippedTable = patch.equippedTable;
      if (patch.equippedBadge !== undefined) safePatch.equippedBadge = patch.equippedBadge;
      if (patch.equippedTheme !== undefined) safePatch.equippedTheme = patch.equippedTheme;

      if (isSupabaseConfigured && supabase) {
        await supabase
          .from('profiles')
          .update({
            display_name: safePatch.displayName,
            avatar_id: safePatch.avatarId,
            bio: safePatch.bio,
            language: safePatch.language,
            equipped_card_back: safePatch.equippedCardBack,
            equipped_table: safePatch.equippedTable,
            equipped_badge: safePatch.equippedBadge,
            equipped_theme: safePatch.equippedTheme,
          })
          .eq('id', user.id);
        setUser((prev) => ({ ...prev, ...safePatch }));
        return { success: true };
      }

      const updated = updateUserRecord(user.id, safePatch);
      return { success: true, user: updated };
    },
    [user, updateUserRecord]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        allUsers,
        loading,
        isAdmin: user?.role === 'admin' && !user?.isSuspended,
        isSupabaseConfigured,
        register,
        login,
        loginWithGoogle,
        logout,
        updateProfile,
        updateUserRecord,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
