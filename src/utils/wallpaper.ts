// The person's own wallpaper photo. It lives in its own small IndexedDB database so it
// stays out of the JSON backup, and it is shrunk first so it stays light.

const DB = 'atrova-wallpaper';
const STORE = 'files';
const KEY = 'custom';
const MAX_SIDE = 1600;

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => {
      db.close();
      resolve(req.result);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

/** Shrinks a photo to a phone-sized JPEG. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas unavailable');
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), 'image/jpeg', 0.82)
  );
}

export async function saveCustomWallpaper(file: File): Promise<void> {
  const blob = await shrink(file);
  await run('readwrite', (s) => s.put(blob, KEY));
}

export async function loadCustomWallpaper(): Promise<Blob | null> {
  try {
    return ((await run('readonly', (s) => s.get(KEY))) as Blob | undefined) ?? null;
  } catch {
    return null;
  }
}

export async function clearCustomWallpaper(): Promise<void> {
  try {
    await run('readwrite', (s) => s.delete(KEY));
  } catch {
    /* nothing stored */
  }
}

let currentUrl: string | null = null;

/** Shows (or removes) the custom photo on the wallpaper layer behind the app. */
export async function showWallpaperLayer(custom: boolean): Promise<boolean> {
  const layer = document.getElementById('wallpaper');
  if (!layer) return false;
  if (currentUrl) {
    URL.revokeObjectURL(currentUrl);
    currentUrl = null;
  }
  layer.style.backgroundImage = '';
  if (!custom) return true;
  const blob = await loadCustomWallpaper();
  if (!blob) return false;
  currentUrl = URL.createObjectURL(blob);
  layer.style.backgroundImage = `url("${currentUrl}")`;
  return true;
}
