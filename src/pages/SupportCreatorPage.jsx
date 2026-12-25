import React from 'react';
import { Heart, ShieldCheck, ExternalLink, Sparkles, Megaphone, Palette } from 'lucide-react';
import { Link } from 'react-router-dom';
import { KuberEmblem } from '../components/KuberEmblem';
import { SUPPORT_LINK_URL } from '../lib/monetization';

export function SupportCreatorPage() {
  const hasExternalLink = Boolean(SUPPORT_LINK_URL && /^https:\/\//.test(SUPPORT_LINK_URL));

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-8">
      <div className="royal-card card-shimmer p-6 sm:p-10 text-center space-y-5 border-gold/35 bg-gradient-to-br from-imperial-purple/30 via-royal-surface to-emerald-deep/25">
        <KuberEmblem size={76} className="mx-auto" />
        <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-glow/40 bg-emerald-deep/60 px-3 py-1 text-[11px] font-semibold text-emerald-glow">
          <ShieldCheck className="w-3.5 h-3.5" /> 100% Free-to-Play • Voluntary Support Only
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold gold-text">
          Support Dhan Kuber Rummy
        </h1>
        <p className="max-w-xl mx-auto text-sm text-[#CFC6DA] leading-relaxed">
          Every match, sequence checker, Hindi/English feature, and royal card theme is free to enjoy. Optional supporter tips help cover hosting, servers, and new features—with <strong className="text-gold-light">zero gameplay perks, chips, or betting credits</strong> tied to contributions.
        </p>

        {hasExternalLink ? (
          <div className="pt-2">
            <a
              href={SUPPORT_LINK_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-gold px-7 py-3.5 text-sm"
            >
              <Heart className="w-4 h-4 fill-current" /> Buy the Developer a Chai
              <ExternalLink className="w-4 h-4" />
            </a>
            <p className="text-[11px] text-[#9A90A8] mt-3">
              Opens the official hosted merchant / creator support page securely in a new tab.
            </p>
          </div>
        ) : (
          <div className="mx-auto max-w-lg rounded-2xl border border-gold/25 bg-royal-obsidian/85 p-5 text-left text-xs text-[#CFC6DA] space-y-2">
            <div className="font-bold text-gold-light flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-gold" /> Creator Link Not Configured Yet
            </div>
            <p>
              To safely accept voluntary supporter tips without exposing your personal bank/UPI QR screenshot publicly, add a hosted merchant or creator link to <code className="text-gold-light">.env.local</code>:
            </p>
            <pre className="rounded-lg bg-royal-black p-2.5 text-[11px] text-emerald-glow overflow-x-auto">
VITE_SUPPORT_LINK_URL=https://buymeacoffee.com/yourname
            </pre>
            <p className="text-[11px] text-[#9A90A8]">
              Works with Buy Me a Coffee, Ko-fi, or a Razorpay Merchant Payment Page.
            </p>
          </div>
        )}
      </div>

      <div className="grid sm:grid-cols-2 gap-5">
        <div className="royal-card p-6 space-y-3 border-gold/20">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold/15 text-gold">
            <Megaphone className="w-5 h-5" />
          </div>
          <h2 className="font-display text-lg font-bold text-[#F5EFE0]">Free With Non-Intrusive Ads</h2>
          <p className="text-xs text-[#B8AFC4] leading-relaxed">
            Dhan Kuber Rummy stays free by placing clean display banners in the lobby, landing page, and post-match summary—never over your active Rummy hand.
          </p>
        </div>

        <div className="royal-card p-6 space-y-3 border-emerald-glow/20">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-deep/70 text-emerald-glow">
            <Palette className="w-5 h-5" />
          </div>
          <h2 className="font-display text-lg font-bold text-[#F5EFE0]">No Pay-to-Win Ever</h2>
          <p className="text-xs text-[#B8AFC4] leading-relaxed">
            All virtual chips are earned strictly free inside the platform. Supporting the creator never buys chips, wins, rankings, or gameplay advantages.
          </p>
        </div>
      </div>

      <div className="text-center">
        <Link to="/lobby" className="btn-ghost-gold text-sm px-6 py-2.5">
          Return to Royal Lobby
        </Link>
      </div>
    </div>
  );
}
