import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  DownloadCloud,
  Info,
  Languages,
  ListChecks,
  Loader2,
  Menu,
  Search,
  Sparkles,
  Square,
  SquareCheck,
  TriangleAlert,
} from 'lucide-react';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import VerseCard, { type TranslationState } from './components/VerseCard';
import SettingsModal from './components/SettingsModal';
import QuizStudio from './components/QuizStudio';
import SearchOverlay from './components/SearchOverlay';
import { postJson } from './lib/api';
import type { AiTranslation, AppSettings, SelectedVerse, SourceLang, SurahFile, SurahMeta, Verse } from './types';
import {
  cacheTranslation,
  getCachedTranslation,
  listCachedSurahNumbers,
  getSurahCache,
  putSurahCache,
  loadBookmarks,
  loadLastRead,
  loadOfflineSurahs,
  loadSettings,
  saveBookmarks,
  saveLastRead,
  saveOfflineSurahs,
  saveSettings,
  persistSelection,
  restoreSelection,
  verseToSelected,
} from './lib/storage';

const PROVIDER_LABEL: Record<string, string> = {
  auto: 'Auto',
  gemini: 'Gemini',
  openai: 'OpenAI',
  groq: 'Groq',
  openrouter: 'OpenRouter',
  anthropic: 'Anthropic',
  builtin: 'Built-in',
};

