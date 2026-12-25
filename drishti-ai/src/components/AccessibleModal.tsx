import { useEffect, useRef } from 'react';
import {
  X,
  Volume2,
  Contrast,
  Type,
  Sparkles,
  Headphones,
  Hand,
  MessageSquareText,
  ShieldAlert,
  AudioWaveform,
} from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';
import type { TextSize, VoiceName } from '../types/drishti';

const VOICE_OPTIONS: Array<{ value: VoiceName; label: string }> = [
  { value: 'Kore', label: 'Kore (Warm)' },
  { value: 'Puck', label: 'Puck (Bright)' },
  { value: 'Charon', label: 'Charon (Calm)' },
  { value: 'Fenrir', label: 'Fenrir (Deep)' },
  { value: 'Zephyr', label: 'Zephyr (Soft)' },
];

const LANGUAGES = [
  'English',
  'Spanish',
  'French',
  'German',
  'Hindi',
  'Tamil',
  'Arabic',
  'Japanese',
  'Portuguese',
];

export function AccessibleModal() {
  const {
    settingsOpen,
    setSettingsOpen,
    prefs,
    updatePrefs,
    speak,
    repeatExplanation,
    ttsLimited,
    cue,
  } = useAccessibility();
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (settingsOpen) {
      window.setTimeout(() => closeBtnRef.current?.focus(), 40);
    }
  }, [settingsOpen]);

  if (!settingsOpen) return null;

  const textOptions: Array<{ value: TextSize; label: string }> = [
    { value: 'normal', label: 'Standard' },
    { value: 'large', label: 'Large' },
    { value: 'xlarge', label: 'Extra Large' },
  ];

  return (
    <div
      data-explore-bypass="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="a11y-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) setSettingsOpen(false);
      }}
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] p-6 shadow-2xl thin-scroll">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--drishti-border)] pb-4">
          <div>
            <h2 id="a11y-modal-title" className="text-xl font-bold text-[var(--drishti-text)]">
              Accessibility Settings
            </h2>
            <p className="mt-1 text-sm text-[var(--drishti-text-muted)]">
              Adjust voice guidance, double-tap exploration, contrast, and text size anytime.
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={() => setSettingsOpen(false)}
            aria-label="Close accessibility settings"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--drishti-border)] text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)] transition-colors"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-6">
          {/* Text Size */}
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--drishti-text)]">
              <Type className="h-4 w-4 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
              <span>Text Size</span>
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Text size">
              {textOptions.map((opt) => {
                const active = prefs.textSize === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      updatePrefs({ textSize: opt.value });
                      cue('click');
                      speak(`Text size set to ${opt.label}.`, { force: true, priority: 'critical' });
                    }}
                    className={`min-h-[48px] rounded-xl border px-3 text-sm font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[var(--drishti-navy)] bg-[var(--drishti-navy)] text-white high-contrast:border-[#38D9F5]'
                        : 'border-[var(--drishti-border)] bg-[var(--drishti-surface)] text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Voice Guidance Toggles */}
          <div className="space-y-3">
            <p className="text-xs font-semibold text-[var(--drishti-text-muted)]">
              Voice-Guided Navigation
            </p>

            <button
              type="button"
              role="switch"
              aria-checked={prefs.touchToExplain}
              onClick={() => {
                const next = !prefs.touchToExplain;
                updatePrefs({ touchToExplain: next, ...(!next ? { exploreByTouch: false } : {}) });
                speak(
                  next
                    ? 'Touch-to-Explain enabled. Focusing any control will announce its name and purpose.'
                    : 'Touch-to-Explain automatic announcements turned off.',
                  { force: true, priority: 'critical' }
                );
              }}
              className="flex w-full min-h-[56px] items-center justify-between gap-4 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-4 py-3 text-left hover:bg-[var(--drishti-surface-alt)] transition-colors"
            >
              <span className="flex items-center gap-3">
                <MessageSquareText className="h-5 w-5 text-[var(--drishti-cyan-text)] shrink-0" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-semibold text-[var(--drishti-text)]">
                    Touch-to-Explain (Focus Announcements)
                  </span>
                  <span className="block text-xs text-[var(--drishti-text-muted)]">
                    Automatically explains buttons and cards when focused (Alt+T)
                  </span>
                </span>
              </span>
              <span className="text-sm font-bold text-[var(--drishti-cyan-text)] whitespace-nowrap shrink-0">
                {prefs.touchToExplain ? 'On' : 'Off'}
              </span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={prefs.exploreByTouch}
              onClick={() => {
                const next = !prefs.exploreByTouch;
                updatePrefs({ exploreByTouch: next, ...(next ? { touchToExplain: true } : {}) });
                speak(
                  next
                    ? 'Explore by Touch enabled. First tap explains a control; double-tap opens it.'
                    : 'Explore by Touch disabled. Single tap opens controls directly.',
                  { force: true, priority: 'critical' }
                );
              }}
              className="flex w-full min-h-[56px] items-center justify-between gap-4 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-4 py-3 text-left hover:bg-[var(--drishti-surface-alt)] transition-colors"
            >
              <span className="flex items-center gap-3">
                <Hand className="h-5 w-5 text-[var(--drishti-cyan-text)] shrink-0" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-semibold text-[var(--drishti-text)]">
                    Explore by Touch (Double-Tap Mode)
                  </span>
                  <span className="block text-xs text-[var(--drishti-text-muted)]">
                    First tap announces purpose; double-tap activates like TalkBack
                  </span>
                </span>
              </span>
              <span className="text-sm font-bold text-[var(--drishti-cyan-text)] whitespace-nowrap shrink-0">
                {prefs.exploreByTouch ? 'On' : 'Off'}
              </span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={prefs.confirmBeforeAction}
              onClick={() => {
                const next = !prefs.confirmBeforeAction;
                updatePrefs({ confirmBeforeAction: next });
                speak(
                  next
                    ? 'Spoken action confirmations turned on.'
                    : 'Spoken action confirmations turned off.',
                  { force: true, priority: 'critical' }
                );
              }}
              className="flex w-full min-h-[56px] items-center justify-between gap-4 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-4 py-3 text-left hover:bg-[var(--drishti-surface-alt)] transition-colors"
            >
              <span className="flex items-center gap-3">
                <ShieldAlert className="h-5 w-5 text-[var(--drishti-cyan-text)] shrink-0" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-semibold text-[var(--drishti-text)]">
                    Spoken Action Confirmations
                  </span>
                  <span className="block text-xs text-[var(--drishti-text-muted)]">
                    Announces before major actions like starting camera or clearing chat
                  </span>
                </span>
              </span>
              <span className="text-sm font-bold text-[var(--drishti-cyan-text)] whitespace-nowrap shrink-0">
                {prefs.confirmBeforeAction ? 'On' : 'Off'}
              </span>
            </button>
          </div>

          {/* Display & Audio Toggles */}
          <div className="space-y-3">
            <p className="text-xs font-semibold text-[var(--drishti-text-muted)]">
              Display & Audio
            </p>
            <button
              type="button"
              role="switch"
              aria-checked={prefs.highContrast}
              onClick={() => {
                const next = !prefs.highContrast;
                updatePrefs({ highContrast: next });
                speak(next ? 'High contrast mode turned on.' : 'High contrast mode turned off.', {
                  force: true,
                  priority: 'critical',
                });
              }}
              className="flex w-full min-h-[56px] items-center justify-between gap-4 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-4 py-3 text-left hover:bg-[var(--drishti-surface-alt)] transition-colors"
            >
              <span className="flex items-center gap-3">
                <Contrast className="h-5 w-5 text-[var(--drishti-cyan-text)] shrink-0" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-semibold text-[var(--drishti-text)]">
                    High-Contrast Mode
                  </span>
                  <span className="block text-xs text-[var(--drishti-text-muted)]">
                    Stronger borders and dark background (Alt+C)
                  </span>
                </span>
              </span>
              <span className="text-sm font-bold text-[var(--drishti-cyan-text)] whitespace-nowrap shrink-0">
                {prefs.highContrast ? 'On' : 'Off'}
              </span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={prefs.autoSpeak}
              onClick={() => {
                const next = !prefs.autoSpeak;
                updatePrefs({ autoSpeak: next });
                speak(next ? 'Auto read aloud enabled.' : 'Auto read aloud paused.', {
                  force: true,
                  priority: 'critical',
                });
              }}
              className="flex w-full min-h-[56px] items-center justify-between gap-4 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-4 py-3 text-left hover:bg-[var(--drishti-surface-alt)] transition-colors"
            >
              <span className="flex items-center gap-3">
                <Volume2 className="h-5 w-5 text-[var(--drishti-cyan-text)] shrink-0" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-semibold text-[var(--drishti-text)]">
                    Auto Read Aloud
                  </span>
                  <span className="block text-xs text-[var(--drishti-text-muted)]">
                    Automatically speak AI answers and page arrivals
                  </span>
                </span>
              </span>
              <span className="text-sm font-bold text-[var(--drishti-cyan-text)] whitespace-nowrap shrink-0">
                {prefs.autoSpeak ? 'On' : 'Off'}
              </span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={prefs.useNaturalVoice}
              onClick={() => {
                const next = !prefs.useNaturalVoice;
                updatePrefs({ useNaturalVoice: next });
                speak(
                  next
                    ? 'Natural AI voice enabled with automatic browser fallback.'
                    : 'Switched to instant built-in browser voice.',
                  { force: true, priority: 'critical' }
                );
              }}
              className="flex w-full min-h-[56px] items-center justify-between gap-4 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-4 py-3 text-left hover:bg-[var(--drishti-surface-alt)] transition-colors"
            >
              <span className="flex items-center gap-3">
                <AudioWaveform className="h-5 w-5 text-[var(--drishti-cyan-text)] shrink-0" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-semibold text-[var(--drishti-text)]">
                    Natural AI Voice Output
                  </span>
                  <span className="block text-xs text-[var(--drishti-text-muted)]">
                    Human-like spoken descriptions with automatic browser fallback
                  </span>
                </span>
              </span>
              <span className="text-sm font-bold text-[var(--drishti-cyan-text)] whitespace-nowrap shrink-0">
                {prefs.useNaturalVoice ? 'On' : 'Off'}
              </span>
            </button>

            {prefs.useNaturalVoice && (
              <div className="rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface-alt)] px-4 py-3">
                <label
                  htmlFor="modal-voice-select"
                  className="block text-xs font-semibold text-[var(--drishti-text)]"
                >
                  AI Voice Profile
                </label>
                <select
                  id="modal-voice-select"
                  value={prefs.voiceName}
                  onChange={(e) => updatePrefs({ voiceName: e.target.value as VoiceName })}
                  className="mt-2 min-h-[44px] w-full rounded-lg border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-3 text-sm text-[var(--drishti-text)]"
                >
                  {VOICE_OPTIONS.map((v) => (
                    <option key={v.value} value={v.value}>
                      {v.label}
                    </option>
                  ))}
                </select>
                {ttsLimited && (
                  <p className="mt-2 text-xs leading-relaxed text-[var(--drishti-text-muted)]">
                    Daily AI voice limit reached for now—using your browser&apos;s built-in voice
                    automatically with no interruption.
                  </p>
                )}
              </div>
            )}

            <button
              type="button"
              role="switch"
              aria-checked={prefs.soundCues}
              onClick={() => {
                const next = !prefs.soundCues;
                updatePrefs({ soundCues: next });
                if (next) cue('success');
              }}
              className="flex w-full min-h-[56px] items-center justify-between gap-4 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-4 py-3 text-left hover:bg-[var(--drishti-surface-alt)] transition-colors"
            >
              <span className="flex items-center gap-3">
                <Headphones className="h-5 w-5 text-[var(--drishti-cyan-text)] shrink-0" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-semibold text-[var(--drishti-text)]">
                    Audio Feedback Chimes
                  </span>
                  <span className="block text-xs text-[var(--drishti-text-muted)]">
                    Subtle tones when voice listening starts or completes
                  </span>
                </span>
              </span>
              <span className="text-sm font-bold text-[var(--drishti-cyan-text)] whitespace-nowrap shrink-0">
                {prefs.soundCues ? 'On' : 'Off'}
              </span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={prefs.demoMode}
              onClick={() => {
                const next = !prefs.demoMode;
                updatePrefs({ demoMode: next });
                speak(
                  next
                    ? 'Demo mode enabled. Sample scenes and clearly labelled sample responses are ready.'
                    : 'Demo mode disabled. Live camera and AI endpoints will be used.',
                  { force: true, priority: 'critical' }
                );
              }}
              className="flex w-full min-h-[56px] items-center justify-between gap-4 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-4 py-3 text-left hover:bg-[var(--drishti-surface-alt)] transition-colors"
            >
              <span className="flex items-center gap-3">
                <Sparkles className="h-5 w-5 text-[var(--drishti-cyan-text)] shrink-0" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-semibold text-[var(--drishti-text)]">
                    Demo Mode (Sample Scenarios)
                  </span>
                  <span className="block text-xs text-[var(--drishti-text-muted)]">
                    Use sample images and labelled sample AI outputs without camera access
                  </span>
                </span>
              </span>
              <span className="text-sm font-bold text-[var(--drishti-cyan-text)] whitespace-nowrap shrink-0">
                {prefs.demoMode ? 'On' : 'Off'}
              </span>
            </button>
          </div>

          {/* Speech Rate */}
          <div>
            <div className="flex items-center justify-between text-sm font-semibold text-[var(--drishti-text)]">
              <label htmlFor="modal-speech-rate">Speech Speed</label>
              <span className="tabular-nums text-[var(--drishti-cyan-text)]">
                {prefs.speechRate.toFixed(1)}x
              </span>
            </div>
            <input
              id="modal-speech-rate"
              type="range"
              min={0.7}
              max={1.6}
              step={0.1}
              value={prefs.speechRate}
              onChange={(e) => updatePrefs({ speechRate: Number(e.target.value) })}
              className="mt-2 h-3 w-full cursor-pointer accent-[#0b6e8a]"
            />
          </div>

          {/* Preferred Language */}
          <div>
            <label
              htmlFor="modal-language-select"
              className="block text-sm font-semibold text-[var(--drishti-text)]"
            >
              Spoken Language
            </label>
            <select
              id="modal-language-select"
              value={prefs.preferredLang}
              onChange={(e) => updatePrefs({ preferredLang: e.target.value })}
              className="mt-2 min-h-[48px] w-full rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-4 text-sm text-[var(--drishti-text)]"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>

          {/* Keyboard shortcuts guide */}
          <div className="rounded-xl bg-[var(--drishti-surface-alt)] p-4 text-xs text-[var(--drishti-text-muted)]">
            <p className="font-semibold text-[var(--drishti-text)]">Keyboard Shortcuts</p>
            <p className="mt-1.5 leading-relaxed">
              Alt+V Voice Assistant · Alt+W Describe Page · Alt+E Repeat Explanation · Alt+T
              Touch-to-Explain · Alt+B Go Back · Alt+H Dashboard · Alt+1–5 Tools · Alt+C Contrast ·
              Alt+R Repeat Audio · Esc Stop Audio
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-[var(--drishti-border)] pt-4">
          <button
            type="button"
            onClick={repeatExplanation}
            className="min-h-[44px] rounded-xl border border-[var(--drishti-border)] px-4 py-2 text-sm font-semibold text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)] transition-colors whitespace-nowrap"
          >
            Repeat Explanation
          </button>
          <button
            type="button"
            onClick={() =>
              speak('Welcome to DRISHTI AI. Voice-guided navigation and audio preferences are ready.', {
                force: true,
                priority: 'critical',
              })
            }
            className="min-h-[44px] rounded-xl border border-[var(--drishti-border)] px-4 py-2 text-sm font-semibold text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)] transition-colors whitespace-nowrap"
          >
            Test Audio
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(false)}
            className="min-h-[44px] rounded-xl bg-[var(--drishti-navy)] px-5 py-2 text-sm font-semibold text-white hover:bg-[var(--drishti-navy-soft)] transition-colors whitespace-nowrap"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
