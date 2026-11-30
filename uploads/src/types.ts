export interface SurahMeta {
  number: number;
  nameAr: string;
  nameEn: string;
  nameEnMeaning: string;
  nameMl: string;
  nameMlMeaning: string;
  revelationType: string;
  revelationTypeMl: string;
  ayahCount: number;
  juzStart: number;
  pageStart: number;
}

export interface Verse {
  key: string;
  surah: number;
  ayah: number;
  globalAyah: number;
  juz: number;
  page: number;
  ruku: number;
  hizbQuarter: number;
  arabicVerse: string;
  arabicTafsirHtml: string;
  arabicTafsirPlain: string;
  englishTafsir: string;
  malayalamVerseRef: string;
  malayalamKarakunnu: string;
  malayalamTafsirNotes: string;
  groupedKeys: string[];
}

export interface SurahFile {
  surah: SurahMeta;
  verses: Verse[];
}

export interface AiTranslation {
  key: string;
  malayalamVerse: string;
  malayalamTafsir: string;
  keyInsightsMl: string[];
  sourceUsed: string;
  modelUsed: string;
  translatedAt: string;
}

export interface QuizQuestion {
  id: number;
  verseKey: string;
  arabicSnippet: string;
  questionEn: string;
  questionMl: string;
  optionsEn: string[];
  optionsMl: string[];
  correctIndex: number;
  explanationEn: string;
  explanationMl: string;
}

export interface QuizResult {
  questions: QuizQuestion[];
  meta: {
    modelUsed: string;
    selectedVerseKeys: string[];
    quizLang: string;
    difficulty: string;
    generatedAt: string;
  };
}

export type SourceLang = 'ar' | 'en' | 'both';
export type Provider = 'auto' | 'gemini' | 'openai' | 'groq' | 'openrouter' | 'anthropic' | 'builtin';

export interface AppSettings {
  apiKey: string;
  provider: Provider;
  model: string;
  sourceLang: SourceLang;
}

export interface SelectedVerse {
  verse: Verse;
  surahEn: string;
  surahAr: string;
  surahMl: string;
}
