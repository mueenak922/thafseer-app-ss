import { useState } from 'react';
import {
  BadgeCheck,
  Check,
  Cpu,
  ExternalLink,
  Eye,
  EyeOff,
  HardDrive,
  KeyRound,
  Loader2,
  ShieldCheck,
  Trash2,
  TriangleAlert,
  X,
} from 'lucide-react';
import { postJson } from '../lib/api';
import type { AppSettings, Provider, SourceLang } from '../types';

interface Props {
  open: boolean;
  settings: AppSettings;
  onClose: () => void;
  onSave: (s: AppSettings) => void;
  onClearCache: () => void;
  cachedTranslations: number;
}

const PROVIDERS: { id: Provider; label: string; hint: string; keysUrl?: string }[] = [
  { id: 'auto', label: 'Auto-detect', hint: 'Detects provider from the key prefix' },
  { id: 'gemini', label: 'Google Gemini', hint: 'Key starts with AIza…', keysUrl: 'https://aistudio.google.com/app/apikey' },
  { id: 'openai', label: 'OpenAI', hint: 'Key starts with sk-…', keysUrl: 'https://platform.openai.com/api-keys' },
  { id: 'groq', label: 'Groq', hint: 'Key starts with gsk_…', keysUrl: 'https://console.groq.com/keys' },
  { id: 'openrouter', label: 'OpenRouter', hint: 'Key starts with sk-or-…', keysUrl: 'https://openrouter.ai/keys' },
  { id: 'anthropic', label: 'Anthropic', hint: 'Key starts with sk-ant-…', keysUrl: 'https://console.anthropic.com/settings/keys' },
  { id: 'builtin', label: 'Built-in engine', hint: 'No key needed — uses the bundled AI engine' },
];

