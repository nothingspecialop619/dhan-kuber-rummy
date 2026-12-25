import React, { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';

export function PWAPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (!deferredPrompt || dismissed) return null;

  const handleInstall = async () => {
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  return (
    <div className="fixed bottom-4 left-4 z-50 max-w-xs royal-card p-3.5 border-gold/45 flex items-center gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold/15 text-gold">
        <Download className="w-5 h-5" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-xs font-bold text-gold-light">Install Kuber Rummy</div>
        <div className="text-[11px] text-[#B8AFC4]">Fast app experience on mobile</div>
      </div>
      <button type="button" onClick={handleInstall} className="btn-gold px-3 py-1.5 text-xs">
        Install
      </button>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="text-[#8E849C] hover:text-white"
        aria-label="Dismiss install prompt"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
