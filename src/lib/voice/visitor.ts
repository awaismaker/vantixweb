const STORAGE_KEY = 'vantage-voice-visitor-id';

/**
 * A stable, anonymous id for correlating one visitor's sessions - not an
 * account, not a cookie the server sets, just a value the browser
 * remembers. Generated client-side because the widget can open before any
 * server round trip happens, and because there is nothing here worth a
 * server-issued identifier (see VoiceSession.visitorId's doc comment in
 * schema.prisma: it is optional precisely so a storage failure never blocks
 * a call).
 */
export function getOrCreateVisitorId(): string | null {
  if (typeof window === 'undefined') return null;

  try {
    const existing = window.localStorage.getItem(STORAGE_KEY);
    if (existing) return existing;

    const id = crypto.randomUUID();
    window.localStorage.setItem(STORAGE_KEY, id);
    return id;
  } catch {
    // Storage blocked (private browsing, disabled cookies/storage) - the
    // call still works, it just cannot be correlated across visits.
    return null;
  }
}
