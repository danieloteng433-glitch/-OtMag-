/**
 * Converts raw Error or structured Firestore JSON error strings into clean,
 * human-readable messages suitable for inline UI display.
 */
export function formatFriendlyError(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (!error) return fallback;
  const raw = error instanceof Error ? error.message : String(error);
  if (!raw) return fallback;

  try {
    const parsed = JSON.parse(raw) as { error?: string };
    if (parsed && typeof parsed.error === 'string' && parsed.error.trim()) {
      return cleanFirebaseMessage(parsed.error);
    }
  } catch {
    // Not a JSON string, handle directly below
  }

  return cleanFirebaseMessage(raw);
}

function cleanFirebaseMessage(msg: string): string {
  if (msg.includes('cancelled-popup-request')) {
    return 'A previous sign-in window was cancelled. Please click Sign in with Google again.';
  }
  if (msg.includes('popup-closed-by-user')) {
    return 'Sign-in popup was closed before completing sign-in. Use the redirect sign-in option below if popups keep closing.';
  }
  if (msg.includes('popup-blocked')) {
    return 'Your browser blocked the sign-in popup. Use the redirect sign-in option below or allow popups for this site.';
  }
  if (msg.includes('unauthorized-domain')) {
    return 'This domain is not yet authorized in Firebase Authentication settings.';
  }
  if (msg.includes('network-request-failed') || msg.includes('the client is offline')) {
    return 'Network connection error. Please check your internet and try again.';
  }
  if (msg.includes('Missing or insufficient permissions') || msg.includes('PERMISSION_DENIED')) {
    return 'You do not have permission to perform this action. Please contact an administrator.';
  }
  if (msg.includes('Quota exceeded')) {
    return 'Daily database quota has been reached. Please try again after midnight Pacific.';
  }
  return msg;
}
