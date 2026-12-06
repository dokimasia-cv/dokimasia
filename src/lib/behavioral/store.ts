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

export const listAll = <K extends keyof Kind>(store: K) =>
  run<Kind[K][]>(store, "readonly", (s) => s.getAll());
export const putOne = <K extends keyof Kind>(store: K, value: Kind[K]) =>
  run(store, "readwrite", (s) => s.put(value));
export const deleteOne = (store: keyof Kind, id: string) =>
  run(store, "readwrite", (s) => s.delete(id));
