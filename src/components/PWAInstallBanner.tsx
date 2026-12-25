import React from 'react';
import { Download, X } from 'lucide-react';

interface PWAInstallBannerProps {
  visible: boolean;
  canNativeInstall: boolean;
  onInstallClick: () => void;
  onDismiss: () => void;
}

/**
 * Floating popup prompt offering direct installation on phone or laptop.
 */
export const PWAInstallBanner: React.FC<PWAInstallBannerProps> = ({
  visible,
  canNativeInstall,
  onInstallClick,
  onDismiss,
}) => {
  if (!visible) return null;

  return (
    <aside
      aria-label="Install OtMag app"
      className="fixed bottom-16 right-4 left-4 sm:left-auto sm:w-[360px] z-40 rounded-xl border border-[#0d3b2e]/15 dark:border-[#2a453c] bg-white dark:bg-[#121f1b] shadow-xl p-3.5 animate-slide-up no-print"
    >
      <div className="flex items-center sm:items-start gap-3">
        <img
          src="/pwa-192x192.png"
          alt="OtMag logo"
          className="h-9 w-9 sm:h-10 sm:w-10 rounded-lg shrink-0"
        />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-[#11211c] dark:text-white leading-snug">
            Install OtMag on your device
          </p>
          <p className="mt-0.5 hidden sm:block text-xs text-[#4a5f58] dark:text-[#a8beb6] leading-relaxed">
            Add to your phone or laptop for fast launch and full offline access.
          </p>
          <div className="mt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={onInstallClick}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0d3b2e] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#134e3e] transition-colors whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              {canNativeInstall ? 'Install now' : 'Install'}
            </button>
            <button
              type="button"
              onClick={onDismiss}
              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#4a5f58] dark:text-[#a8beb6] hover:bg-[#eef3f0] dark:hover:bg-[#192b25] transition-colors whitespace-nowrap"
            >
              Later
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss install prompt"
          className="rounded-md p-1 text-[#637971] hover:bg-[#eef3f0] dark:hover:bg-[#192b25] transition-colors shrink-0 self-start"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </aside>
  );
};
