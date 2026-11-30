import { useEffect, useState } from 'react';
import {
  BookOpen,
  KeyRound,
  Menu,
  Search,
  Wifi,
  WifiOff,
  ListChecks,
  Sparkles,
  X,
} from 'lucide-react';

interface Props {
  onOpenSidebar: () => void;
  onOpenSettings: () => void;
  onOpenSearch: () => void;
  onOpenSelection: () => void;
  selectedCount: number;
  keyConfigured: boolean;
  providerLabel: string;
}

export default function Header({
  onOpenSidebar,
  onOpenSettings,
  onOpenSearch,
  onOpenSelection,
  selectedCount,
  keyConfigured,
  providerLabel,
}: Props) {
  const [online, setOnline] = useState<boolean>(navigator.onLine);

  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => {
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 glass border-b border-emerald-500/15">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center gap-2 px-3 sm:gap-3 sm:px-5">
        <button
          onClick={onOpenSidebar}
          className="grid h-10 w-10 place-items-center rounded-xl border border-emerald-500/20 bg-emerald-950/60 text-emerald-200 transition hover:bg-emerald-900/60 lg:hidden"
          aria-label="Open surah list"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex min-w-0 items-center gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 shadow-lg shadow-emerald-900/50 ring-1 ring-emerald-300/30">
            <BookOpen className="h-5 w-5 text-white" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-[15px] font-bold leading-tight text-white sm:text-base">
              Tafsir al-Jalalayn
            </h1>
            <p className="truncate text-[11.5px] text-emerald-300/70 font-malayalam">
              തഫ്സീർ അൽ-ജലാലൈൻ • പഠന കേന്ദ്രം
            </p>
          </div>
        </div>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <div
            className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11px] font-semibold md:flex ${
              online
                ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
                : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
            }`}
            title={online ? 'Online' : 'Offline — cached verses available'}
          >
            {online ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            {online ? 'Online' : 'Offline'}
          </div>

          <button
            onClick={onOpenSearch}
            className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-950/50 px-2.5 py-2 text-xs font-medium text-emerald-200/80 transition hover:border-emerald-400/40 hover:text-white sm:px-3"
          >
            <Search className="h-4 w-4" />
            <span className="hidden sm:inline">Search verses…</span>
            <kbd className="hidden rounded border border-emerald-500/25 bg-emerald-900/40 px-1.5 py-0.5 text-[10px] text-emerald-300/80 lg:inline">
              ⌘K
            </kbd>
          </button>

          <button
            onClick={onOpenSelection}
            className="relative flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-950/50 px-2.5 py-2 text-xs font-medium text-emerald-200/80 transition hover:border-emerald-400/40 hover:text-white sm:px-3"
            title="Selected verses & quiz studio"
          >
            <ListChecks className="h-4 w-4" />
            <span className="hidden sm:inline">Quiz</span>
            {selectedCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-gold-400 px-1 text-[10px] font-bold text-emerald-950 shadow">
                {selectedCount}
              </span>
            )}
          </button>

          <button
            onClick={onOpenSettings}
            className="flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-gradient-to-r from-emerald-600/25 to-teal-600/20 px-2.5 py-2 text-xs font-semibold text-emerald-100 transition hover:from-emerald-500/35 hover:to-teal-500/30 sm:px-3"
            title="API key & translation settings"
          >
            <KeyRound className="h-4 w-4" />
            <span className="hidden lg:inline">{keyConfigured ? providerLabel : 'Add API Key'}</span>
            <span
              className={`h-2 w-2 rounded-full ${keyConfigured ? 'bg-emerald-400' : 'bg-amber-400'} ${
                keyConfigured ? '' : 'animate-pulse'
              }`}
            />
          </button>
        </div>
      </div>
      {!keyConfigured && (
        <div className="border-t border-amber-400/20 bg-amber-400/10 px-4 py-1.5 text-center text-[11px] font-medium text-amber-200">
          <Sparkles className="mr-1 inline h-3 w-3" />
          Using the built-in AI engine. Add your own Gemini / OpenAI / Groq / OpenRouter / Anthropic key in settings for
          higher-quality Malayalam Tafsir translation.
        </div>
      )}
    </header>
  );
}

export function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="grid h-9 w-9 place-items-center rounded-lg border border-emerald-500/20 bg-emerald-950/60 text-emerald-200/70 transition hover:text-white"
      aria-label="Close"
    >
      <X className="h-4 w-4" />
    </button>
  );
}
