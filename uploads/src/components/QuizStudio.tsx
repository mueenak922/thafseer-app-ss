import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bot,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleHelp,
  Loader2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
  TriangleAlert,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import { postJson } from '../lib/api';
import type { AppSettings, QuizQuestion, QuizResult, SelectedVerse } from '../types';

interface Props {
  open: boolean;
  onClose: () => void;
  selection: SelectedVerse[];
  onRemove: (key: string) => void;
  onClear: () => void;
  settings: AppSettings;
  onOpenSettings: () => void;
}

type Phase = 'build' | 'generating' | 'play' | 'results';
type QuizLang = 'bilingual' | 'en' | 'ml';
type Difficulty = 'beginner' | 'intermediate' | 'advanced';

export default function QuizStudio({ open, onClose, selection, onRemove, onClear, settings, onOpenSettings }: Props) {
  const [phase, setPhase] = useState<Phase>('build');
  const [count, setCount] = useState(5);
  const [lang, setLang] = useState<QuizLang>('bilingual');
  const [difficulty, setDifficulty] = useState<Difficulty>('intermediate');
  const [quiz, setQuiz] = useState<QuizResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [revealed, setRevealed] = useState<boolean[]>([]);

  useEffect(() => {
    if (!open) {
      setPhase((p) => (p === 'generating' ? 'build' : p));
    }
  }, [open]);

  useEffect(() => {
    setCount((c) => Math.max(1, Math.min(c, 15)));
  }, [selection.length]);

  const score = useMemo(
    () => (quiz ? quiz.questions.reduce((acc, q, i) => acc + (answers[i] === q.correctIndex ? 1 : 0), 0) : 0),
    [quiz, answers]
  );

  if (!open) return null;

  const maxQuestions = 15;

  const generate = async () => {
    if (selection.length === 0) return;
    setPhase('generating');
    setError(null);
    try {
      const data = await postJson('/api/quiz', {
        apiKey: settings.apiKey,
        provider: settings.provider,
        model: settings.model,
        quizLang: lang,
        difficulty,
        questionCount: count,
        verses: selection.map((s) => s.verse),
      });
      if (!Array.isArray(data.questions) || data.questions.length === 0) {
        throw new Error('The quiz engine returned no questions. Please try again.');
      }
      setQuiz(data as QuizResult);
      setAnswers(new Array(data.questions.length).fill(null));
      setRevealed(new Array(data.questions.length).fill(false));
      setIndex(0);
      setPhase('play');
    } catch (err) {
      setError((err as Error).message);
      setPhase('build');
    }
  };

  const choose = (optionIndex: number) => {
    if (revealed[index]) return;
    const nextAnswers = [...answers];
    nextAnswers[index] = optionIndex;
    setAnswers(nextAnswers);
    const nextRevealed = [...revealed];
    nextRevealed[index] = true;
    setRevealed(nextRevealed);
  };

  const restart = () => {
    if (!quiz) return;
    setAnswers(new Array(quiz.questions.length).fill(null));
    setRevealed(new Array(quiz.questions.length).fill(false));
    setIndex(0);
    setPhase('play');
  };

  const q: QuizQuestion | undefined = quiz?.questions[index];

  return (
    <div className="fixed inset-0 z-[55] flex items-stretch justify-end bg-black/70 backdrop-blur-sm">
      <div className="flex h-full w-full flex-col border-l border-emerald-500/20 bg-[#04150f] shadow-2xl sm:max-w-2xl">
        {/* header */}
        <div className="flex items-center gap-2 border-b border-emerald-500/15 px-4 py-3.5">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-gold-400/15 text-gold-300 ring-1 ring-gold-400/25">
            <CircleHelp className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white">Quiz Studio</h2>
            <p className="ml-text text-[11px] text-emerald-400/60">
              തിരഞ്ഞെടുത്ത വചനങ്ങളിൽ നിന്ന് ക്വിസ്
            </p>
          </div>
          <button onClick={onClose} className="ml-auto text-emerald-400/60 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* BUILD */}
        {phase === 'build' && (
          <>
            <div className="flex-1 overflow-y-auto px-4 py-4">
              {selection.length === 0 ? (
                <div className="mt-16 text-center">
                  <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-emerald-500/10 ring-1 ring-emerald-400/20">
                    <CircleHelp className="h-6 w-6 text-emerald-400/60" />
                  </div>
                  <p className="text-[13.5px] font-semibold text-emerald-100">No verses selected yet</p>
                  <p className="mx-auto mt-1 max-w-xs text-[11.5px] leading-relaxed text-emerald-400/60">
                    Enable <span className="font-semibold text-emerald-300">Select</span> mode (the checklist icon above
                    the verses) and tick any verses — across any surah — to build a custom quiz.
                  </p>
                </div>
              ) : (
                <>
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-400/70">
                      Selected verses · {selection.length}
                    </p>
                    <button
                      onClick={onClear}
                      className="flex items-center gap-1 text-[10.5px] font-semibold text-rose-300/80 hover:text-rose-200"
                    >
                      <Trash2 className="h-3 w-3" /> Clear all
                    </button>
                  </div>

                  <div className="mb-5 space-y-1.5">
                    {selection.map((s) => (
                      <div
                        key={s.verse.key}
                        className="flex items-center gap-2 rounded-xl border border-emerald-500/15 bg-emerald-950/40 px-3 py-2"
                      >
                        <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                          {s.verse.key}
                        </span>
                        <span className="font-arabic truncate text-[13px] text-emerald-100/80" dir="rtl">
                          {s.verse.arabicVerse}
                        </span>
                        <span className="ml-auto hidden shrink-0 text-[10px] text-emerald-400/50 sm:block">{s.surahEn}</span>
                        <button
                          onClick={() => onRemove(s.verse.key)}
                          className="shrink-0 text-emerald-500/50 hover:text-rose-300"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-4 rounded-2xl border border-emerald-500/15 bg-emerald-950/30 p-4">
                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <label className="text-[11px] font-bold uppercase tracking-wider text-emerald-400/70">
                          Number of questions
                        </label>
                        <span className="text-[11px] font-bold text-gold-300">{count}</span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={maxQuestions}
                        value={count}
                        onChange={(e) => setCount(Number(e.target.value))}
                        className="w-full accent-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-emerald-400/70">
                        Language
                      </label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            ['bilingual', 'Bilingual'],
                            ['en', 'English'],
                            ['ml', 'മലയാളം'],
                          ] as [QuizLang, string][]
                        ).map(([id, label]) => (
                          <button
                            key={id}
                            onClick={() => setLang(id)}
                            className={`rounded-lg border py-2 text-[11px] font-semibold transition ${
                              lang === id
                                ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-100'
                                : 'border-emerald-500/15 text-emerald-400/70 hover:border-emerald-400/30'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-emerald-400/70">
                        Difficulty
                      </label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            ['beginner', 'Beginner'],
                            ['intermediate', 'Intermediate'],
                            ['advanced', 'Advanced'],
                          ] as [Difficulty, string][]
                        ).map(([id, label]) => (
                          <button
                            key={id}
                            onClick={() => setDifficulty(id)}
                            className={`rounded-lg border py-2 text-[11px] font-semibold transition ${
                              difficulty === id
                                ? 'border-gold-400/50 bg-gold-400/15 text-gold-200'
                                : 'border-emerald-500/15 text-emerald-400/70 hover:border-emerald-400/30'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <p className="flex items-start gap-1.5 text-[10.5px] leading-relaxed text-emerald-500/55">
                      <Bot className="mt-0.5 h-3 w-3 shrink-0" />
                      {settings.apiKey
                        ? 'Questions will be generated with your API key using Tafsir al-Jalalayn commentaries.'
                        : 'Using the built-in quiz engine. Add an API key in settings for richer AI-authored questions.'}
                      {!settings.apiKey && (
                        <button onClick={onOpenSettings} className="font-semibold text-gold-300 underline">
                          Add key
                        </button>
                      )}
                    </p>
                  </div>

                  {error && (
                    <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-2.5 text-[11.5px] text-rose-200">
                      <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" /> {error}
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="border-t border-emerald-500/15 px-4 py-3">
              <button
                onClick={generate}
                disabled={selection.length === 0}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-gold-500 to-amber-600 py-3 text-[13px] font-bold text-emerald-950 shadow-lg shadow-amber-900/30 transition hover:from-gold-400 hover:to-amber-500 disabled:from-emerald-900 disabled:to-emerald-900 disabled:text-emerald-500/50"
              >
                <Sparkles className="h-4 w-4" /> Generate interactive quiz
              </button>
            </div>
          </>
        )}

        {/* GENERATING */}
        {phase === 'generating' && (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-gold-400" />
            <p className="text-[13.5px] font-semibold text-emerald-100">Generating your quiz…</p>
            <p className="ml-text text-[11.5px] text-emerald-400/60">
              തിരഞ്ഞെടുത്ത വചനങ്ങളുടെ തഫ്സീർ വിശകലനം ചെയ്യുന്നു
            </p>
          </div>
        )}

        {/* PLAY */}
        {phase === 'play' && q && quiz && (
          <>
            <div className="border-b border-emerald-500/10 px-4 py-2.5">
              <div className="flex items-center gap-3">
                <span className="text-[11px] font-bold text-emerald-300">
                  Q{index + 1}
                  <span className="text-emerald-500/50"> / {quiz.questions.length}</span>
                </span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-emerald-950">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-gold-400 transition-all duration-500"
                    style={{ width: `${((index + 1) / quiz.questions.length) * 100}%` }}
                  />
                </div>
                <span className="flex items-center gap-1 text-[10.5px] text-emerald-400/70">
                  <Award className="h-3 w-3" /> {score}
                </span>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300 ring-1 ring-emerald-400/25">
                  {q.verseKey}
                </span>
                <span className="font-arabic truncate text-[13px] text-gold-300/80" dir="rtl">
                  {q.arabicSnippet.length > 90 ? q.arabicSnippet.slice(0, 90) + '…' : q.arabicSnippet}
                </span>
              </div>

              <h3 className="text-[14.5px] font-semibold leading-relaxed text-emerald-50">{q.questionEn}</h3>
              <p className="ml-text mt-1.5 text-[13.5px] leading-relaxed text-emerald-200/80">{q.questionMl}</p>

              <div className="mt-4 space-y-2">
                {q.optionsEn.map((opt, i) => {
                  const isChosen = answers[index] === i;
                  const isCorrect = q.correctIndex === i;
                  const show = revealed[index];
                  const optMl = q.optionsMl[i] ?? '';
                  return (
                    <button
                      key={i}
                      onClick={() => choose(i)}
                      disabled={show}
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-left transition ${
                        show && isCorrect
                          ? 'border-emerald-400/60 bg-emerald-500/15'
                          : show && isChosen && !isCorrect
                          ? 'border-rose-400/60 bg-rose-500/15'
                          : show
                          ? 'border-emerald-500/10 bg-emerald-950/30 opacity-60'
                          : 'border-emerald-500/20 bg-emerald-950/40 hover:border-emerald-400/45 hover:bg-emerald-500/10'
                      }`}
                    >
                      <span className="flex items-start gap-2.5">
                        <span
                          className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md text-[10px] font-bold ${
                            show && isCorrect
                              ? 'bg-emerald-400 text-emerald-950'
                              : show && isChosen
                              ? 'bg-rose-400 text-rose-950'
                              : 'bg-emerald-500/15 text-emerald-300'
                          }`}
                        >
                          {show && isCorrect ? (
                            <Check className="h-3 w-3" />
                          ) : show && isChosen ? (
                            <X className="h-3 w-3" />
                          ) : (
                            String.fromCharCode(65 + i)
                          )}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[12.5px] font-medium leading-relaxed text-emerald-50">{opt}</span>
                          {optMl && (
                            <span className="ml-text mt-0.5 block text-[12px] leading-relaxed text-emerald-300/70">
                              {optMl}
                            </span>
                          )}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {revealed[index] && (
                <div className="mt-3 animate-fade-up rounded-xl border border-gold-500/25 bg-gold-500/[0.06] px-3.5 py-3">
                  <p className="mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-gold-300/80">
                    <Sparkles className="h-3 w-3" /> Explanation from Tafsir al-Jalalayn
                  </p>
                  <p className="text-[12.5px] leading-relaxed text-emerald-50/85">{q.explanationEn}</p>
                  <p className="ml-text mt-1.5 text-[12.5px] leading-relaxed text-emerald-200/75">{q.explanationMl}</p>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 border-t border-emerald-500/15 px-4 py-3">
              <button
                onClick={() => setIndex((i) => Math.max(0, i - 1))}
                disabled={index === 0}
                className="flex items-center gap-1 rounded-xl border border-emerald-500/25 px-3 py-2 text-[11.5px] font-semibold text-emerald-200 disabled:opacity-40"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Prev
              </button>
              {index < quiz.questions.length - 1 ? (
                <button
                  onClick={() => setIndex((i) => Math.min(quiz.questions.length - 1, i + 1))}
                  className="ml-auto flex items-center gap-1 rounded-xl bg-emerald-500 px-4 py-2 text-[11.5px] font-bold text-emerald-950 hover:bg-emerald-400"
                >
                  Next <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  onClick={() => setPhase('results')}
                  className="ml-auto flex items-center gap-1 rounded-xl bg-gradient-to-r from-gold-500 to-amber-600 px-4 py-2 text-[11.5px] font-bold text-emerald-950 hover:from-gold-400"
                >
                  <Trophy className="h-3.5 w-3.5" /> See results
                </button>
              )}
            </div>
          </>
        )}

        {/* RESULTS */}
        {phase === 'results' && quiz && (
          <>
            <div className="flex-1 overflow-y-auto px-4 py-5">
              <div className="mb-5 rounded-2xl border border-gold-400/25 bg-gradient-to-br from-gold-500/12 to-emerald-600/[0.08] px-5 py-5 text-center">
                <Trophy className="mx-auto mb-2 h-8 w-8 text-gold-400" />
                <p className="text-[26px] font-black text-white">
                  {score}
                  <span className="text-[15px] font-bold text-emerald-400/60"> / {quiz.questions.length}</span>
                </p>
                <p className="mt-1 text-[12px] font-semibold text-emerald-200">
                  {Math.round((score / quiz.questions.length) * 100)}% correct
                </p>
                <p className="ml-text mt-1 text-[11.5px] text-emerald-300/70">
                  {score === quiz.questions.length
                    ? 'മികച്ച വിജയം! മാഷാ അല്ലാഹ്'
                    : score >= quiz.questions.length / 2
                    ? 'നല്ല പ്രകടനം! ഇനിയും പഠിക്കാം'
                    : 'തഫ്സീർ വീണ്ടും വായിച്ച് വീണ്ടും ശ്രമിക്കൂ'}
                </p>
              </div>

              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-emerald-400/70">Review answers</p>
              <div className="space-y-2">
                {quiz.questions.map((qq, i) => {
                  const ok = answers[i] === qq.correctIndex;
                  return (
                    <div key={qq.id} className="rounded-xl border border-emerald-500/15 bg-emerald-950/40 px-3.5 py-3">
                      <div className="flex items-start gap-2">
                        {ok ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                        ) : (
                          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                        )}
                        <div className="min-w-0">
                          <p className="text-[12.5px] font-semibold leading-relaxed text-emerald-50">
                            {i + 1}. {qq.questionEn}
                          </p>
                          <p className="mt-1 text-[11.5px] text-emerald-300/80">
                            <span className="font-semibold text-emerald-400">Correct: </span>
                            {qq.optionsEn[qq.correctIndex]}
                          </p>
                          {!ok && answers[i] !== null && (
                            <p className="mt-0.5 text-[11.5px] text-rose-300/80">
                              <span className="font-semibold">Your answer: </span>
                              {qq.optionsEn[answers[i] as number]}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="mt-4 text-center text-[10px] text-emerald-500/40">
                Generated by {quiz.meta.modelUsed} · {new Date(quiz.meta.generatedAt).toLocaleString()}
              </p>
            </div>

            <div className="flex items-center gap-2 border-t border-emerald-500/15 px-4 py-3">
              <button
                onClick={restart}
                className="flex items-center gap-1.5 rounded-xl border border-emerald-500/25 px-3 py-2 text-[11.5px] font-semibold text-emerald-200 hover:bg-emerald-500/10"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Retry
              </button>
              <button
                onClick={() => setPhase('build')}
                className="flex items-center gap-1.5 rounded-xl border border-emerald-500/25 px-3 py-2 text-[11.5px] font-semibold text-emerald-200 hover:bg-emerald-500/10"
              >
                <RefreshCw className="h-3.5 w-3.5" /> New quiz
              </button>
              <button
                onClick={onClose}
                className="ml-auto flex items-center gap-1 rounded-xl bg-emerald-500 px-4 py-2 text-[11.5px] font-bold text-emerald-950 hover:bg-emerald-400"
              >
                Done <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
