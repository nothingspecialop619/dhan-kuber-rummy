import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  Coins,
  Globe,
  Menu,
  X,
  LogOut,
  User,
  ShieldCheck,
  Sparkles,
  CheckCheck,
} from 'lucide-react';
import { KuberEmblem } from './KuberEmblem';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { AVATAR_STYLES } from '../lib/mockData';

export function Navbar() {
  const { lang, toggleLang, t } = useLanguage();
  const { user, isAdmin, logout } = useAuth();
  const { userNotifications, unreadCount, markAllNotificationsRead } = useStore();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const navLinks = user
    ? [
        { to: '/dashboard', label: t.nav.dashboard },
        { to: '/lobby', label: t.nav.lobby },
        { to: '/jetpack', label: t.nav.jetpack },
        { to: '/wallet', label: t.nav.wallet },
        { to: '/shop', label: t.nav.shop },
        { to: '/leaderboard', label: t.nav.leaderboard },
        { to: '/achievements', label: t.nav.achievements },
      ]
    : [
        { to: '/', label: t.nav.home },
        { to: '/lobby', label: t.nav.lobby },
        { to: '/jetpack', label: t.nav.jetpack },
        { to: '/shop', label: t.nav.shop },
        { to: '/leaderboard', label: t.nav.leaderboard },
      ];

  if (isAdmin) {
    navLinks.push({ to: '/admin', label: t.nav.admin });
  }

  const avatar = AVATAR_STYLES[user?.avatarId] || AVATAR_STYLES.royal_king;

  const handleLogout = async () => {
    setMenuOpen(false);
    setMobileOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-gold/20 bg-royal-black/90 backdrop-blur-xl">
      {/* Subtle free-to-play compliance ribbon */}
      <div className="border-b border-gold/10 bg-gradient-to-r from-imperial-purple/50 via-royal-obsidian to-emerald-deep/40 px-4 py-1 text-center text-[11px] font-medium text-gold-light/90">
        {t.complianceBanner}
      </div>

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
          <KuberEmblem size={40} className="transition-transform group-hover:scale-105" />
          <div className="leading-tight">
            <div className="font-display text-sm sm:text-base font-bold tracking-wider gold-text">
              DHAN KUBER RUMMY
            </div>
            <div className="font-hindi text-[11px] text-gold-light/75 flex items-center gap-1.5">
              <span>धन कुबेर रम्मी</span>
              <span className="hidden md:inline text-gold/40">•</span>
              <span className="hidden md:inline text-emerald-glow/90">शाही अंदाज़</span>
            </div>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1">
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-gold/15 text-gold-light border border-gold/30'
                    : 'text-[#CFC6DA] hover:text-gold-light hover:bg-white/5'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {/* Language Switcher */}
          <button
            type="button"
            onClick={toggleLang}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gold/30 bg-royal-surface px-2.5 py-1.5 text-xs font-semibold text-gold-light hover:border-gold transition"
            aria-label="Switch language between English and Hindi"
          >
            <Globe className="w-3.5 h-3.5 text-gold" />
            <span>{lang === 'en' ? 'हिं' : 'EN'}</span>
          </button>

          {user && (
            <>
              {/* Live Virtual Balance Pill */}
              <Link
                to="/wallet"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-gold/35 bg-gradient-to-r from-gold/15 to-emerald-deep/30 px-3 py-1.5 text-xs font-bold text-gold-light hover:border-gold transition"
                title="Free Virtual Entertainment Points"
              >
                <Coins className="w-3.5 h-3.5 text-gold" />
                <span>{(user.virtualChips || 0).toLocaleString()}</span>
              </Link>

              {/* Notifications Bell */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((v) => !v);
                    setMenuOpen(false);
                  }}
                  className="relative rounded-lg border border-royal-border bg-royal-surface p-2 text-gold-light hover:border-gold/50 transition"
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-emerald-glow px-1 text-[10px] font-bold text-royal-black">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-2xl border border-gold/30 bg-royal-obsidian/98 p-3 shadow-2xl backdrop-blur-xl z-50">
                    <div className="flex items-center justify-between border-b border-royal-border pb-2 mb-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-gold-light">
                        Notifications
                      </span>
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="inline-flex items-center gap-1 text-[11px] text-emerald-glow hover:underline"
                      >
                        <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                      </button>
                    </div>
                    <div className="max-h-72 overflow-y-auto space-y-2">
                      {userNotifications.slice(0, 8).map((n) => (
                        <div
                          key={n.id}
                          className={`rounded-xl border p-2.5 text-xs ${
                            n.isRead
                              ? 'border-royal-border bg-royal-surface/50 text-[#B8AFC4]'
                              : 'border-gold/30 bg-gold/5 text-[#F5EFE0]'
                          }`}
                        >
                          <div className="font-semibold text-gold-light">
                            {lang === 'hi' ? n.titleHi : n.titleEn}
                          </div>
                          <div className="mt-0.5 text-[11px] leading-relaxed">
                            {lang === 'hi' ? n.bodyHi : n.bodyEn}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* User Menu */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen((v) => !v);
                    setNotifOpen(false);
                  }}
                  className="flex items-center gap-2 rounded-xl border border-gold/30 bg-royal-surface p-1 pr-2.5 hover:border-gold transition"
                >
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br ${avatar.bg} text-sm`}
                  >
                    {avatar.emoji}
                  </span>
                  <span className="hidden sm:inline text-xs font-semibold text-[#F5EFE0] max-w-[90px] truncate">
                    {user.displayName}
                  </span>
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-gold/30 bg-royal-obsidian/98 p-2 shadow-2xl z-50">
                    <div className="px-3 py-2 border-b border-royal-border mb-1">
                      <div className="text-sm font-bold text-gold-light truncate">
                        {user.displayName}
                      </div>
                      <div className="text-[11px] text-[#A298B0]">@{user.username} • Lv.{user.level}</div>
                    </div>
                    <Link
                      to="/profile"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-[#F5EFE0] hover:bg-gold/10"
                    >
                      <User className="w-4 h-4 text-gold" /> {t.nav.profile}
                    </Link>
                    <Link
                      to="/shop"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-[#F5EFE0] hover:bg-gold/10"
                    >
                      <Sparkles className="w-4 h-4 text-gold" /> {t.nav.shop}
                    </Link>
                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-emerald-glow hover:bg-emerald-deep/40"
                      >
                        <ShieldCheck className="w-4 h-4" /> {t.nav.admin}
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-red-300 hover:bg-red-500/10 mt-1"
                    >
                      <LogOut className="w-4 h-4" /> {t.nav.logout}
                    </button>
                  </div>
                )}
              </div>
            </>
          )}

          {!user && (
            <div className="hidden sm:flex items-center gap-2">
              <Link to="/auth" className="btn-ghost-gold text-xs py-1.5 px-3">
                {t.nav.login}
              </Link>
              <Link to="/auth?mode=register" className="btn-gold text-xs py-1.5 px-3.5">
                {t.nav.register}
              </Link>
            </div>
          )}

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden rounded-lg border border-royal-border bg-royal-surface p-2 text-gold-light"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-gold/20 bg-royal-obsidian px-4 pb-5 pt-3 space-y-2">
          {user && (
            <div className="flex items-center justify-between rounded-xl border border-gold/25 bg-royal-surface px-3.5 py-2.5 mb-2">
              <span className="text-xs text-[#CFC6DA]">{t.common.virtualPoints}</span>
              <span className="flex items-center gap-1.5 text-sm font-bold text-gold-light">
                <Coins className="w-4 h-4 text-gold" />
                {(user.virtualChips || 0).toLocaleString()}
              </span>
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-xl px-3.5 py-2.5 text-sm font-medium border ${
                    isActive
                      ? 'border-gold/50 bg-gold/15 text-gold-light'
                      : 'border-royal-border bg-royal-surface/60 text-[#CFC6DA]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>
          {!user && (
            <div className="flex gap-2 pt-2">
              <Link to="/auth" onClick={() => setMobileOpen(false)} className="btn-ghost-gold flex-1 text-sm">
                {t.nav.login}
              </Link>
              <Link
                to="/auth?mode=register"
                onClick={() => setMobileOpen(false)}
                className="btn-gold flex-1 text-sm"
              >
                {t.nav.register}
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
