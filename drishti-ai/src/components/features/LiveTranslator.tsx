import { useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Languages,
  Loader2,
  Mic,
  MicOff,
  Upload,
  Volume2,
} from 'lucide-react';
import { AppHeader } from '../AppHeader';
import { useAccessibility } from '../../context/AccessibilityContext';
import { compressImageFile, dataUrlToRawBase64 } from '../../utils/image';
import {
  createSpeechRecognition,
  isSpeechRecognitionSupported,
  langLabelToBcp47,
  type SpeechRecognitionLike,
} from '../../utils/speech';

const LANGUAGES = [
  'Telugu',
  'Hindi',
  'English',
  'Tamil',
  'Spanish',
  'French',
  'German',
  'Arabic',
  'Japanese',
  'Portuguese',
];

export function LiveTranslator() {
  const { prefs, speak, cue } = useAccessibility();

  const [sourceLang, setSourceLang] = useState('Auto-detect');
  const [targetLang, setTargetLang] = useState(
    prefs.preferredLang === 'English' ? 'Telugu' : prefs.preferredLang
  );
  const [inputText, setInputText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [pronunciation, setPronunciation] = useState('');
  const [detectedLang, setDetectedLang] = useState('');
  const [listening, setListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fileRef = useRef<HTMLInputElement | null>(null);
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  const runTranslate = async (rawText: string) => {
    const clean = rawText.trim();
    if (!clean) {
      setError('Please speak or type text to translate.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/tools/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: clean,
          sourceLanguage: sourceLang,
          targetLanguage: targetLang,
        }),
      });
      const data = (await res.json()) as {
        translatedText?: string;
        detectedLanguage?: string;
        pronunciationHint?: string;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Translation failed.');
      setTranslatedText(data.translatedText || '');
      setDetectedLang(data.detectedLanguage || '');
      setPronunciation(data.pronunciationHint || '');
      cue('success');
      if (data.translatedText) {
        speak(data.translatedText, { force: true, lang: targetLang });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not translate right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceInput = () => {
    setError('');
    if (listening) {
      recRef.current?.stop();
      return;
    }
    if (!isSpeechRecognitionSupported()) {
      setError('Voice recognition is not supported in this browser. Type your text below.');
      return;
    }
    const langCode = sourceLang === 'Auto-detect' ? 'en-US' : langLabelToBcp47(sourceLang);
    const rec = createSpeechRecognition(langCode);
    if (!rec) return;
    recRef.current = rec;
    let captured = '';
    rec.onstart = () => {
      setListening(true);
      cue('start');
    };
    rec.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i += 1) {
        const piece = e.results[i][0]?.transcript || '';
        if (e.results[i].isFinal) captured += piece;
        else interim += piece;
      }
      setInputText((captured || interim).trim());
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => {
      setListening(false);
      recRef.current = null;
      if (captured.trim()) {
        void runTranslate(captured.trim());
      }
    };
    rec.start();
  };

  const handleCameraTextUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setLoading(true);
    try {
      const compressed = await compressImageFile(file);
      const res = await fetch('/api/ocr/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: dataUrlToRawBase64(compressed.dataUrl),
          mimeType: compressed.mimeType,
          targetLanguage: targetLang,
        }),
      });
      const data = (await res.json()) as {
        extractedText?: string;
        spokenSummary?: string;
        detectedLanguage?: string;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Could not translate text from photo.');
      setInputText(data.extractedText || '');
      setTranslatedText(data.spokenSummary || '');
      setDetectedLang(data.detectedLanguage || '');
      setPronunciation('');
      cue('success');
      if (data.spokenSummary) {
        speak(data.spokenSummary, { force: true, lang: targetLang });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to translate image text.');
    } finally {
      setLoading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="min-h-screen bg-[var(--drishti-bg)] text-[var(--drishti-text)] pb-16">
      <AppHeader title="Live Language Translator" />

      <main id="main-content" tabIndex={-1} className="mx-auto max-w-5xl px-4 sm:px-6 py-8 outline-none space-y-6">
        <div>
          <p className="text-sm font-semibold text-[var(--drishti-cyan-text)]">
            Telugu · Hindi · English · Multi-Language
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight">
            Translate speech and visible text aloud in real time.
          </h1>
        </div>

        <section className="rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] p-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="tr-from" className="block text-sm font-bold">
                From Language
              </label>
              <select
                id="tr-from"
                value={sourceLang}
                onChange={(e) => setSourceLang(e.target.value)}
                className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] px-4 text-sm"
              >
                <option value="Auto-detect">Auto-detect</option>
                {LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="tr-to" className="block text-sm font-bold">
                Translate To
              </label>
              <select
                id="tr-to"
                value={targetLang}
                onChange={(e) => setTargetLang(e.target.value)}
                className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] px-4 text-sm"
              >
                {LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleVoiceInput}
              className={`inline-flex min-h-[50px] items-center gap-2 rounded-xl px-5 text-sm font-semibold text-white ${
                listening ? 'bg-[#0b6e8a]' : 'bg-[var(--drishti-navy)] hover:bg-[var(--drishti-navy-soft)]'
              }`}
            >
              {listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5 text-[#38D9F5]" />}
              <span>{listening ? 'Stop Listening' : 'Speak to Translate'}</span>
            </button>

            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex min-h-[50px] items-center gap-2 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] px-5 text-sm font-semibold hover:bg-[var(--drishti-surface-alt)]"
            >
              <Camera className="h-4 w-4 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
              <Upload className="h-4 w-4 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
              <span>Translate Text from Photo</span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="environment"
              onChange={(e) => void handleCameraTextUpload(e)}
              className="sr-only"
              aria-label="Capture or upload photo of text to translate"
            />
          </div>

          <div>
            <label htmlFor="tr-input" className="block text-sm font-semibold">
              Text to Translate
            </label>
            <textarea
              id="tr-input"
              rows={3}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Speak or type something like: Where is the nearest bus stop?"
              className="mt-1.5 w-full rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] p-4 text-sm"
            />
          </div>

          <button
            type="button"
            disabled={loading || !inputText.trim()}
            onClick={() => void runTranslate(inputText)}
            className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--drishti-navy)] px-5 text-base font-semibold text-white hover:bg-[var(--drishti-navy-soft)] disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            ) : (
              <Languages className="h-5 w-5 text-[#38D9F5]" aria-hidden="true" />
            )}
            <span>{loading ? 'Translating…' : `Translate to ${targetLang}`}</span>
          </button>

          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-xl border border-[var(--drishti-orange-border)] bg-[var(--drishti-orange-bg)] p-3 text-xs text-[var(--drishti-orange)]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}
        </section>

        {translatedText && (
          <section
            aria-live="polite"
            className="rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] p-6 space-y-3"
          >
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--drishti-cyan-text)]">
              <span>
                {detectedLang ? `${detectedLang} → ` : ''}
                {targetLang}
              </span>
              <button
                type="button"
                onClick={() => speak(translatedText, { force: true, lang: targetLang })}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[var(--drishti-navy)] px-3.5 text-white"
              >
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                <span>Speak Translation</span>
              </button>
            </div>
            <p className="text-xl font-bold leading-snug">{translatedText}</p>
            {pronunciation && (
              <p className="text-sm text-[var(--drishti-text-muted)]">
                <strong>Pronunciation guide:</strong> {pronunciation}
              </p>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
