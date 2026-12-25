import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Loader2,
  Mic,
  MicOff,
  Send,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { AppHeader } from '../AppHeader';
import { useAccessibility } from '../../context/AccessibilityContext';
import { DEMO_SCENARIOS, matchDemoAnswer } from '../../data/demoData';
import type { ChatMessage, DemoSampleScenario } from '../../types/drishti';
import {
  compressImageFile,
  dataUrlToRawBase64,
  urlToBase64Image,
} from '../../utils/image';
import {
  createSpeechRecognition,
  isSpeechRecognitionSupported,
  langLabelToBcp47,
  type SpeechRecognitionLike,
} from '../../utils/speech';

export function AskSurroundings() {
  const {
    prefs,
    speak,
    confirmActionSpoken,
    stopSpeaking,
    cue,
    capturedScene,
    setCapturedScene,
    navigate,
  } = useAccessibility();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const defaultDemo = DEMO_SCENARIOS[0];
  const initialScene =
    capturedScene ||
    (prefs.demoMode
      ? {
          id: defaultDemo.id,
          dataUrl: defaultDemo.imageUrl,
          mimeType: 'image/jpeg',
          label: defaultDemo.title,
          isDemo: true,
          demoScenarioId: defaultDemo.id,
          description: defaultDemo.visionResult,
        }
      : null);

  const [activeScene, setActiveScene] = useState(initialScene);
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    if (initialScene?.description?.summary) {
      return [
        {
          id: 'intro-scene',
          role: 'assistant',
          text: initialScene.description.summary,
          timestamp: Date.now(),
          source: initialScene.isDemo ? 'demo' : 'live-ai',
        },
      ];
    }
    return [];
  });
  const [questionInput, setQuestionInput] = useState('');
  const [listening, setListening] = useState(false);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState('');

  const matchedDemo: DemoSampleScenario | null = activeScene?.demoScenarioId
    ? DEMO_SCENARIOS.find((s) => s.id === activeScene.demoScenarioId) || null
    : null;

  const suggestedQuestions = matchedDemo?.suggestedQuestions || [
    'What is in front of me?',
    'Where is the nearest object?',
    'Are there any obstacles or hazards?',
    'Describe the lighting and colors.',
  ];

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, asking]);

  const handleSelectSample = (scenario: DemoSampleScenario) => {
    const scene = {
      id: scenario.id,
      dataUrl: scenario.imageUrl,
      mimeType: 'image/jpeg',
      label: scenario.title,
      isDemo: true,
      demoScenarioId: scenario.id,
      description: scenario.visionResult,
    };
    setActiveScene(scene);
    setCapturedScene(scene);
    setError('');
    setMessages([
      {
        id: `intro-${scenario.id}`,
        role: 'assistant',
        text: `Sample scene loaded: ${scenario.visionResult.summary}`,
        timestamp: Date.now(),
        source: 'demo',
      },
    ]);
    cue('click');
    speak(`Loaded ${scenario.title}. Ask any follow-up question.`, { force: true });
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const compressed = await compressImageFile(file);
      const scene = {
        id: `ask-upload-${Date.now()}`,
        dataUrl: compressed.dataUrl,
        mimeType: compressed.mimeType,
        label: file.name,
        isDemo: false,
      };
      setActiveScene(scene);
      setCapturedScene(scene);
      setMessages([]);
      cue('success');
      speak('Photo ready. Ask me anything about this scene.', { force: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read image file.');
    } finally {
      e.target.value = '';
    }
  };

  const askQuestion = useCallback(
    async (rawQuestion: string) => {
      const q = rawQuestion.trim();
      if (!q) return;
      if (!activeScene) {
        setError('Choose a sample scene, upload a photo, or capture one in AI Vision first.');
        speak('Please select or capture a scene first.', { force: true });
        return;
      }

      setError('');
      setQuestionInput('');
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: q,
        timestamp: Date.now(),
      };
      const updatedHistory = [...messages, userMsg];
      setMessages(updatedHistory);
      setAsking(true);

      const useSample = prefs.demoMode && matchedDemo !== null;
      if (useSample && matchedDemo) {
        await new Promise((resolve) => window.setTimeout(resolve, 500));
        const answer = matchDemoAnswer(matchedDemo, q);
        const aiMsg: ChatMessage = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: answer,
          timestamp: Date.now(),
          source: 'demo',
        };
        setMessages((prev) => [...prev, aiMsg]);
        setAsking(false);
        cue('success');
        speak(answer, { force: true });
        return;
      }

      try {
        let base64 = '';
        let mimeType = activeScene.mimeType || 'image/jpeg';
        if (activeScene.dataUrl.startsWith('data:')) {
          base64 = dataUrlToRawBase64(activeScene.dataUrl);
        } else {
          const encoded = await urlToBase64Image(activeScene.dataUrl);
          base64 = encoded.base64;
          mimeType = encoded.mimeType;
        }

        const res = await fetch('/api/vision/ask', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: base64,
            mimeType,
            question: q,
            language: prefs.preferredLang,
            history: updatedHistory.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          }),
        });
        const data = (await res.json()) as { answer?: string; error?: string };
        if (!res.ok || !data.answer) {
          throw new Error(data.error || 'Could not answer your question right now.');
        }

        const aiMsg: ChatMessage = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.answer,
          timestamp: Date.now(),
          source: 'live-ai',
        };
        setMessages((prev) => [...prev, aiMsg]);
        cue('success');
        speak(data.answer, { force: true });
      } catch (err) {
        cue('error');
        const msg =
          err instanceof Error ? err.message : 'Unable to answer right now. Try Demo Mode.';
        setError(msg);
        speak(msg, { force: true });
      } finally {
        setAsking(false);
      }
    },
    [activeScene, cue, matchedDemo, messages, prefs.demoMode, prefs.preferredLang, speak]
  );

  const startVoiceQuestion = () => {
    setError('');
    stopSpeaking();
    if (!isSpeechRecognitionSupported()) {
      setError('Voice input is not supported in this browser. Type your question below.');
      return;
    }

    try {
      const rec = createSpeechRecognition(langLabelToBcp47(prefs.preferredLang));
      if (!rec) return;
      recognitionRef.current = rec;
      let capturedText = '';
      rec.onstart = () => {
        setListening(true);
        cue('start');
      };
      rec.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const piece = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) capturedText += piece;
          else interim += piece;
        }
        setQuestionInput((capturedText || interim).trim());
      };
      rec.onerror = () => {
        setListening(false);
        setError('Could not hear clearly. Please try again or type your question.');
      };
      rec.onend = () => {
        setListening(false);
        recognitionRef.current = null;
        if (capturedText.trim()) {
          void askQuestion(capturedText.trim());
        }
      };
      rec.start();
    } catch {
      setListening(false);
      setError('Could not start microphone. Type your question below.');
    }
  };

  return (
    <div className="min-h-screen bg-[var(--drishti-bg)] text-[var(--drishti-text)] pb-24">
      <AppHeader title="Ask My Surroundings" />

      <main id="main-content" tabIndex={-1} className="mx-auto max-w-6xl px-4 sm:px-6 py-8 outline-none">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left: Scene Context Panel */}
          <aside className="lg:col-span-5 space-y-4">
            <div className="overflow-hidden rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)]">
              <div className="relative aspect-[4/3] bg-[#101B35] flex items-center justify-center">
                {activeScene ? (
                  <img
                    src={activeScene.dataUrl}
                    alt={matchedDemo?.alt || activeScene.label}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="px-6 text-center text-white">
                    <Camera className="mx-auto h-10 w-10 text-[#38D9F5]" aria-hidden="true" />
                    <p className="mt-3 text-base font-semibold">No scene loaded yet</p>
                    <p className="mt-1 text-xs text-slate-300">
                      Capture in AI Vision, upload a photo, or choose a sample scene below.
                    </p>
                  </div>
                )}
                {activeScene && (
                  <div className="absolute left-3 top-3 rounded-lg bg-[#101B35]/90 px-3 py-1.5 text-xs font-semibold text-[#38D9F5] border border-white/15">
                    {activeScene.isDemo ? 'Sample Demo Scene' : 'Captured Scene'}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 p-4">
                <p className="truncate text-sm font-semibold text-[var(--drishti-text)]">
                  {activeScene?.label || 'Choose a photo to begin'}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => navigate('vision')}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--drishti-border)] px-3 text-xs font-semibold text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)]"
                  >
                    <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Camera</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--drishti-border)] px-3 text-xs font-semibold text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)]"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Upload</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleUpload}
                    className="sr-only"
                    aria-label="Upload scene image for questions"
                  />
                </div>
              </div>
            </div>

            {/* Quick sample selector */}
            <div>
              <h2 className="text-sm font-bold text-[var(--drishti-text)]">
                Switch Sample Scene
              </h2>
              <div className="mt-2.5 grid grid-cols-3 gap-2.5">
                {DEMO_SCENARIOS.slice(0, 3).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleSelectSample(s)}
                    className={`overflow-hidden rounded-xl border text-left transition-colors ${
                      activeScene?.id === s.id
                        ? 'border-2 border-[var(--drishti-navy)] high-contrast:border-[#38D9F5]'
                        : 'border-[var(--drishti-border)] hover:bg-[var(--drishti-surface-alt)]'
                    }`}
                  >
                    <img src={s.imageUrl} alt={s.alt} className="aspect-[4/3] w-full object-cover" />
                    <span className="block truncate px-2 py-1.5 text-[11px] font-semibold text-[var(--drishti-text)]">
                      {s.shortLabel}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* Right: Conversational Q&A */}
          <section
            aria-label="Conversation about your surroundings"
            className="flex flex-col rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] lg:col-span-7 min-h-[520px] max-h-[76vh]"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[var(--drishti-border)] px-5 py-4">
              <div>
                <h2 className="text-lg font-bold text-[var(--drishti-text)]">
                  Scene Conversation
                </h2>
                <p className="text-xs text-[var(--drishti-text-muted)]">
                  {prefs.demoMode && matchedDemo
                    ? 'Answering using labelled Sample Demo responses'
                    : 'Context-aware AI answers spoken aloud'}
                </p>
              </div>
              {messages.length > 0 && (
                <button
                  type="button"
                  data-explain-name="Clear Conversation History"
                  data-explain="Removes all messages from this scene conversation."
                  onClick={() => {
                    setMessages([]);
                    cue('click');
                    confirmActionSpoken('Conversation history cleared.');
                  }}
                  aria-label="Clear conversation history"
                  className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[var(--drishti-border)] text-[var(--drishti-text-muted)] hover:text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Messages list */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 thin-scroll" aria-live="polite">
              {messages.length === 0 && (
                <div className="py-8 text-center">
                  <p className="text-base font-semibold text-[var(--drishti-text)]">
                    Ask anything about the scene
                  </p>
                  <p className="mt-1.5 text-sm text-[var(--drishti-text-muted)]">
                    Try “What is in front of me?” or “Where is the bottle?” by voice or text.
                  </p>
                </div>
              )}

              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[var(--drishti-navy)] text-white'
                        : 'border border-[var(--drishti-border)] bg-[var(--drishti-bg)] text-[var(--drishti-text)]'
                    }`}
                  >
                    {msg.role === 'assistant' && msg.source && (
                      <p className="mb-1 text-[11px] font-semibold text-[var(--drishti-cyan-text)]">
                        {msg.source === 'demo' ? 'Sample Demo Answer' : 'DRISHTI AI'}
                      </p>
                    )}
                    <p>{msg.text}</p>
                    {msg.role === 'assistant' && (
                      <button
                        type="button"
                        onClick={() => speak(msg.text, { force: true })}
                        className="mt-2 inline-flex min-h-[32px] items-center gap-1.5 text-xs font-semibold text-[var(--drishti-cyan-text)] hover:underline underline-offset-4"
                      >
                        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Speak Again</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {asking && (
                <div className="flex justify-start">
                  <div className="inline-flex items-center gap-2 rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] px-4 py-3 text-sm text-[var(--drishti-text-muted)]">
                    <Loader2 className="h-4 w-4 animate-spin text-[var(--drishti-cyan-text)]" aria-hidden="true" />
                    <span>Checking the scene…</span>
                  </div>
                </div>
              )}
              <div ref={endRef} />
            </div>

            {error && (
              <div
                role="alert"
                className="mx-5 mb-3 flex items-start gap-2 rounded-xl border border-[var(--drishti-orange-border)] bg-[var(--drishti-orange-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--drishti-orange)]"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {/* Suggested prompts */}
            <div className="border-t border-[var(--drishti-border)] px-5 pt-3 flex flex-wrap gap-2">
              {suggestedQuestions.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={asking}
                  onClick={() => void askQuestion(prompt)}
                  className="min-h-[38px] rounded-lg border border-[var(--drishti-border)] bg-[var(--drishti-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)] transition-colors"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Composer */}
            <form
              className="flex items-center gap-2 p-4"
              onSubmit={(e) => {
                e.preventDefault();
                void askQuestion(questionInput);
              }}
            >
              <button
                type="button"
                onClick={listening ? () => recognitionRef.current?.stop() : startVoiceQuestion}
                aria-label={listening ? 'Stop voice input' : 'Ask question with microphone'}
                className={`flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-xl transition-colors ${
                  listening
                    ? 'bg-[#0b6e8a] text-white'
                    : 'bg-[var(--drishti-surface-alt)] text-[var(--drishti-text)] border border-[var(--drishti-border)] hover:opacity-90'
                }`}
              >
                {listening ? (
                  <MicOff className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Mic className="h-5 w-5" aria-hidden="true" />
                )}
              </button>

              <label htmlFor="ask-question-input" className="sr-only">
                Ask a question about the scene
              </label>
              <input
                id="ask-question-input"
                type="text"
                value={questionInput}
                onChange={(e) => setQuestionInput(e.target.value)}
                placeholder={listening ? 'Listening…' : 'Ask about this scene…'}
                className="min-h-[48px] flex-1 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] px-4 text-sm text-[var(--drishti-text)] placeholder:text-[var(--drishti-text-muted)]"
              />

              <button
                type="submit"
                disabled={asking || !questionInput.trim()}
                aria-label="Send question"
                className="flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-xl bg-[var(--drishti-navy)] text-white hover:bg-[var(--drishti-navy-soft)] disabled:opacity-50"
              >
                <Send className="h-5 w-5" aria-hidden="true" />
              </button>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}
