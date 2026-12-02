import type { LayoutFacts } from "../grade";
import type { Resume } from "../resume/types";

export type SavedResume = {
  id: string;
  name: string;
  resume: Resume;
  layout?: LayoutFacts;
  sourceFileName?: string;
  updatedAt: number;
};

const DB = "offerready";
const STORE = "resumes";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function listResumes(): Promise<SavedResume[]> {
  const all = await run<SavedResume[]>("readonly", (s) => s.getAll());
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

export function putResume(r: SavedResume): Promise<IDBValidKey> {
  return run("readwrite", (s) => s.put(r));
}

export function deleteResume(id: string): Promise<undefined> {
  return run("readwrite", (s) => s.delete(id));
}
