import { useEffect, useRef, useState } from 'react';
import { Loader2, Search, X } from 'lucide-react';
import { snippet } from '../lib/storage';

interface Hit {
  key: string;
  arabicVerse: string;
  englishTafsir: string;
  malayalamVerseRef: string;
  arabicTafsirPlain: string;
  surahNameEn: string;
  surahNameAr: string;
  surahNameMl: string;
  surah: number;
}

interface Props {
  open: boolean;
  onClose: () => void;
  onJump: (surah: number, ayahKey: string) => void;
}

const SUGGESTIONS = ['1:1', 'Ayat al-Kursi', 'mercy', 'paradise', 'ദൈവം', '2:255', 'patience', 'guidance'];

export default function SearchOverlay({ open, onClose, onJump }: Props) {
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<Hit[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQ('');
      setHits([]);
      setSearched(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (timer.current) window.clearTimeout(timer.current);
    const term = q.trim();
    if (term.length < 2) {
      setHits([]);
      setSearched(false);
      return;
    }
    timer.current = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(term)}&limit=40`);
        const data = await res.json();
        setHits(data.results || []);
        setSearched(true);
      } catch {
        setHits([]);
        setSearched(true);
      } finally {
        setLoading(false);
      }
    }, 320);
  }, [q, open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] bg-black/75 p-3 backdrop-blur-sm sm:p-6" onClick={onClose}>
      <div
        className="mx-auto flex max-h-full w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-emerald-500/20 bg-[#04150f] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-emerald-500/15 px-4 py-3">
          <Search className="h-4 w-4 text-emerald-400/60" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search Arabic, English, or Malayalam — or jump to 2:255…"
            className="min-w-0 flex-1 bg-transparent py-1 text-[13.5px] text-emerald-50 placeholder:text-emerald-500/40 focus:outline-none"
          />
          {loading && <Loader2 className="h-4 w-4 animate-spin text-emerald-400/60" />}
          <button onClick={onClose} className="text-emerald-400/60 hover:text-white">
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="overflow-y-auto px-3 py-3">
          {!searched && (
            <div>
              <p className="mb-2 px-1 text-[10.5px] font-bold uppercase tracking-wider text-emerald-500/50">
                Try searching
              </p>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => setQ(s)}
                    className="rounded-lg border border-emerald-500/20 bg-emerald-950/50 px-2.5 py-1.5 text-[11.5px] text-emerald-200/80 hover:border-emerald-400/40 hover:text-white"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {searched && hits.length === 0 && (
            <p className="px-3 py-10 text-center text-[12.5px] text-emerald-400/60">
              No verses matched “{q}”. Try a shorter keyword or a verse key such as 2:255.
            </p>
          )}

          <div className="space-y-1.5">
            {hits.map((h) => {
              const en = snippet(h.englishTafsir, q, 90);
              return (
                <button
                  key={h.key}
                  onClick={() => {
                    onJump(h.surah, h.key);
                    onClose();
                  }}
                  className="w-full rounded-xl border border-emerald-500/12 bg-emerald-950/40 px-3 py-2.5 text-left transition hover:border-emerald-400/35 hover:bg-emerald-500/10"
                >
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                      {h.key}
                    </span>
                    <span className="text-[11px] font-semibold text-emerald-100/80">{h.surahNameEn}</span>
                    <span className="font-arabic text-[12px] text-gold-400/70">{h.surahNameAr.replace('سُورَةُ ', '')}</span>
                    <span className="ml-auto truncate text-[10px] text-emerald-500/50">{h.surahNameMl}</span>
                  </div>
                  <p className="font-arabic mt-1 line-clamp-1 text-[15px] text-emerald-50/85" dir="rtl">
                    {h.arabicVerse}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-relaxed text-emerald-200/60">{en}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
