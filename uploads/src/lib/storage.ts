import type { AiTranslation, AppSettings, SelectedVerse, Verse } from '../types';

const SETTINGS_KEY = 'jalalayn.settings.v1';
const BOOKMARK_KEY = 'jalalayn.bookmarks.v1';
const READ_KEY = 'jalalayn.lastRead.v1';
const OFFLINE_KEY = 'jalalayn.offlineSurahs.v1';

export const DEFAULT_SETTINGS: AppSettings = {
  apiKey: '',
  provider: 'auto',
  model: '',
  sourceLang: 'both',
};

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

/* ---------------- bookmarks / selection ---------------- */
export function loadBookmarks(): string[] {
  try {
    return JSON.parse(localStorage.getItem(BOOKMARK_KEY) || '[]');
  } catch {
    return [];
  }
}

export function saveBookmarks(keys: string[]) {
  localStorage.setItem(BOOKMARK_KEY, JSON.stringify(keys));
}

export function loadLastRead(): { surah: number; ayah: number } {
  try {
    return JSON.parse(localStorage.getItem(READ_KEY) || '{"surah":1,"ayah":1}');
  } catch {
    return { surah: 1, ayah: 1 };
  }
}

export function saveLastRead(surah: number, ayah: number) {
  localStorage.setItem(READ_KEY, JSON.stringify({ surah, ayah }));
}

/* ---------------- offline surah list ---------------- */
export function loadOfflineSurahs(): number[] {
  try {
    return JSON.parse(localStorage.getItem(OFFLINE_KEY) || '[]');
  } catch {
    return [];
  }
}

export function saveOfflineSurahs(list: number[]) {
  localStorage.setItem(OFFLINE_KEY, JSON.stringify(list));
}

/* ---------------- IndexedDB: cached AI translations ---------------- */
const DB_NAME = 'jalalayn-pwa';
const DB_VERSION = 2;
const STORE_TRANSLATIONS = 'translations';
const STORE_SELECTION = 'selection';
const STORE_SURAHS = 'surahs';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_TRANSLATIONS)) {
        db.createObjectStore(STORE_TRANSLATIONS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_SELECTION)) {
        db.createObjectStore(STORE_SELECTION, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_SURAHS)) {
        db.createObjectStore(STORE_SURAHS, { keyPath: 'number' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

export async function cacheTranslation(sourceLang: string, data: AiTranslation) {
  const db = await openDb();
  return new Promise<void>((resolve) => {
    const tx = db.transaction(STORE_TRANSLATIONS, 'readwrite');
    tx.objectStore(STORE_TRANSLATIONS).put({ id: `${data.key}:${sourceLang}`, ...data, sourceLang });
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export async function getCachedTranslation(key: string, sourceLang: string): Promise<AiTranslation | null> {
  try {
    const db = await openDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_TRANSLATIONS, 'readonly');
      const req = tx.objectStore(STORE_TRANSLATIONS).get(`${key}:${sourceLang}`);
      req.onsuccess = () => resolve((req.result as AiTranslation) || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function persistSelection(items: SelectedVerse[]) {
  try {
    const db = await openDb();
    const tx = db.transaction(STORE_SELECTION, 'readwrite');
    tx.objectStore(STORE_SELECTION).put({ id: 'current', items });
  } catch {
    /* ignore */
  }
}

export async function restoreSelection(): Promise<SelectedVerse[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_SELECTION, 'readonly');
      const req = tx.objectStore(STORE_SELECTION).get('current');
      req.onsuccess = () => resolve((req.result?.items as SelectedVerse[]) || []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

/* ---------------- IndexedDB: full surah payloads (offline reading) ---------------- */
export async function putSurahCache(number: number, data: unknown) {
  try {
    const db = await openDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_SURAHS, 'readwrite');
      tx.objectStore(STORE_SURAHS).put({ number, data, cachedAt: Date.now() });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    /* storage unavailable (private mode / quota) — Cache API still covers it */
  }
}

export async function getSurahCache<T>(number: number): Promise<T | null> {
  try {
    const db = await openDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_SURAHS, 'readonly');
      const req = tx.objectStore(STORE_SURAHS).get(number);
      req.onsuccess = () => resolve((req.result?.data as T) ?? null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function listCachedSurahNumbers(): Promise<number[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_SURAHS, 'readonly');
      const req = tx.objectStore(STORE_SURAHS).getAllKeys();
      req.onsuccess = () => resolve((req.result as number[]) || []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function countCachedSurahs(): Promise<number> {
  try {
    const db = await openDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_SURAHS, 'readonly');
      const req = tx.objectStore(STORE_SURAHS).count();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(0);
    });
  } catch {
    return 0;
  }
}

/* ---------------- helpers ---------------- */
export function surahCacheKey(n: number) {
  return `surah.${n}.v1`;
}

export function cacheSurahInLocalStorage(n: number, data: unknown) {
  try {
    localStorage.setItem(surahCacheKey(n), JSON.stringify(data));
  } catch {
    /* quota exceeded — service worker cache still holds it */
  }
}

export function getSurahFromLocalStorage(n: number): unknown | null {
  try {
    const raw = localStorage.getItem(surahCacheKey(n));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function stripArabicSymbols(text: string) {
  return text.replace(/[﴿﴾]/g, '');
}

export function toArabicDigits(n: number | string) {
  const map = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(n).replace(/\d/g, (d) => map[Number(d)]);
}

export function highlight(text: string, query: string) {
  if (!query.trim()) return text;
  const safe = query.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return text.replace(new RegExp(`(${safe})`, 'gi'), '<mark class="hl">$1</mark>');
}

export function snippet(text: string, query: string, radius = 110) {
  const lower = text.toLowerCase();
  const idx = lower.indexOf(query.toLowerCase());
  if (idx === -1) return text.slice(0, radius * 2) + (text.length > radius * 2 ? '…' : '');
  const start = Math.max(0, idx - radius);
  const end = Math.min(text.length, idx + query.length + radius);
  return `${start > 0 ? '…' : ''}${text.slice(start, end)}${end < text.length ? '…' : ''}`;
}

export function countWords(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function verseToSelected(v: Verse, surah: { nameEn: string; nameAr: string; nameMl: string }): SelectedVerse {
  return { verse: v, surahEn: surah.nameEn, surahAr: surah.nameAr, surahMl: surah.nameMl };
}
