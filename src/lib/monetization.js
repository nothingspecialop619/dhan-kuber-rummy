// Compliant Free-to-Play Monetization Config (AdSense H5/Display + Optional Creator Support)
// Zero real-money wagering, zero personal UPI QR exposed, zero pay-to-win mechanics.

export const ADSENSE_CLIENT_ID = import.meta.env.VITE_ADSENSE_CLIENT_ID || 'ca-pub-4793531689525873';
export const SUPPORT_LINK_URL = import.meta.env.VITE_SUPPORT_LINK_URL || '';
export const REWARDED_AD_POINTS = 250;
export const MAX_REWARDED_ADS_PER_DAY = 5;

export const isAdSenseConfigured = Boolean(
  ADSENSE_CLIENT_ID && /^ca-pub-\d{10,20}$/.test(ADSENSE_CLIENT_ID)
);

let scriptInjected = false;

export function loadAdSenseScript() {
  if (!isAdSenseConfigured || scriptInjected || typeof document === 'undefined') return;
  if (document.querySelector('script[src*="adsbygoogle.js"]')) {
    scriptInjected = true;
    return;
  }
  scriptInjected = true;
  const script = document.createElement('script');
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT_ID}`;
  document.head.appendChild(script);
}

export const DIAMOND_PACKS = [
  { id: 'pack_starter', diamonds: 60, bonus: 0, priceInr: 49, tag: 'Starter' },
  { id: 'pack_court', diamonds: 180, bonus: 20, priceInr: 149, tag: 'Popular' },
  { id: 'pack_maharaja', diamonds: 400, bonus: 50, priceInr: 299, tag: 'Best Value' },
  { id: 'pack_emperor', diamonds: 850, bonus: 150, priceInr: 599, tag: 'Royal Pack' },
];

export const ROYAL_PASS_DIAMOND_COST = 350;

export const RAZORPAY_KEY_ID = import.meta.env.VITE_RAZORPAY_KEY_ID || '';
export const isMerchantGatewayConfigured = Boolean(RAZORPAY_KEY_ID && RAZORPAY_KEY_ID.startsWith('rzp_'));

export const AD_SLOTS = {
  landingLeaderboard: {
    id: 'landing_leaderboard',
    envSlot: import.meta.env.VITE_ADSENSE_SLOT_LANDING || '',
    label: 'Sponsored Banner (728×90 Responsive)',
    format: 'auto',
  },
  lobbyBanner: {
    id: 'lobby_banner',
    envSlot: import.meta.env.VITE_ADSENSE_SLOT_LOBBY || '',
    label: 'Lobby Sponsor Slot (Responsive)',
    format: 'auto',
  },
  dashboardInline: {
    id: 'dashboard_inline',
    envSlot: import.meta.env.VITE_ADSENSE_SLOT_DASHBOARD || '',
    label: 'Dashboard Sponsor Unit',
    format: 'fluid',
  },
  postMatch: {
    id: 'post_match',
    envSlot: import.meta.env.VITE_ADSENSE_SLOT_POSTMATCH || '',
    label: 'Post-Match Sponsor Card',
    format: 'rectangle',
  },
  shopBanner: {
    id: 'shop_banner',
    envSlot: import.meta.env.VITE_ADSENSE_SLOT_SHOP || '',
    label: 'Shop Footer Sponsor Banner',
    format: 'auto',
  },
};
