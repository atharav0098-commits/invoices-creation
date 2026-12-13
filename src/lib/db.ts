import type { AppData } from "./types";

const DB_NAME = "invoicely";
const DB_VERSION = 1;
const STORE = "state";
const KEY = "app";

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.reject(new Error("IndexedDB unavailable"));
  }
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error("Could not open IndexedDB"));
    });
  }
  return dbPromise;
}

function tx(mode: IDBTransactionMode): Promise<IDBObjectStore> {
  return openDb().then((db) => db.transaction(STORE, mode).objectStore(STORE));
}

export async function loadState(): Promise<AppData | null> {
  try {
    const store = await tx("readonly");
    return await new Promise<AppData | null>((resolve, reject) => {
      const req = store.get(KEY);
      req.onsuccess = () => resolve((req.result as AppData | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function saveState(data: AppData): Promise<void> {
  try {
    const store = await tx("readwrite");
    await new Promise<void>((resolve, reject) => {
      const req = store.put(data, KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    /* storage may be blocked (private mode) — the app still works in memory */
  }
}

export async function clearState(): Promise<void> {
  try {
    const store = await tx("readwrite");
    await new Promise<void>((resolve, reject) => {
      const req = store.delete(KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    /* ignore */
  }
}
