import type { Attempt } from "./types";

// Separate database from the resume library, so neither needs the other's version.
const DB = "offerready-oa";
const STORE = "attempts";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" }).createIndex("briefId", "briefId");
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

const newest = (all: Attempt[]) => all.sort((a, b) => b.updatedAt - a.updatedAt);

export async function listAttempts(briefId?: string): Promise<Attempt[]> {
  return newest(await run<Attempt[]>("readonly", (s) => (briefId ? s.index("briefId").getAll(briefId) : s.getAll())));
}

export function putAttempt(a: Attempt): Promise<IDBValidKey> {
  return run("readwrite", (s) => s.put(a));
}

export function deleteAttempt(id: string): Promise<undefined> {
  return run("readwrite", (s) => s.delete(id));
}
