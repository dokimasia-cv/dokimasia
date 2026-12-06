import type { Attempt } from "./types";

// Separate database from the resume library, so neither needs the other's version.
const DB = "dokimasia-oa";
const STORE = "attempts";

let conn: Promise<IDBDatabase> | undefined;

// One connection per page. A failed open is retried on the next call.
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

// Resolves once the transaction has committed, not just when the request succeeded.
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

const newest = (all: Attempt[]) => all.sort((a, b) => b.updatedAt - a.updatedAt);

export const listAttempts = async (briefId?: string): Promise<Attempt[]> => {
  return newest(
    await run<Attempt[]>("readonly", (s) =>
      briefId ? s.index("briefId").getAll(briefId) : s.getAll(),
    ),
  );
};

export const putAttempt = (a: Attempt): Promise<IDBValidKey> => {
  return run("readwrite", (s) => s.put(a));
};

export const deleteAttempt = (id: string): Promise<undefined> => {
  return run("readwrite", (s) => s.delete(id));
};
