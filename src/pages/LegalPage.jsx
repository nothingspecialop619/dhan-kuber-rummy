import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ShieldCheck, Scale, Mail, Info, Send } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';

export function LegalPage() {
  const { section = 'privacy' } = useParams();
  const { submitSupportTicket } = useStore();
  const { user } = useAuth();

  const [form, setForm] = useState({
    name: user?.displayName || '',
    email: user?.email || '',
    subject: '',
    message: '',
  });
  const [sent, setSent] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    submitSupportTicket(form);
    setSent(true);
    setForm({ name: user?.displayName || '', email: user?.email || '', subject: '', message: '' });
  };

  const tabs = [
    { id: 'privacy', label: 'Privacy Policy', icon: ShieldCheck },
    { id: 'terms', label: 'Terms & Conditions', icon: Scale },
    { id: 'compliance', label: 'Free-to-Play Notice', icon: Info },
    { id: 'support', label: 'Contact & Support', icon: Mail },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 space-y-6">
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <Link
              key={t.id}
              to={`/legal/${t.id}`}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold transition ${
                section === t.id
                  ? 'border-gold bg-gold/20 text-gold-light'
                  : 'border-royal-border bg-royal-surface text-[#B8AFC4] hover:border-gold/40'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </Link>
          );
        })}
      </div>

      <div className="royal-card p-6 sm:p-8 space-y-5 text-sm text-[#CFC6DA] leading-relaxed">
        {section === 'privacy' && (
          <>
            <h1 className="font-display text-2xl sm:text-3xl font-bold gold-text">Privacy Policy</h1>
            <p className="text-xs text-[#A89EB5]">Last updated: December 2026</p>
            <p>
              DHAN KUBER RUMMY (धन कुबेर रम्मी) collects only minimal account details (email, username, display name, language preference, avatar choice, and match statistics) needed to operate your free entertainment profile.
            </p>
            <ul className="list-disc pl-5 space-y-2 text-xs">
              <li>We do <strong>not</strong> collect bank accounts, UPI IDs, PAN, Aadhaar, or payment card details.</li>
              <li>Database access is strictly protected by Supabase Row Level Security (RLS).</li>
              <li>We never sell personal information to third parties or advertisers.</li>
              <li>You may request account or data removal anytime via our Contact & Support form.</li>
            </ul>
          </>
        )}

        {section === 'terms' && (
          <>
            <h1 className="font-display text-2xl sm:text-3xl font-bold gold-text">Terms & Conditions</h1>
            <p className="text-xs text-[#A89EB5]">Effective: December 2026</p>
            <ul className="list-disc pl-5 space-y-2 text-xs">
              <li><strong>Entertainment Only:</strong> Dhan Kuber Rummy is a strictly free-to-play 13-card Indian Rummy game.</li>
              <li><strong>Virtual Points:</strong> Virtual chips cannot be bought with real money, transferred between users, wagered for cash, or withdrawn.</li>
              <li><strong>Cosmetics:</strong> Optional cosmetic items (card backs, tables, avatars, badges, themes) provide zero gameplay advantages and hold zero monetary value.</li>
              <li><strong>Fair Play:</strong> Scripts, automated bots, exploiting bugs, or abusive conduct may result in account suspension.</li>
            </ul>
          </>
        )}

        {section === 'compliance' && (
          <>
            <h1 className="font-display text-2xl sm:text-3xl font-bold gold-text">
              Free-to-Play Compliance Notice
            </h1>
            <p>
              This platform is intentionally engineered to comply with applicable Indian gaming guidelines and web/app publishing policies for casual free-to-play entertainment applications:
            </p>
            <ul className="list-disc pl-5 space-y-2 text-xs">
              <li>Zero real-money deposits or payment-to-chip conversion gateways.</li>
              <li>Zero betting, cash prizes, sweeps, or monetary payout mechanisms.</li>
              <li>Zero peer-to-peer point transfers or secondary market value.</li>
              <li>Skill-focused 13-card Indian Rummy rules with transparent deadwood scoring.</li>
            </ul>
          </>
        )}

        {section === 'support' && (
          <>
            <h1 className="font-display text-2xl sm:text-3xl font-bold gold-text">Contact & Support</h1>
            <p className="text-xs text-[#B8AFC4]">
              Have a question, bug report, or feedback? Send a message directly to our royal custodians.
            </p>
            {sent && (
              <div className="rounded-xl border border-emerald-glow/40 bg-emerald-deep/40 p-3 text-xs text-emerald-glow">
                Thank you! Your support request has been logged for administrator review.
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-4 max-w-xl">
              <div className="grid sm:grid-cols-2 gap-4">
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Your Name"
                  className="royal-input"
                />
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="Email Address"
                  className="royal-input"
                />
              </div>
              <input
                required
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="Subject"
                className="royal-input"
              />
              <textarea
                required
                rows={4}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="How can we help you?"
                className="royal-input"
              />
              <button type="submit" className="btn-gold px-6 py-2.5 text-sm">
                <Send className="w-4 h-4" /> Submit Request
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
