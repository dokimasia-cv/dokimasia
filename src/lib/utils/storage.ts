/**
 * @file src/lib/utils/storage.ts
 * @desc localStorage reads and writes that survive private mode and blocked storage.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

/**
 * Read a localStorage key.
 * @param key - storage key
 * @returns the stored string, or null when unset or storage is blocked
 */
export const readLocal = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

/**
 * Write or remove a localStorage key. Failures are ignored: callers keep
 * working for the session without persistence.
 * @param key - storage key
 * @param value - string to store, or null to remove the key
 */
export const writeLocal = (key: string, value: string | null): void => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Private mode or quota: nothing persists, the session still works.
  }
};
