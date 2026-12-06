/**
 * @file src/lib/store/offline.ts
 * @desc Registers the service worker so repeat visits load from cache and the app works
 *       offline.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import { BASE_PATH } from "@/const/site";

/**
 * Register public/sw.js so repeat visits load from cache and the app works offline. Production only, because in dev a cache would hide edits.
 */
export const registerOffline = () => {
  if (
    process.env.NODE_ENV !== "production" ||
    typeof navigator === "undefined" ||
    !("serviceWorker" in navigator)
  )
    return;
  navigator.serviceWorker
    .register(`${BASE_PATH}/sw.js`, { scope: `${BASE_PATH}/` })
    .catch(() => {});
};
