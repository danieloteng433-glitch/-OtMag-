import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Laptop,
  MoreVertical,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import type { InstallPlatform } from '../hooks/usePWAInstall';

interface PWAInstallModalProps {
  open: boolean;
  initialPlatform: InstallPlatform;
  canNativeInstall: boolean;
  isInstalled: boolean;
  onClose: () => void;
  onInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
}

type ModalTab = 'phone' | 'laptop';

export const PWAInstallModal: React.FC<PWAInstallModalProps> = ({
  open,
  initialPlatform,
  canNativeInstall,
  isInstalled,
  onClose,
  onInstall,
}) => {
  const [tab, setTab] = useState<ModalTab>(initialPlatform === 'desktop' ? 'laptop' : 'phone');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setTab(initialPlatform === 'desktop' ? 'laptop' : 'phone');
      setFeedback(null);
    }
  }, [open, initialPlatform]);

  if (!open) return null;

  const handleInstallClick = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const outcome = await onInstall();
      if (outcome === 'accepted') {
        setFeedback('OtMag is being installed on your device.');
      } else if (outcome === 'dismissed') {
        setFeedback('Installation cancelled. You can install anytime from the menu below.');
      } else {
        setFeedback(
          tab === 'phone'
            ? 'Follow the quick steps below to add OtMag to your phone home screen.'
            : 'Follow the quick steps below to install OtMag on your laptop browser.'
        );
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#dfe6e2] dark:border-[#22362f] bg-white dark:bg-[#121f1b] shadow-2xl animate-modal-in overflow-hidden">
        <div className="flex items-start justify-between gap-4 border-b border-[#e6ece9] dark:border-[#1f322c] px-6 py-5 bg-[#0d3b2e] text-white">
          <div className="flex items-center gap-3.5 min-w-0">
            <img
              src="/pwa-192x192.png"
              alt="OtMag icon"
              className="h-11 w-11 rounded-xl shrink-0 border border-white/15"
            />
            <div className="min-w-0">
              <h2 id="install-modal-title" className="text-lg font-semibold leading-tight">
                Install OtMag App
              </h2>
              <p className="mt-0.5 text-sm text-white/80">
                Use OtMag directly on your phone or laptop, even offline.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close install popup"
            className="rounded-lg p-2 text-white/75 hover:bg-white/10 hover:text-white transition-colors shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          {isInstalled ? (
            <div className="flex items-start gap-3 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 p-4 text-sm text-emerald-900 dark:text-emerald-200">
              <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">OtMag is already installed</p>
                <p className="mt-1 text-emerald-800/80 dark:text-emerald-300/80">
                  Launch OtMag from your home screen, desktop shortcut, or app launcher for full offline-first access.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div
                className="grid grid-cols-2 gap-1 rounded-xl bg-[#eef3f0] dark:bg-[#0d1814] p-1"
                role="tablist"
                aria-label="Choose device type"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'phone'}
                  onClick={() => {
                    setTab('phone');
                    setFeedback(null);
                  }}
                  className={`flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                    tab === 'phone'
                      ? 'bg-white dark:bg-[#192b25] text-[#0d3b2e] dark:text-white shadow-xs'
                      : 'text-[#4c635b] dark:text-[#98b1a8] hover:text-[#11211c] dark:hover:text-white'
                  }`}
                >
                  <Smartphone className="h-4 w-4 shrink-0" />
                  Phone
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'laptop'}
                  onClick={() => {
                    setTab('laptop');
                    setFeedback(null);
                  }}
                  className={`flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                    tab === 'laptop'
                      ? 'bg-white dark:bg-[#192b25] text-[#0d3b2e] dark:text-white shadow-xs'
                      : 'text-[#4c635b] dark:text-[#98b1a8] hover:text-[#11211c] dark:hover:text-white'
                  }`}
                >
                  <Laptop className="h-4 w-4 shrink-0" />
                  Laptop
                </button>
              </div>

              <div className="mt-5">
                {tab === 'phone' ? (
                  <div className="space-y-4 text-sm">
                    <div className="rounded-xl border border-[#dfe6e2] dark:border-[#22362f] p-4">
                      <p className="font-semibold text-[#11211c] dark:text-white">
                        Android (Chrome or Edge)
                      </p>
                      <ol className="mt-2 space-y-1.5 text-[#4a5f58] dark:text-[#a8beb6]">
                        <li className="flex items-start gap-2">
                          <span className="tabular-nums font-semibold text-[#0d3b2e] dark:text-[#d9a441]">1.</span>
                          <span>Tap <strong>Install OtMag Now</strong> below if your browser supports one-tap install.</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="tabular-nums font-semibold text-[#0d3b2e] dark:text-[#d9a441]">2.</span>
                          <span className="inline-flex items-center gap-1 flex-wrap">
                            Or open the browser menu (<MoreVertical className="h-3.5 w-3.5 inline" />) and tap <strong>Add to Home screen</strong> or <strong>Install app</strong>.
                          </span>
                        </li>
                      </ol>
                    </div>
                    <div className="rounded-xl border border-[#dfe6e2] dark:border-[#22362f] p-4">
                      <p className="font-semibold text-[#11211c] dark:text-white">
                        iPhone / iPad (Safari)
                      </p>
                      <ol className="mt-2 space-y-1.5 text-[#4a5f58] dark:text-[#a8beb6]">
                        <li className="flex items-start gap-2">
                          <span className="tabular-nums font-semibold text-[#0d3b2e] dark:text-[#d9a441]">1.</span>
                          <span className="inline-flex items-center gap-1 flex-wrap">
                            Tap the <strong>Share</strong> icon (<Share className="h-3.5 w-3.5 inline" />) at the bottom of Safari.
                          </span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="tabular-nums font-semibold text-[#0d3b2e] dark:text-[#d9a441]">2.</span>
                          <span>Scroll down, tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.</span>
                        </li>
                      </ol>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4 text-sm">
                    <div className="rounded-xl border border-[#dfe6e2] dark:border-[#22362f] p-4">
                      <p className="font-semibold text-[#11211c] dark:text-white">
                        Windows or Mac (Chrome / Edge)
                      </p>
                      <ol className="mt-2 space-y-1.5 text-[#4a5f58] dark:text-[#a8beb6]">
                        <li className="flex items-start gap-2">
                          <span className="tabular-nums font-semibold text-[#0d3b2e] dark:text-[#d9a441]">1.</span>
                          <span>Click <strong>Install OtMag Now</strong> below to launch the browser install dialog.</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="tabular-nums font-semibold text-[#0d3b2e] dark:text-[#d9a441]">2.</span>
                          <span>Or click the install icon on the right side of the browser address bar and select <strong>Install</strong>.</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="tabular-nums font-semibold text-[#0d3b2e] dark:text-[#d9a441]">3.</span>
                          <span>OtMag opens in its own app window with full offline-first desktop access.</span>
                        </li>
                      </ol>
                    </div>
                  </div>
                )}
              </div>

              {feedback && (
                <p className="mt-4 rounded-lg bg-[#eef3f0] dark:bg-[#192b25] px-3.5 py-2.5 text-sm text-[#17352b] dark:text-[#cfe2da]">
                  {feedback}
                </p>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-[#d5ded9] dark:border-[#273d35] px-4 py-2 text-sm font-medium text-[#354c44] dark:text-[#c7d9d2] hover:bg-[#f2f6f4] dark:hover:bg-[#192b25] transition-colors whitespace-nowrap"
                >
                  Not now
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleInstallClick}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#d4a238] px-5 py-2 text-sm font-semibold text-[#0e221b] hover:bg-[#c3922c] disabled:opacity-60 transition-colors whitespace-nowrap"
                >
                  <Download className="h-4 w-4 shrink-0" />
                  {canNativeInstall ? 'Install OtMag Now' : 'Install on Device'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
