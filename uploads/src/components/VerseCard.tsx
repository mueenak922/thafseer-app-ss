import { useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Bot,
  Check,
  ChevronDown,
  Copy,
  Languages,
  Loader2,
  RefreshCw,
  Sparkles,
  Square,
  SquareCheck,
  TriangleAlert,
} from 'lucide-react';
import type { AiTranslation, SourceLang, Verse } from '../types';
import { highlight, toArabicDigits } from '../lib/storage';

export interface TranslationState {
  loading: boolean;
  data: AiTranslation | null;
  error: string | null;
}

interface Props {
  verse: Verse;
  translation: TranslationState | undefined;
  sourceLang: SourceLang;
  onChangeSource: (lang: SourceLang) => void;
  onTranslate: (verse: Verse, lang: SourceLang, force?: boolean) => void;
  bookmarked: boolean;
  onToggleBookmark: (key: string) => void;
  selectMode: boolean;
  selected: boolean;
  onToggleSelect: (verse: Verse) => void;
  highlightQuery?: string;
  index: number;
}

const SOURCE_LABELS: { id: SourceLang; label: string; short: string }[] = [
  { id: 'ar', label: 'From Arabic', short: 'العربية' },
  { id: 'en', label: 'From English', short: 'English' },
  { id: 'both', label: 'Both sources', short: 'Both' },
];

