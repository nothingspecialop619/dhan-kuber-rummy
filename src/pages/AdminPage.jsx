import React, { useState } from 'react';
import {
  ShieldCheck,
  Users,
  Activity,
  Gift,
  AlertTriangle,
  BarChart3,
  MessageSquare,
  Ban,
  CheckCircle2,
  Plus,
  Trash2,
  Megaphone,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { ADSENSE_CLIENT_ID, isAdSenseConfigured, SUPPORT_LINK_URL } from '../lib/monetization';

const TABS = [
  { id: 'overview', label: 'Analytics', icon: BarChart3 },
  { id: 'monetization', label: 'Monetization', icon: Megaphone },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'games', label: 'Game Activity', icon: Activity },
  { id: 'promos', label: 'Promo Rewards', icon: Gift },
  { id: 'errors', label: 'Security & Errors', icon: AlertTriangle },
  { id: 'tickets', label: 'Support', icon: MessageSquare },
];

export function AdminPage() {
  const { allUsers, user } = useAuth();
  const {
    store,
    errorLogs,
    adminToggleSuspension,
    adminCreatePromo,
    adminTogglePromo,
    adminResolveTicket,
    clearAllErrorLogs,
    adminToggleMonetization,
  } = useStore();

  const [tab, setTab] = useState('overview');
  const [userSearch, setUserSearch] = useState('');
  const [promoForm, setPromoForm] = useState({ code: '', title: '', rewardChips: 500, maxRedemptions: 1000 });

  const totalMatches = store.matches.length;
  const activeUsers = allUsers.filter((u) => !u.isSuspended).length;
  const suspendedUsers = allUsers.filter((u) => u.isSuspended).length;
  const totalPromosRedeemed = store.promos.reduce((s, p) => s + p.redemptionCount, 0);

  const filteredUsers = allUsers.filter(
    (u) =>
      u.displayName.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.username.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase())
  );

  const handleCreatePromo = (e) => {
    e.preventDefault();
    const res = adminCreatePromo(promoForm);
    if (res?.promo) setPromoForm({ code: '', title: '', rewardChips: 500, maxRedemptions: 1000 });
  };

  // Sample analytics sparkline data
  const weeklyActivity = [
    { day: 'Mon', games: 18 },
    { day: 'Tue', games: 26 },
    { day: 'Wed', games: 22 },
    { day: 'Thu', games: 34 },
    { day: 'Fri', games: 41 },
    { day: 'Sat', games: 55 },
    { day: 'Sun', games: 48 },
  ];
  const maxGames = Math.max(...weeklyActivity.map((d) => d.games));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 royal-card p-6 border-emerald-glow/30 bg-gradient-to-r from-emerald-deep/35 via-royal-surface to-imperial-purple/25">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-emerald-glow">
            <ShieldCheck className="w-4 h-4" /> Role-Protected Administrator Console
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold gold-text mt-1">
            Platform Governance & Analytics
          </h1>
          <p className="text-xs text-[#BEB5CA] mt-1">
            Signed in as <strong>{user?.displayName}</strong> (@{user?.username}) • Server-side RBAC enforced in Supabase RLS.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                tab === t.id
                  ? 'border-gold bg-gold/20 text-gold-light'
                  : 'border-royal-border bg-royal-surface text-[#B8AFC4] hover:border-gold/40'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Registered Users', val: allUsers.length, sub: `${suspendedUsers} suspended` },
              { label: 'Active Users', val: activeUsers, sub: 'Healthy status' },
              { label: 'Games Played (Log)', val: totalMatches, sub: `${store.rooms.length} open rooms` },
              { label: 'Promo Redemptions', val: totalPromosRedeemed, sub: `${store.promos.filter((p) => p.isActive).length} active codes` },
            ].map((k) => (
              <div key={k.label} className="royal-card p-5">
                <div className="text-xs text-[#A89EB5]">{k.label}</div>
                <div className="font-display text-3xl font-bold gold-text mt-2">{k.val}</div>
                <div className="text-[11px] text-emerald-glow mt-1">{k.sub}</div>
              </div>
            ))}
          </div>

          <div className="royal-card p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#F5EFE0]">Weekly Match Activity</h2>
            <div className="flex items-end justify-between gap-3 h-44 pt-4">
              {weeklyActivity.map((d) => (
                <div key={d.day} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[10px] font-bold text-gold-light">{d.games}</span>
                  <div
                    className="w-full max-w-[48px] rounded-t-lg bg-gradient-to-t from-emerald-deep via-emerald-bright to-gold transition-all"
                    style={{ height: `${Math.round((d.games / maxGames) * 100)}%` }}
                  />
                  <span className="text-[11px] text-[#A89EB5]">{d.day}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MONETIZATION */}
      {tab === 'monetization' && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="royal-card p-5">
              <div className="text-xs text-[#A89EB5]">Google AdSense Status</div>
              <div className={`font-display text-xl font-bold mt-2 ${isAdSenseConfigured ? 'text-emerald-glow' : 'text-gold-light'}`}>
                {isAdSenseConfigured ? 'Connected' : 'Preview Mode'}
              </div>
              <div className="text-[11px] text-[#A89EB5] mt-1">
                {isAdSenseConfigured ? ADSENSE_CLIENT_ID : 'Set VITE_ADSENSE_CLIENT_ID in .env.local'}
              </div>
            </div>

            <div className="royal-card p-5">
              <div className="text-xs text-[#A89EB5]">Total Slot Impressions</div>
              <div className="font-display text-2xl font-bold gold-text mt-2">
                {Object.values(store.monetization?.impressions || {}).reduce((a, b) => a + b, 0)}
              </div>
              <div className="text-[11px] text-emerald-glow mt-1">Non-intrusive display units</div>
            </div>

            <div className="royal-card p-5">
              <div className="text-xs text-[#A89EB5]">Hosted Support Link</div>
              <div className={`font-display text-xl font-bold mt-2 ${SUPPORT_LINK_URL ? 'text-emerald-glow' : 'text-gold-light'}`}>
                {SUPPORT_LINK_URL ? 'Configured' : 'Not Set'}
              </div>
              <div className="text-[11px] text-[#A89EB5] mt-1">
                Zero personal QR exposed publicly
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="royal-card p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#F5EFE0]">Ad Controls</h2>
              <div className="flex items-center justify-between rounded-xl border border-royal-border bg-royal-obsidian/70 p-4 text-xs">
                <div>
                  <div className="font-bold text-[#F5EFE0]">Display Ad Banners</div>
                  <div className="text-[#A89EB5]">Landing, lobby, dashboard, shop & post-match</div>
                </div>
                <button
                  type="button"
                  onClick={() => adminToggleMonetization('adsEnabled')}
                  className={store.monetization?.adsEnabled !== false ? 'btn-emerald px-3.5 py-1.5 text-xs' : 'btn-ghost-gold px-3.5 py-1.5 text-xs'}
                >
                  {store.monetization?.adsEnabled !== false ? 'Enabled' : 'Paused'}
                </button>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-royal-border bg-royal-obsidian/70 p-4 text-xs">
                <div>
                  <div className="font-bold text-[#F5EFE0]">Optional Rewarded Bonus Ads</div>
                  <div className="text-[#A89EB5]">Wallet free-point bonus (+250 pts, max 5/day)</div>
                </div>
                <button
                  type="button"
                  onClick={() => adminToggleMonetization('rewardedAdsEnabled')}
                  className={store.monetization?.rewardedAdsEnabled !== false ? 'btn-emerald px-3.5 py-1.5 text-xs' : 'btn-ghost-gold px-3.5 py-1.5 text-xs'}
                >
                  {store.monetization?.rewardedAdsEnabled !== false ? 'Enabled' : 'Paused'}
                </button>
              </div>
            </div>

            <div className="royal-card p-6 space-y-3">
              <h2 className="font-display text-lg font-bold text-[#F5EFE0]">Impressions by Slot</h2>
              {Object.keys(store.monetization?.impressions || {}).length === 0 ? (
                <div className="py-6 text-center text-xs text-[#A89EB5]">
                  Visit the landing page, lobby, or shop to record slot preview impressions.
                </div>
              ) : (
                Object.entries(store.monetization.impressions).map(([slotId, count]) => (
                  <div key={slotId} className="flex items-center justify-between rounded-lg border border-royal-border bg-royal-obsidian/70 px-3.5 py-2 text-xs">
                    <span className="font-mono text-[#CFC6DA]">{slotId}</span>
                    <span className="font-bold text-gold-light">{count}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* USERS */}
      {tab === 'users' && (
        <div className="royal-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-[#F5EFE0]">User Management</h2>
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search username or email..."
              className="royal-input w-full sm:w-64 text-xs"
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-royal-border text-[10px] uppercase text-[#A89EB5]">
                <tr>
                  <th className="py-2.5 pr-3">User</th>
                  <th className="py-2.5 pr-3">Role</th>
                  <th className="py-2.5 pr-3">Balance</th>
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-royal-border/50">
                {filteredUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-[#F5EFE0]">{u.displayName}</div>
                      <div className="text-[10px] text-[#A89EB5]">@{u.username} • {u.email}</div>
                    </td>
                    <td className="py-3 pr-3">
                      <span className="rounded border border-gold/30 bg-gold/10 px-2 py-0.5 text-[10px] uppercase text-gold-light">
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 pr-3 font-semibold text-gold-light">
                      {(u.virtualChips || 0).toLocaleString()} pts
                    </td>
                    <td className="py-3 pr-3">
                      {u.isSuspended ? (
                        <span className="inline-flex items-center gap-1 text-red-300 font-semibold">
                          <Ban className="w-3.5 h-3.5" /> Suspended
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-emerald-glow font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Active
                        </span>
                      )}
                    </td>
                    <td className="py-3 text-right">
                      {u.id === user?.id ? (
                        <span className="text-[11px] text-[#8E849C]">Current Admin</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => adminToggleSuspension(u.id, !u.isSuspended)}
                          className={
                            u.isSuspended
                              ? 'btn-emerald px-3 py-1.5 text-[11px]'
                              : 'rounded-lg border border-red-400/40 bg-red-950/60 px-3 py-1.5 text-[11px] font-semibold text-red-200 hover:bg-red-900/60'
                          }
                        >
                          {u.isSuspended ? 'Restore' : 'Suspend'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* GAME ACTIVITY */}
      {tab === 'games' && (
        <div className="royal-card p-5 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#F5EFE0]">Recent Game Activity</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-royal-border text-[10px] uppercase text-[#A89EB5]">
                <tr>
                  <th className="py-2.5 pr-3">Table</th>
                  <th className="py-2.5 pr-3">Winner</th>
                  <th className="py-2.5 pr-3">Wild Joker</th>
                  <th className="py-2.5 pr-3">Turns</th>
                  <th className="py-2.5 text-right">Completed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-royal-border/50">
                {store.matches.map((m) => (
                  <tr key={m.id}>
                    <td className="py-3 pr-3 font-medium text-[#F5EFE0]">{m.roomName}</td>
                    <td className="py-3 pr-3 text-emerald-glow">{m.winnerName}</td>
                    <td className="py-3 pr-3 text-gold-light">{m.wildJokerRank}</td>
                    <td className="py-3 pr-3">{m.turnsCount}</td>
                    <td className="py-3 text-right text-[#A89EB5]">
                      {new Date(m.completedAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PROMOS */}
      {tab === 'promos' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form onSubmit={handleCreatePromo} className="lg:col-span-5 royal-card p-5 space-y-4">
            <h2 className="font-display text-lg font-bold gold-text flex items-center gap-2">
              <Plus className="w-4 h-4" /> Create Promo Reward
            </h2>
            <input
              required
              value={promoForm.code}
              onChange={(e) => setPromoForm({ ...promoForm, code: e.target.value.toUpperCase() })}
              placeholder="Code (e.g. DIWALI2026)"
              className="royal-input uppercase tracking-widest"
            />
            <input
              required
              value={promoForm.title}
              onChange={(e) => setPromoForm({ ...promoForm, title: e.target.value })}
              placeholder="Campaign Title"
              className="royal-input"
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-[#A89EB5] mb-1">Virtual Points</label>
                <input
                  type="number"
                  min={50}
                  max={10000}
                  value={promoForm.rewardChips}
                  onChange={(e) => setPromoForm({ ...promoForm, rewardChips: Number(e.target.value) })}
                  className="royal-input"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#A89EB5] mb-1">Max Uses</label>
                <input
                  type="number"
                  min={1}
                  value={promoForm.maxRedemptions}
                  onChange={(e) => setPromoForm({ ...promoForm, maxRedemptions: Number(e.target.value) })}
                  className="royal-input"
                />
              </div>
            </div>
            <button type="submit" className="btn-gold w-full text-xs">
              Publish Free Reward Code
            </button>
          </form>

          <div className="lg:col-span-7 royal-card p-5 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#F5EFE0]">Active & Past Campaigns</h2>
            {store.promos.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-royal-border bg-royal-obsidian/80 p-3.5 text-xs">
                <div>
                  <div className="font-bold text-gold-light tracking-wider">{p.code}</div>
                  <div className="text-[11px] text-[#B8AFC4]">
                    {p.title} • +{p.rewardChips} pts • {p.redemptionCount}/{p.maxRedemptions} used
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => adminTogglePromo(p.id)}
                  className={p.isActive ? 'btn-emerald px-3 py-1 text-[11px]' : 'btn-ghost-gold px-3 py-1 text-[11px]'}
                >
                  {p.isActive ? 'Active' : 'Paused'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ERRORS & AUDIT LOGS */}
      {tab === 'errors' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="royal-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#F5EFE0]">Error Monitoring</h2>
              {errorLogs.length > 0 && (
                <button type="button" onClick={clearAllErrorLogs} className="inline-flex items-center gap-1 text-xs text-red-300 hover:underline">
                  <Trash2 className="w-3.5 h-3.5" /> Clear
                </button>
              )}
            </div>
            {errorLogs.length === 0 ? (
              <div className="py-8 text-center text-xs text-emerald-glow">
                No runtime errors captured — system operating cleanly.
              </div>
            ) : (
              errorLogs.map((e) => (
                <div key={e.id} className="rounded-xl border border-red-400/30 bg-red-950/30 p-3 text-xs">
                  <div className="font-bold text-red-200">{e.source}</div>
                  <div className="text-[#E5DCEB] mt-0.5">{e.message}</div>
                  <div className="text-[10px] text-[#A89EB5] mt-1">{new Date(e.created_at).toLocaleString()}</div>
                </div>
              ))
            )}
          </div>

          <div className="royal-card p-5 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#F5EFE0]">Security Audit Logs</h2>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {store.auditLogs.map((a) => (
                <div key={a.id} className="rounded-xl border border-royal-border bg-royal-obsidian/80 p-3 text-xs">
                  <div className="flex justify-between">
                    <span className="font-bold text-gold-light uppercase">{a.action}</span>
                    <span className="text-[10px] text-[#A89EB5]">@{a.actor}</span>
                  </div>
                  <div className="text-[#CFC6DA] mt-0.5">{a.details}</div>
                  <div className="text-[10px] text-[#8E849C] mt-1">{new Date(a.createdAt).toLocaleString()}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUPPORT TICKETS */}
      {tab === 'tickets' && (
        <div className="royal-card p-5 space-y-3">
          <h2 className="font-display text-lg font-bold text-[#F5EFE0]">Player Support Tickets</h2>
          {store.supportTickets.map((t) => (
            <div key={t.id} className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-royal-border bg-royal-obsidian/80 p-4 text-xs">
              <div className="space-y-1 max-w-2xl">
                <div className="font-bold text-[#F5EFE0]">{t.subject}</div>
                <div className="text-[11px] text-gold-light">{t.name} • {t.email}</div>
                <p className="text-[#CFC6DA] leading-relaxed">{t.message}</p>
              </div>
              <button
                type="button"
                onClick={() => adminResolveTicket(t.id)}
                className={t.status === 'resolved' ? 'btn-emerald px-3 py-1.5 text-[11px]' : 'btn-gold px-3 py-1.5 text-[11px]'}
              >
                {t.status === 'resolved' ? 'Resolved' : 'Mark Resolved'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
