import { useRef, useState } from 'react';
import {
  AlertTriangle,
  Loader2,
  Mic,
  MicOff,
  Sparkles,
  Trash2,
  User,
  Volume2,
} from 'lucide-react';
import { AppHeader } from '../AppHeader';
import { useAccessibility } from '../../context/AccessibilityContext';
import {
  createSpeechRecognition,
  isSpeechRecognitionSupported,
  langLabelToBcp47,
  type SpeechRecognitionLike,
} from '../../utils/speech';

interface TranscriptLine {
  id: string;
  speaker: 'Speaker 1' | 'Speaker 2' | 'Me';
  text: string;
  time: string;
}

export function ConversationAssistant() {
  const { prefs, speak, confirmActionSpoken, cue } = useAccessibility();

  const [consentGiven, setConsentGiven] = useState(false);
  const [activeSpeaker, setActiveSpeaker] = useState<'Speaker 1' | 'Speaker 2' | 'Me'>('Speaker 1');
  const [listening, setListening] = useState(false);
  const [manualText, setManualText] = useState('');
  const [lines, setLines] = useState<TranscriptLine[]>([]);
  const [summary, setSummary] = useState('');
  const [replies, setReplies] = useState<string[]>([]);
  const [loadingAi, setLoadingAi] = useState(false);
  const [error, setError] = useState('');
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  const appendLine = (speaker: TranscriptLine['speaker'], text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setLines((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        speaker,
        text: clean,
        time: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
      },
    ]);
  };

  const toggleListen = () => {
    setError('');
    if (!consentGiven) {
      setError('Please confirm participant consent before starting microphone transcription.');
      speak('Please confirm participant consent first.', { force: true });
      return;
    }
    if (listening) {
      recRef.current?.stop();
      setListening(false);
      return;
    }
    if (!isSpeechRecognitionSupported()) {
      setError('Live speech recognition is not supported in this browser. You can type lines below.');
      return;
    }
    const rec = createSpeechRecognition(langLabelToBcp47(prefs.preferredLang));
    if (!rec) return;
    recRef.current = rec;
    let captured = '';
    rec.onstart = () => {
      setListening(true);
      cue('start');
    };
    rec.onresult = (event) => {
      let finalChunk = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        if (event.results[i].isFinal) {
          finalChunk += event.results[i][0]?.transcript || '';
        }
      }
      if (finalChunk.trim()) captured += ` ${finalChunk.trim()}`;
    };
    rec.onerror = () => {
      setListening(false);
      setError('Microphone could not capture speech. Try again or type lines manually.');
    };
    rec.onend = () => {
      setListening(false);
      recRef.current = null;
      if (captured.trim()) {
        appendLine(activeSpeaker, captured);
        cue('success');
      }
    };
    rec.start();
  };

  const generateSuggestions = async () => {
    setError('');
    if (lines.length === 0) {
      setError('Capture or add at least one line of conversation first.');
      return;
    }
    setLoadingAi(true);
    try {
      const transcript = lines.map((l) => `${l.speaker}: ${l.text}`).join('\n');
      const res = await fetch('/api/tools/conversation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript, language: prefs.preferredLang }),
      });
      const data = (await res.json()) as {
        summary?: string;
        suggestedReplies?: string[];
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Could not generate suggestions.');
      setSummary(data.summary || '');
      setReplies(data.suggestedReplies || []);
      cue('success');
      speak(`Summary: ${data.summary || ''}`, { force: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze conversation right now.');
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--drishti-bg)] text-[var(--drishti-text)] pb-16">
      <AppHeader title="Conversation Assistant" />

      <main id="main-content" tabIndex={-1} className="mx-auto max-w-5xl px-4 sm:px-6 py-8 outline-none space-y-6">
        <div>
          <p className="text-sm font-semibold text-[var(--drishti-cyan-text)]">
            Consent-First Live Transcription
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight">
            Turn spoken conversations into clear text and reply ideas.
          </h1>
        </div>

        {/* Consent Checkbox */}
        <label className="flex items-start gap-3 rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] p-4 cursor-pointer">
          <input
            type="checkbox"
            checked={consentGiven}
            onChange={(e) => setConsentGiven(e.target.checked)}
            className="mt-1 h-5 w-5 accent-[#0b6e8a] shrink-0"
          />
          <span className="text-sm leading-relaxed">
            <strong>Participant Consent Confirmed:</strong> Everyone in this conversation has agreed
            to have speech transcribed for accessibility support. Audio stays temporary in this
            browser session.
          </span>
        </label>

        {/* Speaker tag + Mic Controls */}
        <div className="rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Active speaker label">
            {(['Speaker 1', 'Speaker 2', 'Me'] as const).map((sp) => (
              <button
                key={sp}
                type="button"
                role="radio"
                aria-checked={activeSpeaker === sp}
                onClick={() => setActiveSpeaker(sp)}
                className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-4 text-xs font-semibold ${
                  activeSpeaker === sp
                    ? 'border-[var(--drishti-navy)] bg-[var(--drishti-navy)] text-white'
                    : 'border-[var(--drishti-border)] bg-[var(--drishti-bg)] text-[var(--drishti-text)]'
                }`}
              >
                <User className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{sp}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={toggleListen}
              className={`inline-flex min-h-[50px] items-center gap-2 rounded-xl px-5 text-sm font-semibold text-white ${
                listening ? 'bg-[#0b6e8a]' : 'bg-[var(--drishti-navy)] hover:bg-[var(--drishti-navy-soft)]'
              }`}
            >
              {listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5 text-[#38D9F5]" />}
              <span>{listening ? 'Stop Listening' : `Capture as ${activeSpeaker}`}</span>
            </button>

            <button
              type="button"
              disabled={loadingAi || lines.length === 0}
              onClick={() => void generateSuggestions()}
              className="inline-flex min-h-[50px] items-center gap-2 rounded-xl border-2 border-[var(--drishti-navy)] high-contrast:border-[#38D9F5] px-5 text-sm font-bold disabled:opacity-50"
            >
              {loadingAi ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-4 w-4 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
              )}
              <span>Summarize &amp; Suggest Replies</span>
            </button>

            {lines.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  speak(lines.map((l) => `${l.speaker} said: ${l.text}`).join('. '), { force: true })
                }
                className="inline-flex min-h-[50px] items-center gap-2 rounded-xl border border-[var(--drishti-border)] px-4 text-sm font-semibold"
              >
                <Volume2 className="h-4 w-4 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
                <span>Read Transcript</span>
              </button>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!manualText.trim()) return;
              appendLine(activeSpeaker, manualText);
              setManualText('');
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              placeholder={`Or type a line for ${activeSpeaker}…`}
              className="min-h-[46px] flex-1 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] px-4 text-sm"
            />
            <button
              type="submit"
              className="min-h-[46px] rounded-xl bg-[var(--drishti-surface-alt)] border border-[var(--drishti-border)] px-4 text-xs font-semibold"
            >
              Add Line
            </button>
          </form>

          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-xl border border-[var(--drishti-orange-border)] bg-[var(--drishti-orange-bg)] p-3 text-xs text-[var(--drishti-orange)]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <section className="lg:col-span-7 rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Transcript</h2>
              {lines.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setLines([]);
                    setSummary('');
                    setReplies([]);
                    confirmActionSpoken('Conversation transcript cleared.');
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-[var(--drishti-orange)]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              )}
            </div>
            {lines.length === 0 ? (
              <p className="text-sm text-[var(--drishti-text-muted)]">
                No lines transcribed yet. Confirm consent, choose a speaker label, and tap Capture.
              </p>
            ) : (
              <ul className="space-y-2.5" aria-live="polite">
                {lines.map((line) => (
                  <li key={line.id} className="rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] p-3.5">
                    <div className="flex justify-between text-xs font-semibold text-[var(--drishti-cyan-text)]">
                      <span>{line.speaker}</span>
                      <span className="tabular-nums text-[var(--drishti-text-muted)]">{line.time}</span>
                    </div>
                    <p className="mt-1 text-sm">{line.text}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="lg:col-span-5 rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] p-6 space-y-4">
            <h2 className="text-lg font-bold">Summary &amp; Reply Ideas</h2>
            {!summary && replies.length === 0 ? (
              <p className="text-sm text-[var(--drishti-text-muted)]">
                Tap <strong>Summarize &amp; Suggest Replies</strong> after capturing lines to hear a
                concise recap and polite response options.
              </p>
            ) : (
              <div className="space-y-4">
                {summary && (
                  <p className="rounded-xl bg-[var(--drishti-surface-alt)] p-4 text-sm leading-relaxed">
                    {summary}
                  </p>
                )}
                <div className="space-y-2">
                  {replies.map((r, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => speak(r, { force: true })}
                      className="flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] p-3.5 text-left text-sm hover:bg-[var(--drishti-surface-alt)]"
                    >
                      <span>{r}</span>
                      <Volume2 className="h-4 w-4 shrink-0 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