function HtmlTafsir({ html, plain }: { html: string; plain: string }) {
  const safe = /<\/?[a-z][\s\S]*>/i.test(html);
  if (!safe) return <p className="arabic-tafsir text-emerald-50/90">{plain}</p>;
  return (
    <div
      className="arabic-tafsir text-emerald-50/90 [&_span.qpc-hafs]:font-arabic [&_span.qpc-hafs]:text-gold-300/90 [&_div.ar]:mb-2"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

export default function VerseCard({
  verse,
  translation,
  sourceLang,
  onChangeSource,
  onTranslate,
  bookmarked,
  onToggleBookmark,
  selectMode,
  selected,
  onToggleSelect,
  highlightQuery = '',
  index,
}: Props) {
  const [showReference, setShowReference] = useState(false);
  const [copied, setCopied] = useState(false);

  const state = translation ?? { loading: false, data: null, error: null };

  const copyAll = async () => {
    const parts = [
      `${verse.key} — ${verse.arabicVerse}`,
      `\n[Arabic Tafsir al-Jalalayn]\n${verse.arabicTafsirPlain}`,
      `\n[English Tafsir al-Jalalayn]\n${verse.englishTafsir}`,
    ];
    if (state.data) {
      parts.push(`\n[Malayalam AI Translation]\n${state.data.malayalamTafsir}`);
    }
    try {
      await navigator.clipboard.writeText(parts.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked */
    }
  };

  return (
    <article
      id={`verse-${verse.key}`}
      className={`tafsir-card animate-fade-up scroll-mt-24 overflow-hidden rounded-2xl border bg-[#05170f]/80 shadow-xl shadow-black/30 ${
        selected ? 'border-gold-400/50 ring-1 ring-gold-400/25' : 'border-emerald-500/15'
      }`}
      style={{ animationDelay: `${Math.min(index * 30, 240)}ms` }}
    >
      {/* ── card header ── */}
      <div className="flex flex-wrap items-center gap-2 border-b border-emerald-500/10 bg-emerald-950/40 px-4 py-2.5">
        <span className="rounded-lg bg-emerald-500/15 px-2 py-1 text-[11px] font-bold tracking-wide text-emerald-200 ring-1 ring-emerald-400/25">
          {verse.key}
        </span>
        <span className="text-[10.5px] font-medium uppercase tracking-wider text-emerald-400/60">
          Ayah {verse.ayah} · Juz {verse.juz} · Page {verse.page}
        </span>
        <span className="font-arabic rounded-md bg-emerald-900/40 px-2 py-0.5 text-sm text-gold-400/70">
          {toArabicDigits(verse.ayah)}
        </span>

        <div className="ml-auto flex items-center gap-1">
          {selectMode && (
            <button
              onClick={() => onToggleSelect(verse)}
              className={`flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition ${
                selected
                  ? 'bg-gold-400/20 text-gold-300 ring-1 ring-gold-400/40'
                  : 'text-emerald-300/70 hover:bg-emerald-500/10 hover:text-emerald-100'
              }`}
            >
              {selected ? <SquareCheck className="h-3.5 w-3.5" /> : <Square className="h-3.5 w-3.5" />}
              {selected ? 'Selected' : 'Select'}
            </button>
          )}
          <button
            onClick={copyAll}
            className="grid h-7 w-7 place-items-center rounded-lg text-emerald-400/60 transition hover:bg-emerald-500/10 hover:text-emerald-100"
            title="Copy verse & tafsir"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
          <button
            onClick={() => onToggleBookmark(verse.key)}
            className="grid h-7 w-7 place-items-center rounded-lg text-emerald-400/60 transition hover:bg-emerald-500/10 hover:text-gold-300"
            title={bookmarked ? 'Remove bookmark' : 'Bookmark this verse'}
          >
            {bookmarked ? <BookmarkCheck className="h-4 w-4 text-gold-400" /> : <Bookmark className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* ── STEP 1 · ARABIC VERSE + TAFSIR ── */}
      <section className="border-b border-emerald-500/10 px-4 py-5 sm:px-6">
        <div className="mb-3 flex items-center gap-2">
          <span className="grid h-5 w-5 place-items-center rounded-md bg-emerald-500/20 text-[10px] font-bold text-emerald-300">
            1
          </span>
          <span className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-emerald-400/70">
            Arabic · الآية والتفسير
          </span>
        </div>

        <p className="arabic-verse rounded-xl bg-emerald-950/50 px-4 py-4 text-center text-emerald-50 ring-1 ring-emerald-500/10">
          {verse.arabicVerse}
        </p>

        <div className="mt-4 rounded-xl border border-gold-500/15 bg-gold-500/[0.04] px-4 py-3">
          <div className="mb-2 flex items-center gap-2">
            <span className="font-arabic text-[15px] font-bold text-gold-400/90">تفسير الجلالين</span>
            <span className="text-[10px] uppercase tracking-wider text-gold-500/60">Arabic Tafsir</span>
          </div>
          <HtmlTafsir html={verse.arabicTafsirHtml} plain={verse.arabicTafsirPlain} />
        </div>
      </section>

      {/* ── STEP 2 · ENGLISH VERSE + TAFSIR ── */}
      <section className="border-b border-emerald-500/10 px-4 py-5 sm:px-6">
        <div className="mb-3 flex items-center gap-2">
          <span className="grid h-5 w-5 place-items-center rounded-md bg-emerald-500/20 text-[10px] font-bold text-emerald-300">
            2
          </span>
          <span className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-emerald-400/70">
            English · Verse & Tafsir
          </span>
        </div>

        <p
          className="rounded-xl bg-blue-500/[0.05] px-4 py-3 text-[14.5px] leading-relaxed text-slate-100/90 ring-1 ring-blue-400/15"
          dangerouslySetInnerHTML={{
            __html: highlight(
              verse.englishTafsir.length > 900 ? verse.englishTafsir.slice(0, 900) + '…' : verse.englishTafsir,
              highlightQuery
            ),
          }}
        />
        {verse.englishTafsir.length > 900 && (
          <details className="group mt-2">
            <summary className="cursor-pointer list-none text-[11.5px] font-semibold text-emerald-400/80 hover:text-emerald-200">
              <ChevronDown className="mr-1 inline h-3.5 w-3.5 transition group-open:rotate-180" />
              Read full English tafsir
            </summary>
            <p className="mt-2 rounded-xl bg-blue-500/[0.04] px-4 py-3 text-[14px] leading-relaxed text-slate-200/85">
              {verse.englishTafsir.slice(900)}
            </p>
          </details>
        )}
      </section>

      {/* ── STEP 3 · TRANSLATE BUTTON + SOURCE SELECTOR ── */}
      <section className="border-b border-emerald-500/10 bg-emerald-950/25 px-4 py-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <span className="grid h-5 w-5 place-items-center rounded-md bg-gold-400/20 text-[10px] font-bold text-gold-300">
              3
            </span>
            <span className="text-[11px] font-bold tracking-wide text-gold-300/90">
              TRANSLATE TO <span className="font-malayalam text-[12.5px]">മലയാളം</span>
            </span>
          </div>

          <div className="ml-auto flex items-center gap-1 rounded-xl border border-emerald-500/20 bg-emerald-950/60 p-0.5">
            {SOURCE_LABELS.map((s) => (
              <button
                key={s.id}
                onClick={() => onChangeSource(s.id)}
                className={`rounded-lg px-2.5 py-1.5 text-[10.5px] font-semibold transition ${
                  sourceLang === s.id
                    ? 'bg-emerald-500/25 text-emerald-100 shadow-inner'
                    : 'text-emerald-400/60 hover:text-emerald-200'
                }`}
                title={s.label}
              >
                {s.short}
              </button>
            ))}
          </div>

          <button
            onClick={() => onTranslate(verse, sourceLang, Boolean(state.data))}
            disabled={state.loading}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-2 text-[12.5px] font-bold text-white shadow-lg shadow-emerald-900/50 transition hover:from-emerald-400 hover:to-teal-500 disabled:from-emerald-800 disabled:to-teal-900 disabled:text-emerald-300/60"
          >
            {state.loading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Translating…
              </>
            ) : state.data ? (
              <>
                <RefreshCw className="h-3.5 w-3.5" /> Re-translate
              </>
            ) : (
              <>
                <Languages className="h-3.5 w-3.5" /> Translate
              </>
            )}
          </button>
        </div>

        {!state.data && !state.loading && (
          <p className="mt-2.5 text-[11px] leading-relaxed text-emerald-400/55">
            Generates an AI Malayalam translation of the Tafsir al-Jalalayn commentary for this verse from{' '}
            {sourceLang === 'ar' ? 'the Arabic original' : sourceLang === 'en' ? 'the English translation' : 'both the Arabic original and the English translation'}.
            Results are cached on your device for offline reading.
          </p>
        )}
      </section>

      {/* ── STEP 4 · AI MALAYALAM OUTPUT ── */}
      <section className="px-4 py-5 sm:px-6">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="grid h-5 w-5 place-items-center rounded-md bg-emerald-500/20 text-[10px] font-bold text-emerald-300">
            4
          </span>
          <span className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-emerald-400/70">
            AI Malayalam Translation
          </span>
          {state.data && (
            <span className="ml-auto hidden items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[9.5px] font-medium text-emerald-300/80 ring-1 ring-emerald-400/20 sm:flex">
              <Bot className="h-2.5 w-2.5" /> {state.data.modelUsed}
            </span>
          )}
        </div>

        {state.loading && (
          <div className="space-y-2">
            <div className="skeleton h-5 w-2/5 rounded" />
            <div className="skeleton h-3 w-full rounded" />
            <div className="skeleton h-3 w-11/12 rounded" />
            <div className="skeleton h-3 w-4/5 rounded" />
          </div>
        )}

        {state.error && !state.loading && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3.5 py-3 text-[12px] text-rose-200">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">Translation failed</p>
              <p className="mt-0.5 text-rose-200/80">{state.error}</p>
              <button
                onClick={() => onTranslate(verse, sourceLang, true)}
                className="mt-2 rounded-lg bg-rose-500/20 px-2.5 py-1 text-[11px] font-semibold text-rose-100"
              >
                Try again
              </button>
            </div>
          </div>
        )}

        {!state.loading && !state.error && state.data && (
          <div className="space-y-3">
            <div className="rounded-xl border border-emerald-400/25 bg-gradient-to-br from-emerald-500/10 to-teal-600/[0.06] px-4 py-3.5">
              <p className="mb-1.5 text-[10.5px] font-bold tracking-wide text-emerald-400/80">
                <span className="font-malayalam text-[12px]">മലയാളം പരിഭാഷ</span> · ആയത്ത്
              </p>
              <p className="ml-text text-[16px] font-semibold text-emerald-50">{state.data.malayalamVerse}</p>
            </div>

            <div className="rounded-xl border border-emerald-500/15 bg-emerald-950/40 px-4 py-3.5">
              <p className="mb-1.5 text-[10.5px] font-bold tracking-wide text-emerald-400/80">
                <span className="font-malayalam text-[12px]">മലയാളം തഫ്സീർ വിവർത്തനം</span> · {state.data.sourceUsed}
              </p>
              <p className="ml-text whitespace-pre-line text-[14.5px] text-emerald-50/90">{state.data.malayalamTafsir}</p>
            </div>

            {state.data.keyInsightsMl?.length > 0 && (
              <div className="rounded-xl border border-gold-500/20 bg-gold-500/[0.05] px-4 py-3">
                <p className="mb-2 flex items-center gap-1.5 text-[10.5px] font-bold tracking-wide text-gold-300/85">
                  <Sparkles className="h-3 w-3" />
                  <span className="font-malayalam text-[12.5px]">പഠന സൂചനകൾ</span>
                </p>
                <ul className="ml-text space-y-1.5 text-[13px] text-emerald-50/85">
                  {state.data.keyInsightsMl.map((insight, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-gold-400" />
                      <span>{insight}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <p className="text-[10px] text-emerald-500/45">
              {state.data.sourceUsed} · {new Date(state.data.translatedAt).toLocaleString()} · cached offline
            </p>
          </div>
        )}

        {!state.loading && !state.error && !state.data && (
          <div className="rounded-xl border border-dashed border-emerald-500/20 bg-emerald-950/20 px-4 py-5 text-center">
            <Languages className="mx-auto mb-2 h-5 w-5 text-emerald-500/40" />
            <p className="ml-text text-[13px] text-emerald-400/70">
              മലയാളം വിവർത്തനം ഇവിടെ ദൃശ്യമാകും
            </p>
            <p className="mt-0.5 text-[11px] text-emerald-500/45">
              Tap <span className="font-semibold text-emerald-300/80">Translate</span> above to generate the Malayalam
              Tafsir translation.
            </p>
          </div>
        )}

        {/* reference Malayalam material */}
        {(verse.malayalamVerseRef || verse.malayalamTafsirNotes) && (
          <div className="mt-3">
            <button
              onClick={() => setShowReference((v) => !v)}
              className="flex w-full items-center justify-between rounded-xl border border-emerald-500/15 bg-emerald-950/30 px-3.5 py-2 text-[11.5px] font-semibold text-emerald-300/80 transition hover:border-emerald-400/30 hover:text-emerald-100"
            >
              <span className="ml-text">അവലംബ മലയാളം പരിഭാഷ & തഫ്സീർ കുറിപ്പുകൾ</span>
              <ChevronDown className={`h-3.5 w-3.5 transition ${showReference ? 'rotate-180' : ''}`} />
            </button>
            {showReference && (
              <div className="mt-2 space-y-2 rounded-xl border border-emerald-500/10 bg-emerald-950/20 px-3.5 py-3">
                <p className="ml-text text-[13.5px] text-emerald-50/85">
                  <span className="font-malayalam text-[11.5px] font-bold tracking-wide text-emerald-400/75">
                    അബ്ദുൽ ഹമീദ് & പരപ്പൂർ:{' '}
                  </span>
                  {verse.malayalamVerseRef}
                </p>
                {verse.malayalamKarakunnu && verse.malayalamKarakunnu !== verse.malayalamVerseRef && (
                  <p className="ml-text text-[13px] text-emerald-100/70">
                    <span className="font-malayalam text-[11.5px] font-bold tracking-wide text-emerald-400/75">
                      കാരകുന്ന് & എളയാവൂർ:{' '}
                    </span>
                    {verse.malayalamKarakunnu}
                  </p>
                )}
                {verse.malayalamTafsirNotes && (
                  <p className="ml-text rounded-lg bg-emerald-500/[0.06] px-3 py-2 text-[12.5px] leading-relaxed text-emerald-100/70">
                    <span className="font-malayalam text-[11.5px] font-bold tracking-wide text-gold-400/80">
                      തഫ്സീർ കുറിപ്പ്:{' '}
                    </span>
                    {verse.malayalamTafsirNotes.replace(/^\d+\s*/, '')}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </section>
    </article>
  );
}