export default function SettingsModal({ open, settings, onClose, onSave, onClearCache, cachedTranslations }: Props) {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [showKey, setShowKey] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<{ ok: boolean; message: string } | null>(null);

  if (!open) return null;

  const verify = async () => {
    setVerifying(true);
    setVerifyResult(null);
    try {
      const data = await postJson('/api/verify-key', {
        apiKey: draft.apiKey,
        provider: draft.provider,
        model: draft.model,
      });
      if (data.status === 'ok') {
        setVerifyResult({
          ok: true,
          message: `Ready · provider: ${data.provider} · key: ${data.maskedKey}`,
        });
      } else {
        setVerifyResult({ ok: false, message: data.message || 'Verification failed' });
      }
    } catch (err) {
      setVerifyResult({ ok: false, message: (err as Error).message });
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border border-emerald-500/20 bg-[#04150f] shadow-2xl sm:rounded-2xl">
        <div className="flex items-center gap-2 border-b border-emerald-500/15 px-5 py-4">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/25">
            <KeyRound className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white">API Key & Translation Settings</h2>
            <p className="ml-text text-[11px] text-emerald-400/60">എപിഐ കീ ഇവിടെ മാറ്റാം</p>
          </div>
          <button onClick={onClose} className="ml-auto text-emerald-400/60 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto px-5 py-4">
          {/* API key */}
          <div>
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-emerald-400/70">
              AI Provider API Key
            </label>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={draft.apiKey}
                onChange={(e) => {
                  setDraft({ ...draft, apiKey: e.target.value });
                  setVerifyResult(null);
                }}
                placeholder="Paste your API key (leave empty to use the built-in engine)"
                spellCheck={false}
                autoComplete="off"
                className="w-full rounded-xl border border-emerald-500/25 bg-emerald-950/60 py-2.5 pl-3 pr-10 font-mono text-[12.5px] text-emerald-50 placeholder:text-emerald-500/40 focus:border-emerald-400/60 focus:outline-none"
              />
              <button
                onClick={() => setShowKey((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-emerald-400/60 hover:text-emerald-100"
                type="button"
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="mt-1.5 flex items-start gap-1.5 text-[10.5px] leading-relaxed text-emerald-500/55">
              <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0" />
              Stored only in your browser's local storage and sent to the local translation engine. Never uploaded to
              any analytics service.
            </p>
          </div>

          {/* provider */}
          <div>
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-emerald-400/70">
              Provider
            </label>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {PROVIDERS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setDraft({ ...draft, provider: p.id })}
                  className={`rounded-xl border px-2.5 py-2 text-left transition ${
                    draft.provider === p.id
                      ? 'border-emerald-400/50 bg-emerald-500/15 ring-1 ring-emerald-400/25'
                      : 'border-emerald-500/15 bg-emerald-950/40 hover:border-emerald-400/30'
                  }`}
                >
                  <span className="block text-[11.5px] font-semibold text-emerald-50">{p.label}</span>
                  <span className="block text-[9.5px] leading-tight text-emerald-400/55">{p.hint}</span>
                </button>
              ))}
            </div>
            {PROVIDERS.find((p) => p.id === draft.provider)?.keysUrl && (
              <a
                href={PROVIDERS.find((p) => p.id === draft.provider)!.keysUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-gold-300/90 hover:text-gold-200"
              >
                Get a key <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>

          {/* model */}
          <div>
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-emerald-400/70">
              Model <span className="font-normal normal-case text-emerald-500/45">(optional)</span>
            </label>
            <div className="relative">
              <Cpu className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-500/45" />
              <input
                value={draft.model}
                onChange={(e) => setDraft({ ...draft, model: e.target.value })}
                placeholder="e.g. gemini-2.0-flash, gpt-4o-mini, llama-3.3-70b-versatile"
                className="w-full rounded-xl border border-emerald-500/25 bg-emerald-950/60 py-2.5 pl-9 pr-3 text-[12.5px] text-emerald-50 placeholder:text-emerald-500/40 focus:border-emerald-400/60 focus:outline-none"
              />
            </div>
          </div>

          {/* default source */}
          <div>
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-emerald-400/70">
              Default translation source
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ['ar', 'Arabic', 'العربية'],
                  ['en', 'English', 'English'],
                  ['both', 'Both', 'Both'],
                ] as [SourceLang, string, string][]
              ).map(([id, label, sub]) => (
                <button
                  key={id}
                  onClick={() => setDraft({ ...draft, sourceLang: id })}
                  className={`rounded-xl border px-2 py-2 text-center transition ${
                    draft.sourceLang === id
                      ? 'border-gold-400/50 bg-gold-400/15 ring-1 ring-gold-400/25'
                      : 'border-emerald-500/15 bg-emerald-950/40 hover:border-emerald-400/30'
                  }`}
                >
                  <span className="block text-[11.5px] font-semibold text-emerald-50">{label}</span>
                  <span className="block text-[9.5px] text-emerald-400/55">{sub}</span>
                </button>
              ))}
            </div>
          </div>

          {verifyResult && (
            <div
              className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 text-[11.5px] ${
                verifyResult.ok
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                  : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
              }`}
            >
              {verifyResult.ok ? (
                <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span className="min-w-0 break-words">{verifyResult.message}</span>
            </div>
          )}

          <div className="flex items-center justify-between rounded-xl border border-emerald-500/15 bg-emerald-950/40 px-3 py-2.5">
            <div className="flex items-center gap-2">
              <HardDrive className="h-4 w-4 text-emerald-400/70" />
              <div>
                <p className="text-[11.5px] font-semibold text-emerald-100">Offline translation cache</p>
                <p className="text-[10px] text-emerald-400/55">{cachedTranslations} Malayalam translations saved on device</p>
              </div>
            </div>
            <button
              onClick={onClearCache}
              className="flex items-center gap-1 rounded-lg border border-rose-500/25 px-2 py-1.5 text-[10.5px] font-semibold text-rose-300 hover:bg-rose-500/10"
            >
              <Trash2 className="h-3 w-3" /> Clear
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 border-t border-emerald-500/15 bg-emerald-950/30 px-5 py-3">
          <button
            onClick={verify}
            disabled={verifying}
            className="flex items-center gap-1.5 rounded-xl border border-emerald-500/30 px-3 py-2 text-[11.5px] font-semibold text-emerald-200 transition hover:bg-emerald-500/10 disabled:opacity-60"
          >
            {verifying ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <BadgeCheck className="h-3.5 w-3.5" />}
            Test key
          </button>
          <button
            onClick={() => {
              onSave(draft);
              onClose();
            }}
            className="ml-auto flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-2 text-[12px] font-bold text-white shadow-lg shadow-emerald-900/50 hover:from-emerald-400 hover:to-teal-500"
          >
            <Check className="h-3.5 w-3.5" /> Save settings
          </button>
        </div>
      </div>
    </div>
  );
}
