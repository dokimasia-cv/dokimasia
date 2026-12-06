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

// One connection for the page, reopened if the browser closes it.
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

// Stored records are checked on the way out; anything that is not a saved
// resume is left out rather than handed to the grader.
export const listResumes = async (): Promise<SavedResume[]> => {
  const all = await run<unknown[]>("readonly", (s) => s.getAll());
  return all
    .map(cleanRecord)
    .filter((r): r is SavedResume => r !== null)
    .sort((a, b) => b.updatedAt - a.updatedAt);
};

export const putResume = (r: SavedResume): Promise<IDBValidKey> => {
  return run("readwrite", (s) => s.put(r));
};

export const deleteResume = (id: string): Promise<undefined> => {
  return run("readwrite", (s) => s.delete(id));
};
