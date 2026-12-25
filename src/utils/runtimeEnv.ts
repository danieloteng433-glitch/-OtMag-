export type RuntimeMode = 'desktop' | 'web';

export interface RuntimeEnvironmentInput {
  isDisplayModeStandalone: boolean;
  isWindowControlsOverlay: boolean;
  isNavigatorStandalone: boolean;
  hasDesktopBridgeFlag: boolean;
  userAgent: string;
}

/**
 * Pure detector deciding whether OtMag is running inside the native Desktop App
 * executable (Electron/Tauri/desktop bridge, where the web admin gate does not apply)
 * or the web portal / installed phone & laptop PWA (where admin approval is required).
 */
export function resolveRuntimeMode(env: RuntimeEnvironmentInput): RuntimeMode {
  if (env.hasDesktopBridgeFlag) {
    return 'desktop';
  }

  const ua = env.userAgent.toLowerCase();
  if (ua.includes('electron') || ua.includes('tauri') || ua.includes('otmagdesktop')) {
    return 'desktop';
  }

  return 'web';
}

export function detectRuntimeMode(): RuntimeMode {
  if (typeof window === 'undefined') {
    return 'web';
  }

  const nav = window.navigator as Navigator & { standalone?: boolean };
  const win = window as Window & { __OTMAG_DESKTOP__?: boolean };

  const isDisplayModeStandalone =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;

  const isWindowControlsOverlay =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: window-controls-overlay)').matches;

  return resolveRuntimeMode({
    isDisplayModeStandalone,
    isWindowControlsOverlay,
    isNavigatorStandalone: nav.standalone === true,
    hasDesktopBridgeFlag: win.__OTMAG_DESKTOP__ === true,
    userAgent: nav.userAgent || '',
  });
}

export function isDesktopAppRuntime(): boolean {
  return detectRuntimeMode() === 'desktop';
}
