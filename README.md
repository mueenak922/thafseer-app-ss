# Tafsir al-Jalalayn — Learning PWA

A professional **offline-first Progressive Web App** for studying *Tafsir al-Jalalayn* (تفسير الجلالين),
with Arabic + English commentary, one-tap **AI Malayalam (മലയാളം)** translation, and an interactive
**quiz studio** built from any verses you select.

---

## ✦ What's inside

| Feature | Details |
|---|---|
| **Full text** | All **114 surahs / 6,236 verses** of Tafsir al-Jalalayn (Arabic + English) with Uthmani Arabic verse text |
| **Verse card order** | 1️⃣ Arabic verse + Arabic Tafsir → 2️⃣ English verse + Tafsir → 3️⃣ **Translate** button (source: Arabic / English / Both) → 4️⃣ AI Malayalam translation |
| **Reference Malayalam** | Two Malayalam Quran translations (Abdul Hameed & Parappoor · Karakunnu & Elayavoor) + 1,305 Malayalam tafsir footnotes |
| **Offline PWA** | Service Worker app-shell precache + Cache API for verse data + IndexedDB for whole surahs. Installable on Android, iOS, desktop |
| **API key in-app** | Settings modal (**key icon in the header**) — Gemini · OpenAI · Groq · OpenRouter · Anthropic, or the zero-key built-in engine |
| **Quiz Studio** | Select verses anywhere (any surah) → choose question count (1–15), difficulty and language → play an interactive quiz with scoring, answer review and explanations |
| **Navigation** | 114-surah sidebar with search, bookmarks, last-read memory, global full-text search (⌘K), juz/page info, per-surah offline download |
| **Design** | Deep-emerald & gold scholarly theme, Amiri Arabic + Noto Sans Malayalam bundled locally (no CDN needed), responsive from 320 px to desktop |

---

## ✦ Run it

```bash
npm install
npm run dev          # → http://localhost:3000  (app + AI engine on one port)
```

Production build with full offline precache:

```bash
npm run build        # vite build + injects hashed assets into dist/sw.js
npm run preview      # → http://localhost:4173
```

> The Vite server includes a middleware that proxies `/api/translate`, `/api/quiz`, `/api/search`
> and `/api/verify-key` to the Python engine (`scripts/ai_engine.py`), so **one port serves everything**.

---

## ✦ API keys

Open the key icon in the header → paste a key → **Test key** → **Save settings**.

| Provider | Key prefix | Example model |
|---|---|---|
| Google Gemini | `AIza…` | `gemini-2.0-flash` |
| OpenAI | `sk-…` | `gpt-4o-mini` |
| Groq | `gsk_…` | `llama-3.3-70b-versatile` |
| OpenRouter | `sk-or-…` | `google/gemini-2.0-flash-001` |
| Anthropic | `sk-ant-…` | `claude-3-5-haiku-latest` |

* Keys are stored **only** in your browser's `localStorage` and forwarded to the local engine.
* Leave the field empty to use the **built-in engine** (neural translation + Islamic-terminology
  refinement such as ദൈവം → അല്ലാഹു, plus a verse-grounded quiz generator). No key, no signup.

---

## ✦ Data & architecture

```
public/data/surahs-index.json          114 surah metadata (Arabic/English/Malayalam names, juz, pages)
public/data/surahs/surah-{1..114}.json 6,236 verses: arabicVerse, arabicTafsirHtml/Plain,
                                       englishTafsir, malayalamVerseRef, malayalamKarakunnu,
                                       malayalamTafsirNotes, groupedKeys
public/manifest.webmanifest            PWA manifest (+ shortcuts ?surah=2 / ?quiz=1)
public/sw.js                           Service Worker (cache-first data, network-first shell)
public/fonts/                          Amiri, Noto Sans Malayalam, Plus Jakarta Sans (self-hosted)
scripts/ai_engine.py                   Translation + quiz engine (stdin/stdout JSON)
scripts/build_static_data.py           Rebuilds the static JSON from the uploaded sources
scripts/inject_sw.mjs                  Injects hashed build assets into dist/sw.js
src/                                   React + TypeScript + Tailwind UI
```

### API endpoints (local)

| Endpoint | Body | Returns |
|---|---|---|
| `POST /api/translate` | `{ apiKey, provider, model, sourceLang: "ar"\|"en"\|"both", verses: [...] }` | `{ translations: [{ malayalamVerse, malayalamTafsir, keyInsightsMl, modelUsed }] }` |
| `POST /api/quiz` | `{ apiKey, provider, quizLang, difficulty, questionCount, verses }` | `{ questions: [{ questionEn, questionMl, optionsEn, optionsMl, correctIndex, explanationEn, explanationMl }] }` |
| `POST /api/verify-key` | `{ apiKey, provider }` | `{ provider, maskedKey }` |
| `GET /api/search?q=…` | — | full-text matches across Arabic, English and Malayalam |
| `GET /api/health` | — | `{ surahs: 114, verses: 6236, pwa: true }` |

---

## ✦ Offline behaviour

1. First visit — the Service Worker precaches the app shell, fonts, index and a starter set of surahs.
2. Browsing any surah stores it in IndexedDB **and** the Cache API automatically.
3. **“Download all for offline use”** in the sidebar caches all 114 surahs (≈15 MB).
4. Malayalam AI translations you generated are cached in IndexedDB and shown instantly offline
   (clearing them is available in Settings).

---

## ✦ Credits

Tafsir al-Jalalayn by Imams Jalāl al-Dīn al-Maḥallī & Jalāl al-Dīn al-Suyūṭī · Arabic and English
editions from the supplied datasets · Malayalam Quran translations by Cheriyamundam Abdul Hameed &
Parappoor and by Muhammad Karakunnu & Vanidas Elayavoor. AI Malayalam rendering is a study aid —
please verify with a qualified teacher.
