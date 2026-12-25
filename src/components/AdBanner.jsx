import React, { useEffect, useRef } from 'react';
import { Megaphone, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ADSENSE_CLIENT_ID, isAdSenseConfigured, loadAdSenseScript } from '../lib/monetization';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';

/**
 * Non-intrusive, AdSense-compliant responsive ad slot.
 * Renders real Google AdSense when VITE_ADSENSE_CLIENT_ID is configured;
 * renders a royal, clearly labeled preview placeholder otherwise.
 * Automatically hidden for Ad-Free Royal Pass holders.
 * Never obscures active gameplay.
 */
export function AdBanner({ slot, className = '', compact = false }) {
  const { store, recordAdImpression } = useStore();
  const { user } = useAuth();
  const insRef = useRef(null);
  const impressionLogged = useRef(false);

  const adsEnabled = store?.monetization?.adsEnabled !== false && !user?.royalPassActive;

  useEffect(() => {
    if (!adsEnabled || !slot) return;
    if (!impressionLogged.current) {
      impressionLogged.current = true;
      recordAdImpression?.(slot.id);
    }
    if (isAdSenseConfigured && slot.envSlot) {
      loadAdSenseScript();
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch {
        // Ad blocker or already initialized
      }
    }
  }, [adsEnabled, slot, recordAdImpression]);

  if (!adsEnabled || !slot) return null;

  // Live Google AdSense unit
  if (isAdSenseConfigured && slot.envSlot) {
    return (
      <div className={`mx-auto w-full text-center ${className}`}>
        <div className="mb-1 text-[9px] uppercase tracking-[0.2em] text-[#8E849C]">
          Advertisement
        </div>
        <ins
          ref={insRef}
          className="adsbygoogle block"
          style={{ display: 'block' }}
          data-ad-client={ADSENSE_CLIENT_ID}
          data-ad-slot={slot.envSlot}
          data-ad-format={slot.format || 'auto'}
          data-full-width-responsive="true"
        />
      </div>
    );
  }

  // Royal preview placeholder until publisher ID is added to .env.local
  return (
    <div
      className={`rounded-2xl border border-dashed border-gold/25 bg-gradient-to-r from-royal-surface/70 via-imperial-purple/15 to-royal-surface/70 px-4 ${
        compact ? 'py-3' : 'py-4'
      } flex flex-col sm:flex-row items-center justify-between gap-3 ${className}`}
      aria-label="Advertisement placeholder"
    >
      <div className="flex items-center gap-3 text-center sm:text-left">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gold/25 bg-gold/10 text-gold">
          <Megaphone className="w-4 h-4" />
        </div>
        <div>
          <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-gold/80">
            Advertisement • {slot.label}
          </div>
          <div className="text-[11px] text-[#B8AFC4]">
            {isAdSenseConfigured
              ? 'Google AdSense Auto Ads active — pending Google site approval.'
              : 'Sponsored slot ready — Google AdSense Auto Ads verifying.'}
          </div>
        </div>
      </div>
      <Link
        to="/support-creator"
        className="inline-flex items-center gap-1.5 rounded-lg border border-gold/30 bg-royal-obsidian/80 px-3 py-1.5 text-[11px] font-semibold text-gold-light hover:border-gold shrink-0"
      >
        <Sparkles className="w-3 h-3 text-gold" /> Support Free Play
      </Link>
    </div>
  );
}