export default function App() {
  const [surahs, setSurahs] = useState<SurahMeta[]>([]);
  const [surahNo, setSurahNo] = useState<number>(loadLastRead().surah || 1);
  const [surahData, setSurahData] = useState<SurahFile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [translations, setTranslations] = useState<Record<string, TranslationState>>({});
  const [bulkRunning, setBulkRunning] = useState(false);
  const [bulkProgress, setBulkProgress] = useState({ done: 0, total: 0 });

  const [bookmarks, setBookmarks] = useState<string[]>(loadBookmarks);
  const [selection, setSelection] = useState<SelectedVerse[]>([]);
  const [selectMode, setSelectMode] = useState(false);
  const [offlineSurahs, setOfflineSurahs] = useState<number[]>(loadOfflineSurahs);
  const [downloadingAll, setDownloadingAll] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [cachedTranslations, setCachedTranslations] = useState(0);
  const [showTopBtn, setShowTopBtn] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [toast, setToast] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 2800);
  }, []);

  /* ── deep links from manifest shortcuts (?surah=2 / ?quiz=1) ── */
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const surahParam = Number(params.get('surah'));
    if (surahParam >= 1 && surahParam <= 114) setSurahNo(surahParam);
    if (params.get('quiz') === '1') setStudioOpen(true);
  }, []);

  /* ── load index ── */
  useEffect(() => {
    fetch('/data/surahs-index.json')
      .then((r) => r.json())
      .then((d: SurahMeta[]) => setSurahs(d))
      .catch(() => setLoadError('Could not load the surah index. Check your connection and reload.'));

    restoreSelection().then((items) => {
      if (items.length) setSelection(items);
    });

    listCachedSurahNumbers().then((nums) => {
      if (!nums.length) return;
      setOfflineSurahs((prev) => {
        const merged = [...new Set([...prev, ...nums])].sort((a, b) => a - b);
        saveOfflineSurahs(merged);
        return merged;
      });
    });

    if ('indexedDB' in window) {
      const req = indexedDB.open('jalalayn-pwa');
      req.onsuccess = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('translations')) return;
        const tx = db.transaction('translations', 'readonly');
        const countReq = tx.objectStore('translations').count();
        countReq.onsuccess = () => setCachedTranslations(countReq.result);
      };
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  /* ── load current surah ── */
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    setSurahData(null);

    (async () => {
      const cached = await getSurahCache<SurahFile>(surahNo);
      if (cancelled) return;
      if (cached?.verses?.length) {
        setSurahData(cached);
        setLoading(false);
      }
      try {
        const res = await fetch(`/data/surahs/surah-${surahNo}.json`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: SurahFile = await res.json();
        if (cancelled) return;
        setSurahData(data);
        setLoading(false);
        putSurahCache(surahNo, data);
        setOfflineSurahs((prev) => {
          if (prev.includes(surahNo)) return prev;
          const next = [...prev, surahNo].sort((a, b) => a - b);
          saveOfflineSurahs(next);
          return next;
        });
      } catch {
        if (cancelled) return;
        if (!cached) setLoadError('This surah could not be loaded. It may not be cached for offline reading yet.');
        setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [surahNo]);

  useEffect(() => {
    saveLastRead(surahNo, 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [surahNo]);

  useEffect(() => {
    const onScroll = () => setShowTopBtn(window.scrollY > 900);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* ── keyboard shortcuts ── */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setSettingsOpen(false);
        setStudioOpen(false);
        setSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /* ── settings ── */
  const updateSettings = (next: AppSettings) => {
    setSettings(next);
    saveSettings(next);
    notify('Settings saved — Malayalam translation will use ' + (next.apiKey ? PROVIDER_LABEL[next.provider] : 'the built-in engine'));
  };

  const providerLabel = settings.apiKey ? PROVIDER_LABEL[settings.provider] || 'AI' : 'Built-in';

  /* ── translation ── */
  const translateVerses = useCallback(
    async (verses: Verse[], lang: SourceLang, force = false) => {
      if (!verses.length) return;
      const keys = verses.map((v) => v.key);

      setTranslations((prev) => {
        const next = { ...prev };
        keys.forEach((k) => {
          next[k] = { loading: true, data: force ? null : prev[k]?.data ?? null, error: null };
        });
        return next;
      });

      if (!force) {
        const cachedResults = await Promise.all(keys.map((k) => getCachedTranslation(k, lang)));
        const hits = cachedResults.filter(Boolean) as AiTranslation[];
        if (hits.length) {
          setTranslations((prev) => {
            const next = { ...prev };
            hits.forEach((t) => {
              next[t.key] = { loading: false, data: t, error: null };
            });
            return next;
          });
        }
      }

      try {
        const data = await postJson('/api/translate', {
          apiKey: settings.apiKey,
          provider: settings.provider,
          model: settings.model,
          sourceLang: lang,
          verses,
        });
        if (!Array.isArray(data.translations)) {
          throw new Error('The translation engine returned an unexpected response.');
        }
        setTranslations((prev) => {
          const next = { ...prev };
          (data.translations as AiTranslation[]).forEach((t) => {
            next[t.key] = { loading: false, data: t, error: null };
          });
          return next;
        });
        data.translations.forEach((t: AiTranslation) => cacheTranslation(lang, t));
        setCachedTranslations((c) => c + data.translations.length);
      } catch (err) {
        setTranslations((prev) => {
          const next = { ...prev };
          keys.forEach((k) => {
            next[k] = {
              loading: false,
              data: next[k]?.data ?? null,
              error: (err as Error).message || 'Translation failed — check your connection or API key.',
            };
          });
          return next;
        });
      }
    },
    [settings]
  );

  const translateOne = (verse: Verse, lang: SourceLang, force?: boolean) => {
    translateVerses([verse], lang, force);
  };

  const translateAll = async () => {
    if (!surahData) return;
    setBulkRunning(true);
    const verses = surahData.verses;
    setBulkProgress({ done: 0, total: verses.length });
    const batchSize = 3;
    for (let i = 0; i < verses.length; i += batchSize) {
      const batch = verses.slice(i, i + batchSize);
      await translateVerses(batch, settings.sourceLang, false);
      setBulkProgress({ done: Math.min(i + batchSize, verses.length), total: verses.length });
    }
    setBulkRunning(false);
    notify(`Malayalam translation ready for all ${verses.length} verses of ${surahData.surah.nameEn}`);
  };

  const changeSourceLang = (lang: SourceLang) => {
    const next = { ...settings, sourceLang: lang };
    setSettings(next);
    saveSettings(next);
  };

  /* ── bookmarks & selection ── */
  const toggleBookmark = (key: string) => {
    setBookmarks((prev) => {
      const next = prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key];
      saveBookmarks(next);
      return next;
    });
  };

  const toggleSelect = (verse: Verse) => {
    if (!surahData) return;
    setSelection((prev) => {
      const exists = prev.some((s) => s.verse.key === verse.key);
      const next = exists
        ? prev.filter((s) => s.verse.key !== verse.key)
        : [...prev, verseToSelected(verse, surahData.surah)];
      persistSelection(next);
      return next;
    });
  };

  const removeSelection = (key: string) => {
    setSelection((prev) => {
      const next = prev.filter((s) => s.verse.key !== key);
      persistSelection(next);
      return next;
    });
  };

  const clearSelection = () => {
    setSelection([]);
    persistSelection([]);
  };

  const selectAllInSurah = () => {
    if (!surahData) return;
    const allSelected = surahData.verses.every((v) => selection.some((s) => s.verse.key === v.key));
    setSelection((prev) => {
      let next: SelectedVerse[];
      if (allSelected) {
        next = prev.filter((s) => s.verse.surah !== surahNo);
      } else {
        const others = prev.filter((s) => s.verse.surah !== surahNo);
        next = [...others, ...surahData.verses.map((v) => verseToSelected(v, surahData.surah))];
      }
      persistSelection(next);
      return next;
    });
  };

  /* ── offline downloads ── */
  const downloadSurah = async (n: number) => {
    try {
      const res = await fetch(`/data/surahs/surah-${n}.json`);
      const data = await res.json();
      await putSurahCache(n, data);
      if ('caches' in window) {
        const cache = await caches.open('tafsir-jalalayn-pwa-v1');
        await cache.put(`/data/surahs/surah-${n}.json`, new Response(JSON.stringify(data)));
      }
      setOfflineSurahs((prev) => {
        if (prev.includes(n)) return prev;
        const next = [...prev, n].sort((a, b) => a - b);
        saveOfflineSurahs(next);
        return next;
      });
      notify(`Surah ${n} saved for offline reading`);
    } catch {
      notify('Could not save this surah — you appear to be offline.');
    }
  };

  const downloadAll = async () => {
    setDownloadingAll(true);
    setDownloadProgress(0);
    const cache = 'caches' in window ? await caches.open('tafsir-jalalayn-pwa-v1') : null;
    const done: number[] = [];
    for (let n = 1; n <= 114; n++) {
      try {
        const res = await fetch(`/data/surahs/surah-${n}.json`);
        const data = await res.json();
        await putSurahCache(n, data);
        if (cache) await cache.put(`/data/surahs/surah-${n}.json`, new Response(JSON.stringify(data)));
        done.push(n);
      } catch {
        /* skip */
      }
      setDownloadProgress(Math.round((n / 114) * 100));
      if (n % 10 === 0) await new Promise((r) => setTimeout(r, 40));
    }
    setOfflineSurahs(done);
    saveOfflineSurahs(done);
    setDownloadingAll(false);
    notify(`All ${done.length} surahs cached — the entire Quran & Tafsir now works offline.`);
  };

  const clearTranslationCache = async () => {
    try {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const req = indexedDB.open('jalalayn-pwa');
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      if (db.objectStoreNames.contains('translations')) {
        const tx = db.transaction('translations', 'readwrite');
        tx.objectStore('translations').clear();
      }
      setCachedTranslations(0);
      setTranslations({});
      notify('Offline translation cache cleared');
    } catch {
      notify('Could not clear the cache.');
    }
  };

  const installApp = async () => {
    if (!installPrompt) {
      notify('Use your browser menu → “Install app” / “Add to Home Screen”.');
      return;
    }
    installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') notify('Installed — Tafsir al-Jalalayn is now on your device');
    setInstallPrompt(null);
  };

  const jumpToVerse = (surah: number, key: string) => {
    if (surah !== surahNo) {
      setSurahNo(surah);
      setTimeout(() => {
        document.getElementById(`verse-${key}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 900);
    } else {
      document.getElementById(`verse-${key}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const meta = surahData?.surah ?? surahs.find((s) => s.number === surahNo);
  const allInSurahSelected =
    Boolean(surahData) && surahData!.verses.every((v) => selection.some((s) => s.verse.key === v.key));

  const quickStats = useMemo(
    () => [
      { label: 'Surahs', value: '114' },
      { label: 'Verses', value: '6,236' },
      { label: 'Offline', value: `${offlineSurahs.length}` },
      { label: 'Selected', value: `${selection.length}` },
    ],
    [offlineSurahs.length, selection.length]
  );

  return (
    <div className="min-h-screen">
      <Header
        onOpenSidebar={() => setSidebarOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenSelection={() => setStudioOpen(true)}
        selectedCount={selection.length}
        keyConfigured={Boolean(settings.apiKey)}
        providerLabel={providerLabel}
      />

      <div className="mx-auto flex max-w-[1600px]">
        <Sidebar
          surahs={surahs}
          currentSurah={surahNo}
          onSelectSurah={(n) => setSurahNo(n)}
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          offlineSurahs={offlineSurahs}
          onDownloadSurah={downloadSurah}
          onDownloadAll={downloadAll}
          downloadingAll={downloadingAll}
          downloadProgress={downloadProgress}
          bookmarks={bookmarks}
          onJumpBookmark={(key) => {
            const [s] = key.split(':').map(Number);
            jumpToVerse(s, key);
            setSidebarOpen(false);
          }}
        />

        <main className="min-w-0 flex-1 px-3 pb-28 pt-4 sm:px-5 lg:pb-10">
          {/* ── surah hero ── */}
          <section className="relative overflow-hidden rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-emerald-900/50 via-[#052018] to-[#04140f] px-4 py-5 sm:px-6 sm:py-6">
            <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-gold-400/10 blur-3xl" />
            <div className="relative flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px] font-semibold uppercase tracking-wider">
                  <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-emerald-300 ring-1 ring-emerald-400/25">
                    Surah {meta?.number ?? surahNo}
                  </span>
                  <span className="text-emerald-400/60">
                    {meta?.revelationType === 'Meccan' ? 'Makki' : 'Madani'} · {meta?.ayahCount ?? '—'} verses
                  </span>
                  <span className="text-emerald-400/40">·</span>
                  <span className="text-emerald-400/60">Juz {meta?.juzStart ?? '—'} · Page {meta?.pageStart ?? '—'}</span>
                </div>
                <h2 className="mt-1.5 text-xl font-extrabold text-white sm:text-2xl">{meta?.nameEn}</h2>
                <p className="text-[12px] text-emerald-300/70">
                  {meta?.nameEnMeaning} · <span className="font-malayalam">{meta?.nameMl}</span>
                  {meta?.nameMlMeaning ? ` (${meta.nameMlMeaning})` : ''}
                </p>
                <p className="font-arabic mt-2 whitespace-nowrap text-2xl text-gold-300/90 sm:text-[28px]" dir="rtl">
                  {meta?.nameAr}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
                <button
                  onClick={() => translateAll()}
                  disabled={bulkRunning || !surahData}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3 py-2 text-[11.5px] font-semibold text-emerald-100 transition hover:bg-emerald-500/25 disabled:opacity-50 sm:flex-none"
                >
                  {bulkRunning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Languages className="h-3.5 w-3.5" />}
                  {bulkRunning ? `${bulkProgress.done}/${bulkProgress.total}` : 'Translate all'}
                </button>
                <button
                  onClick={() => downloadSurah(surahNo)}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-500/25 px-3 py-2 text-[11.5px] font-semibold text-emerald-200 transition hover:bg-emerald-500/10 sm:flex-none"
                >
                  {offlineSurahs.includes(surahNo) ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Download className="h-3.5 w-3.5" />}
                  {offlineSurahs.includes(surahNo) ? 'Saved' : 'Offline'}
                </button>
                <button
                  onClick={() => setSelectMode((v) => !v)}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-[11.5px] font-semibold transition sm:flex-none ${
                    selectMode
                      ? 'border-gold-400/50 bg-gold-400/15 text-gold-200'
                      : 'border-emerald-500/25 text-emerald-200 hover:bg-emerald-500/10'
                  }`}
                >
                  {selectMode ? <SquareCheck className="h-3.5 w-3.5" /> : <Square className="h-3.5 w-3.5" />}
                  Select
                </button>
              </div>
            </div>

            <div className="relative mt-4 grid grid-cols-4 gap-1.5 sm:max-w-md">
              {quickStats.map((s) => (
                <div key={s.label} className="rounded-xl border border-emerald-500/15 bg-emerald-950/40 px-2 py-1.5 text-center">
                  <p className="text-[13px] font-bold text-emerald-100">{s.value}</p>
                  <p className="text-[9px] uppercase tracking-wider text-emerald-500/60">{s.label}</p>
                </div>
              ))}
            </div>

            {selectMode && (
              <div className="relative mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-gold-400/25 bg-gold-400/[0.07] px-3 py-2">
                <Info className="h-3.5 w-3.5 shrink-0 text-gold-300" />
                <p className="text-[11px] text-gold-200/85">
                  Select mode is on — tick verses (here or in any other surah) to build your quiz.
                </p>
                <button
                  onClick={selectAllInSurah}
                  className="rounded-lg border border-gold-400/30 px-2 py-1 text-[10.5px] font-semibold text-gold-200 hover:bg-gold-400/15"
                >
                  {allInSurahSelected ? 'Unselect all in surah' : 'Select all in surah'}
                </button>
                <button
                  onClick={() => setStudioOpen(true)}
                  className="rounded-lg bg-gold-400 px-2 py-1 text-[10.5px] font-bold text-emerald-950 hover:bg-gold-300"
                >
                  Open quiz ({selection.length})
                </button>
              </div>
            )}
          </section>

          {/* ── install banner ── */}
          {installPrompt && (
            <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5">
              <DownloadCloud className="h-4 w-4 text-emerald-300" />
              <p className="text-[11.5px] font-medium text-emerald-100">
                Install this app for full offline Tafsir access on your device.
              </p>
              <button
                onClick={installApp}
                className="ml-auto rounded-lg bg-emerald-500 px-3 py-1.5 text-[11px] font-bold text-emerald-950 hover:bg-emerald-400"
              >
                Install
              </button>
            </div>
          )}

          {/* ── verse list ── */}
          <div className="mt-4 space-y-4">
            {loading && !surahData && (
              <>
                {[0, 1, 2].map((i) => (
                  <div key={i} className="rounded-2xl border border-emerald-500/10 bg-emerald-950/30 p-5">
                    <div className="skeleton mb-3 h-4 w-20 rounded" />
                    <div className="skeleton mb-2 h-7 w-3/4 rounded" />
                    <div className="skeleton mb-1.5 h-3 w-full rounded" />
                    <div className="skeleton h-3 w-5/6 rounded" />
                  </div>
                ))}
              </>
            )}

            {loadError && (
              <div className="flex flex-col items-center gap-2 rounded-2xl border border-rose-500/25 bg-rose-500/10 px-5 py-8 text-center">
                <TriangleAlert className="h-6 w-6 text-rose-300" />
                <p className="text-[13px] font-semibold text-rose-100">{loadError}</p>
                <button
                  onClick={() => setSurahNo((n) => n)}
                  className="mt-1 rounded-lg bg-rose-500/20 px-3 py-1.5 text-[11.5px] font-semibold text-rose-100"
                >
                  Retry
                </button>
              </div>
            )}

            {surahData?.verses.map((verse, i) => (
              <VerseCard
                key={verse.key}
                verse={verse}
                index={i}
                translation={translations[verse.key]}
                sourceLang={settings.sourceLang}
                onChangeSource={changeSourceLang}
                onTranslate={translateOne}
                bookmarked={bookmarks.includes(verse.key)}
                onToggleBookmark={toggleBookmark}
                selectMode={selectMode}
                selected={selection.some((s) => s.verse.key === verse.key)}
                onToggleSelect={toggleSelect}
              />
            ))}
          </div>

          {/* ── surah navigation footer ── */}
          {surahData && (
            <div className="mt-6 flex items-center gap-2">
              <button
                onClick={() => setSurahNo((n) => Math.max(1, n - 1))}
                disabled={surahNo === 1}
                className="flex items-center gap-1.5 rounded-xl border border-emerald-500/25 px-3.5 py-2.5 text-[12px] font-semibold text-emerald-200 transition hover:bg-emerald-500/10 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" /> Previous surah
              </button>
              <button
                onClick={() => setSurahNo((n) => Math.min(114, n + 1))}
                disabled={surahNo === 114}
                className="ml-auto flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-[12px] font-bold text-emerald-950 transition hover:bg-emerald-400 disabled:opacity-40"
              >
                Next surah <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}

          <footer className="mt-8 border-t border-emerald-500/10 pt-4 text-center">
            <p className="text-[10.5px] leading-relaxed text-emerald-500/45">
              Tafsir al-Jalalayn by Imams Jalal al-Din al-Mahalli & Jalal al-Din al-Suyuti · Arabic & English text ·
              AI-generated Malayalam translation for study purposes.
            </p>
            <p className="ml-text mt-1 text-[10px] text-emerald-500/35">
              പഠനാവശ്യത്തിനുള്ള മലയാളം വിവർത്തനം · അധ്യാപകരുമായി ചർച്ച ചെയ്ത് പഠിക്കുക
            </p>
          </footer>
        </main>
      </div>

      {/* ── mobile bottom nav ── */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-4 border-t border-emerald-500/20 bg-[#04140f]/95 backdrop-blur-lg lg:hidden">
        {[
          { icon: Menu, label: 'Surahs', action: () => setSidebarOpen(true), active: false },
          { icon: Search, label: 'Search', action: () => setSearchOpen(true), active: false },
          {
            icon: selectMode ? SquareCheck : ListChecks,
            label: selectMode ? 'Selecting' : 'Select',
            action: () => setSelectMode((v) => !v),
            active: selectMode,
          },
          {
            icon: Sparkles,
            label: `Quiz${selection.length ? ` (${selection.length})` : ''}`,
            action: () => setStudioOpen(true),
            active: false,
          },
        ].map((item) => (
          <button
            key={item.label}
            onClick={item.action}
            className={`flex flex-col items-center gap-0.5 py-2.5 text-[9.5px] font-semibold transition ${
              item.active ? 'text-gold-300' : 'text-emerald-400/70 hover:text-emerald-100'
            }`}
          >
            <item.icon className="h-4.5 w-4.5" />
            {item.label}
          </button>
        ))}
      </nav>

      {/* ── scroll to top ── */}
      {showTopBtn && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-20 right-4 z-40 grid h-10 w-10 place-items-center rounded-full border border-emerald-400/30 bg-emerald-600 text-white shadow-lg lg:bottom-6"
          aria-label="Back to top"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      )}

      {/* ── toast ── */}
      {toast && (
        <div className="fixed bottom-24 left-1/2 z-[70] -translate-x-1/2 animate-fade-up rounded-xl border border-emerald-400/30 bg-emerald-900/95 px-4 py-2.5 text-[11.5px] font-medium text-emerald-50 shadow-xl lg:bottom-6">
          {toast}
        </div>
      )}

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onSave={updateSettings}
        onClearCache={clearTranslationCache}
        cachedTranslations={cachedTranslations}
      />
      <QuizStudio
        open={studioOpen}
        onClose={() => setStudioOpen(false)}
        selection={selection}
        onRemove={removeSelection}
        onClear={clearSelection}
        settings={settings}
        onOpenSettings={() => {
          setStudioOpen(false);
          setSettingsOpen(true);
        }}
      />
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} onJump={jumpToVerse} />
    </div>
  );
}
