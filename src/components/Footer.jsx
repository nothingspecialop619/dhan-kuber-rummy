import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Scale, Mail, Info } from 'lucide-react';
import { KuberEmblem } from './KuberEmblem';
import { useAuth } from '../context/AuthContext';

export function Footer() {
  const { isSupabaseConfigured } = useAuth();

  return (
    <footer className="mt-16 border-t border-gold/20 bg-royal-obsidian/95">
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="grid gap-10 md:grid-cols-4">
          {/* Brand Column */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <KuberEmblem size={46} />
              <div>
                <h3 className="font-display text-lg font-bold gold-text tracking-wider">
                  DHAN KUBER RUMMY
                </h3>
                <p className="font-hindi text-xs text-gold-light/80">
                  धन कुबेर रम्मी — शाही अंदाज़, शानदार खेल
                </p>
              </div>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-[#A89EB5]">
              A royal, free-to-play 13-card Indian Rummy entertainment platform crafted for
              strategy, elegance, and friendly practice play. No deposits, no betting, no cash
              prizes, and zero withdrawals.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-glow/35 bg-emerald-deep/30 px-3 py-1 text-[11px] text-emerald-glow">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>
                {isSupabaseConfigured ? 'Connected to Supabase Live Backend' : 'Local Interactive Play Mode (Supabase-Ready)'}
              </span>
            </div>
          </div>

          {/* Explore */}
          <div>
            <h4 className="font-display text-xs font-bold uppercase tracking-widest text-gold mb-3">
              Platform
            </h4>
            <ul className="space-y-2 text-xs text-[#BEB5CA]">
              <li><Link to="/games" className="hover:text-gold-light transition font-semibold text-gold-light">All 9 Games & Matchmaking</Link></li>
              <li><Link to="/maya-village" className="hover:text-gold-light transition">Maya Village (Story RPG)</Link></li>
              <li><Link to="/mind-quest" className="hover:text-gold-light transition">Chanakya Mind Quest (Brain)</Link></li>
              <li><Link to="/lobby" className="hover:text-gold-light transition">Play 13-Card Rummy</Link></li>
              <li><Link to="/battle-zone" className="hover:text-gold-light transition">Kuber Battle Zone (Mini Royale)</Link></li>
              <li><Link to="/jetpack" className="hover:text-gold-light transition">Kuber Jetpack Dash (Arcade)</Link></li>
              <li><Link to="/ludo" className="hover:text-gold-light transition">Shahi Ludo</Link></li>
              <li><Link to="/wallet" className="hover:text-gold-light transition">Virtual Wallet & Rewards</Link></li>
              <li><Link to="/shop" className="hover:text-gold-light transition">Cosmetic Shop</Link></li>
              <li><Link to="/leaderboard" className="hover:text-gold-light transition">Leaderboards</Link></li>
              <li><Link to="/achievements" className="hover:text-gold-light transition">Achievements</Link></li>
              <li><Link to="/support-creator" className="hover:text-gold-light transition">Support Free Play</Link></li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="font-display text-xs font-bold uppercase tracking-widest text-gold mb-3">
              Legal & Support
            </h4>
            <ul className="space-y-2 text-xs text-[#BEB5CA]">
              <li>
                <Link to="/legal/privacy" className="inline-flex items-center gap-1.5 hover:text-gold-light transition">
                  <ShieldCheck className="w-3.5 h-3.5 text-gold/70" /> Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/legal/terms" className="inline-flex items-center gap-1.5 hover:text-gold-light transition">
                  <Scale className="w-3.5 h-3.5 text-gold/70" /> Terms & Conditions
                </Link>
              </li>
              <li>
                <Link to="/legal/compliance" className="inline-flex items-center gap-1.5 hover:text-gold-light transition">
                  <Info className="w-3.5 h-3.5 text-gold/70" /> Free-to-Play Notice
                </Link>
              </li>
              <li>
                <Link to="/legal/support" className="inline-flex items-center gap-1.5 hover:text-gold-light transition">
                  <Mail className="w-3.5 h-3.5 text-gold/70" /> Contact & Support
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="ornate-divider my-8" />

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-[#8E849C]">
          <p>© {new Date().getFullYear()} DHAN KUBER RUMMY (धन कुबेर रम्मी). All rights reserved.</p>
          <p className="text-center sm:text-right">
            Entertainment-only virtual points • Strictly non-purchasable, non-transferable & non-redeemable.
          </p>
        </div>
      </div>
    </footer>
  );
}
