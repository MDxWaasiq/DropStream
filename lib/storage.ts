import type { Drop } from "./model";

const databaseName = "dropstream-local";
function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore("drops", { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function readDrops(): Promise<Drop[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("drops", "readonly");
    const request = transaction.objectStore("drops").getAll();
    transaction.oncomplete = () => { db.close(); resolve(request.result as Drop[]); };
    transaction.onerror = () => { db.close(); reject(transaction.error); };
  });
}

export async function writeDrop(drop: Drop | string): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("drops", "readwrite");
    const store = transaction.objectStore("drops");
    if (typeof drop === "string") store.delete(drop);
    else store.put(drop);
    transaction.oncomplete = () => { db.close(); resolve(); };
    transaction.onerror = () => { db.close(); reject(transaction.error); };
  });
}
