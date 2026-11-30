import { useMemo, useState } from 'react';
import { Bookmark, ChevronRight, Download, HardDriveDownload, Search, X } from 'lucide-react';
import type { SurahMeta } from '../types';

interface Props {
  surahs: SurahMeta[];
  currentSurah: number;
  onSelectSurah: (n: number) => void;
  open: boolean;
  onClose: () => void;
  offlineSurahs: number[];
  onDownloadSurah: (n: number) => void;
  onDownloadAll: () => void;
  downloadingAll: boolean;
  downloadProgress: number;
  bookmarks: string[];
  onJumpBookmark: (key: string) => void;
}

export default function Sidebar({
  surahs,
  currentSurah,
  onSelectSurah,
  open,
  onClose,
  offlineSurahs,
  onDownloadSurah,
  onDownloadAll,
  downloadingAll,
  downloadProgress,
  bookmarks,
  onJumpBookmark,
}: Props) {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'all' | 'offline' | 'bookmarks'>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = surahs;
    if (tab === 'offline') list = list.filter((s) => offlineSurahs.includes(s.number));
    return list.filter(
      (s) =>
        !q ||
        s.nameEn.toLowerCase().includes(q) ||
        s.nameEnMeaning.toLowerCase().includes(q) ||
        s.nameAr.includes(query.trim()) ||
        s.nameMl.includes(query.trim()) ||
        String(s.number) === q
    );
  }, [surahs, query, tab, offlineSurahs]);

  return (
    <>
      {open && <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden" onClick={onClose} />}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[86vw] max-w-[340px] flex-col border-r border-emerald-500/15 bg-[#04140f] transition-transform duration-300 lg:sticky lg:top-16 lg:z-0 lg:h-[calc(100vh-4rem)] lg:w-[340px] lg:max-w-none lg:translate-x-0 lg:bg-transparent ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-emerald-500/10 px-4 py-3 lg:hidden">
          <span className="text-sm font-bold text-white">Surah Index</span>
          <button onClick={onClose} className="text-emerald-300/70 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-3 pt-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-400/50" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find surah (name / number)…"
              className="w-full rounded-xl border border-emerald-500/20 bg-emerald-950/50 py-2.5 pl-9 pr-3 text-[13px] text-emerald-50 placeholder:text-emerald-400/40 focus:border-emerald-400/50 focus:outline-none"
            />
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1 rounded-xl border border-emerald-500/15 bg-emerald-950/40 p-1">
            {(
              [
                ['all', `All · 114`],
                ['offline', `Offline · ${offlineSurahs.length}`],
                ['bookmarks', `Saved · ${bookmarks.length}`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`rounded-lg py-1.5 text-[11px] font-semibold transition ${
                  tab === id ? 'bg-emerald-500/20 text-emerald-200' : 'text-emerald-400/60 hover:text-emerald-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-2 flex-1 overflow-y-auto px-2 pb-3">
          {tab === 'bookmarks' ? (
            <div className="space-y-1 p-1">
              {bookmarks.length === 0 && (
                <p className="px-3 py-6 text-center text-xs text-emerald-400/50">
                  No bookmarks yet. Tap the bookmark icon on any verse card.
                </p>
              )}
              {bookmarks.map((key) => (
                <button
                  key={key}
                  onClick={() => onJumpBookmark(key)}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] text-emerald-100/85 transition hover:bg-emerald-500/10"
                >
                  <Bookmark className="h-3.5 w-3.5 text-gold-400" />
                  Verse {key}
                  <ChevronRight className="ml-auto h-3.5 w-3.5 text-emerald-500/50" />
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-0.5">
              {filtered.map((s) => {
                const active = s.number === currentSurah;
                const downloaded = offlineSurahs.includes(s.number);
                return (
                  <button
                    key={s.number}
                    onClick={() => {
                      onSelectSurah(s.number);
                      onClose();
                    }}
                    className={`group flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition ${
                      active ? 'bg-emerald-500/15 ring-1 ring-emerald-400/25' : 'hover:bg-emerald-500/8'
                    }`}
                  >
                    <span
                      className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[11px] font-bold ${
                        active
                          ? 'bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-400/40'
                          : 'bg-emerald-950/60 text-emerald-400/70 ring-1 ring-emerald-500/15'
                      }`}
                    >
                      {s.number}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate text-[13px] font-semibold text-emerald-50">{s.nameEn}</span>
                        {downloaded && <Download className="h-3 w-3 shrink-0 text-emerald-400" />}
                      </span>
                      <span className="mt-0.5 flex items-center gap-1.5 whitespace-nowrap text-[10.5px] text-emerald-400/60">
                        <span className="font-malayalam truncate text-[11px]">{s.nameMl}</span>
                        <span className="text-emerald-600/60">•</span>
                        <span>{s.ayahCount}</span>
                        <span className="text-emerald-600/60">•</span>
                        <span>{s.revelationType === 'Meccan' ? 'Makki' : 'Madani'}</span>
                      </span>
                    </span>
                    <span className="font-arabic shrink-0 text-[15px] text-gold-400/80">{s.nameAr.replace('سُورَةُ ', '')}</span>
                    {!downloaded && (
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          onDownloadSurah(s.number);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.stopPropagation();
                            onDownloadSurah(s.number);
                          }
                        }}
                        className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-emerald-500/40 opacity-0 transition hover:bg-emerald-500/15 hover:text-emerald-200 group-hover:opacity-100"
                        title="Save this surah for offline use"
                      >
                        <HardDriveDownload className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="border-t border-emerald-500/10 p-3">
          <button
            onClick={onDownloadAll}
            disabled={downloadingAll}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-600/15 py-2.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-600/25 disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5" />
            {downloadingAll ? `Caching all 114 surahs… ${downloadProgress}%` : 'Download all for offline use'}
          </button>
          <p className="mt-2 text-center text-[10px] leading-relaxed text-emerald-500/50">
            114 surahs · 6,236 verses · Service Worker + IndexedDB cache
          </p>
        </div>
      </aside>
    </>
  );
}
