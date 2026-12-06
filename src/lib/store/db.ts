/**
 * @file src/lib/store/db.ts
 * @desc IndexedDB storage for saved resumes. Records are checked on the way out so a
 *       damaged entry never reaches the grader.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import type { LayoutFacts } from "../grade";
import type { Resume } from "../resume/types";
import { cleanRecord } from "./guard";

export type SavedResume = {
  id: string;
  name: string;
  resume: Resume;
  layout?: LayoutFacts;
  sourceFileName?: string;
  /** The uploaded PDF, kept so an unedited resume downloads and grades as the original file. */
  original?: Blob;
  /** `contentKey` of the resume as parsed from `original`. Differs once the content is edited. */
  originalKey?: string;
  updatedAt: number;
};

const DB = "dokimasia";
const STORE = "resumes";

let conn: Promise<IDBDatabase> | null = null;

/**
 * Open the database once per page, reopening it if the browser closes it.
 * @returns the shared connection
 */
const open = (): Promise<IDBDatabase> => {
  conn ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => db.close();
      db.onclose = () => {
        conn = null;
      };
      resolve(db);
    };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error("database blocked"));
  }).catch((e) => {
    conn = null;
    throw e;
  });
  return conn;
};

/**
 * Run one request in a transaction. If the connection was closed under us by a version change, drop it so the next call reopens.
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
    let tx: IDBTransaction;
    try {
      tx = db.transaction(STORE, mode);
    } catch (e) {
      // The connection was closed under us (version change): drop it for next time.
      conn = null;
      reject(e);
      return;
    }
    const req = fn(tx.objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
};

/**
 * Load every saved resume. Records are checked on the way out, and anything that is not a saved resume is left out rather than handed to the grader.
 * @returns saved resumes, newest first
 */
export const listResumes = async (): Promise<SavedResume[]> => {
  const all = await run<unknown[]>("readonly", (s) => s.getAll());
  return all
    .map(cleanRecord)
    .filter((r): r is SavedResume => r !== null)
    .sort((a, b) => b.updatedAt - a.updatedAt);
};

/**
 * Insert or replace a saved resume.
 * @param r - the record to save
 * @returns the stored key
 */
export const putResume = (r: SavedResume): Promise<IDBValidKey> => {
  return run("readwrite", (s) => s.put(r));
};

/**
 * Remove a saved resume.
 * @param id - id of the record to delete
 * @returns nothing once the request succeeds
 */
export const deleteResume = (id: string): Promise<undefined> => {
  return run("readwrite", (s) => s.delete(id));
};
