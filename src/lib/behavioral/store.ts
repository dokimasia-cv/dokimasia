/**
 * @file src/lib/behavioral/store.ts
 * @desc IndexedDB storage for behavioral stories and past answers, in its own database
 *       so it does not share a version with the take-home attempts.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { Level } from "./questions";
import type { Story } from "./stories";

export type Answer = {
  id: string;
  questionId: string;
  level: Level;
  text: string;
  score: number;
  seconds: number;
  storyId?: string;
  at: number;
};

type Kind = { stories: Story; answers: Answer };

// Its own database, like the take-home attempts, so neither needs the other's version.
const DB = "dokimasia-behavioral";
let conn: Promise<IDBDatabase> | undefined;

/**
 * Open the behavioral database once and reuse the connection, resetting it when the browser closes it or the open fails.
 * @returns the open database
 */
const open = (): Promise<IDBDatabase> => {
  conn ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore("stories", { keyPath: "id" });
      req.result.createObjectStore("answers", { keyPath: "id" });
    };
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
 * Run one request inside a transaction on a store and resolve with its result when the transaction completes.
 * @param store - object store to use
 * @param mode - transaction mode
 * @param fn - builds the request from the store
 * @returns the request's result
 */
const run = async <T>(
  store: keyof Kind,
  mode: IDBTransactionMode,
  fn: (s: IDBObjectStore) => IDBRequest<T>,
): Promise<T> => {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const req = fn(tx.objectStore(store));
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = tx.onabort = () => reject(tx.error ?? req.error);
  });
};

/**
 * Read every record in a store.
 * @param store - stories or answers
 * @returns all records in the store
 */
export const listAll = <K extends keyof Kind>(store: K) =>
  run<Kind[K][]>(store, "readonly", (s) => s.getAll());
/**
 * Insert or replace a record by its id.
 * @param store - stories or answers
 * @param value - record to save
 */
export const putOne = <K extends keyof Kind>(store: K, value: Kind[K]) =>
  run(store, "readwrite", (s) => s.put(value));
/**
 * Delete a record by id.
 * @param store - stories or answers
 * @param id - id of the record to remove
 */
export const deleteOne = (store: keyof Kind, id: string) =>
  run(store, "readwrite", (s) => s.delete(id));
