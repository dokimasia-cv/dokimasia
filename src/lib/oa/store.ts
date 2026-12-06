/**
 * @file src/lib/oa/store.ts
 * @desc IndexedDB storage for practice attempts, kept in its own database apart from the
 *       resume library.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { Attempt } from "./types";

// Separate database from the resume library, so neither needs the other's version.
const DB = "dokimasia-oa";
const STORE = "attempts";

let conn: Promise<IDBDatabase> | undefined;

/**
 * Open the attempts database once per page. A failed open is retried on the next call.
 * @returns the shared connection
 */
const open = (): Promise<IDBDatabase> => {
  conn ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () =>
      req.result.createObjectStore(STORE, { keyPath: "id" }).createIndex("briefId", "briefId");
    req.onsuccess = () => {
      req.result.onclose = req.result.onversionchange = () => {
        req.result.close();
        conn = undefined;
      };
      resolve(req.result);
    };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error("storage is blocked by another tab"));
  }).catch((e) => {
    conn = undefined;
    throw e;
  });
  return conn;
};

/**
 * Run one request in a transaction and resolve only after the transaction commits.
 * @param mode - read or write access
 * @param fn - builds the request from the object store
 * @returns the request result
 */
const run = async <T>(
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> => {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = tx.onabort = () => reject(tx.error ?? req.error);
  });
};

/**
 * Sort attempts by last update, newest first.
 * @param all - attempts to sort in place
 * @returns the same array, sorted
 */
const newest = (all: Attempt[]) => all.sort((a, b) => b.updatedAt - a.updatedAt);

/**
 * Load saved attempts, optionally for one brief.
 * @param briefId - limit the list to this brief
 * @returns attempts, newest first
 */
export const listAttempts = async (briefId?: string): Promise<Attempt[]> => {
  return newest(
    await run<Attempt[]>("readonly", (s) =>
      briefId ? s.index("briefId").getAll(briefId) : s.getAll(),
    ),
  );
};

/**
 * Insert or replace an attempt.
 * @param a - the attempt to save
 * @returns the stored key
 */
export const putAttempt = (a: Attempt): Promise<IDBValidKey> => {
  return run("readwrite", (s) => s.put(a));
};

/**
 * Remove an attempt.
 * @param id - id of the attempt to delete
 * @returns nothing once the delete commits
 */
export const deleteAttempt = (id: string): Promise<undefined> => {
  return run("readwrite", (s) => s.delete(id));
};
