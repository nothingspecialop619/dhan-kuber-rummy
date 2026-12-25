import React from 'react';
import { X, CheckCircle2, AlertTriangle, Sparkles } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useStore();
  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[90] flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)]">
      {toasts.map((toast) => {
        const styles =
          toast.type === 'emerald'
            ? 'border-emerald-glow/50 bg-emerald-deep/95 text-[#ECFDF5]'
            : toast.type === 'error'
              ? 'border-red-400/50 bg-[#2B0F15]/95 text-red-100'
              : 'border-gold/50 bg-royal-obsidian/95 text-gold-light';
        const Icon =
          toast.type === 'emerald'
            ? CheckCircle2
            : toast.type === 'error'
              ? AlertTriangle
              : Sparkles;
        return (
          <div
            key={toast.id}
            className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium shadow-2xl backdrop-blur-md animate-dealIn ${styles}`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="opacity-70 hover:opacity-100"
              aria-label="Close notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
