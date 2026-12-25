import { ArrowRight, AudioWaveform, Contrast, Headphones, Sparkles, Type, Volume2 } from 'lucide-react';
import { AppHeader } from './AppHeader';
import { useAccessibility } from '../context/AccessibilityContext';
import type { TextSize, VoiceName } from '../types/drishti';

const VOICE_OPTIONS: Array<{ value: VoiceName; label: string }> = [
  { value: 'Kore', label: 'Kore (Warm)' },
  { value: 'Puck', label: 'Puck (Bright)' },
  { value: 'Charon', label: 'Charon (Calm)' },
  { value: 'Fenrir', label: 'Fenrir (Deep)' },
  { value: 'Zephyr', label: 'Zephyr (Soft)' },
];

const LANGUAGES = ['English', 'Spanish', 'French', 'German', 'Hindi', 'Tamil', 'Arabic', 'Japanese', 'Portuguese'];

export function AccessibilitySetup() {
  const { prefs, updatePrefs, navigate, speak, cue } = useAccessibility();

  const textSizes: Array<{ value: TextSize; title: string; sample: string }> = [
    { value: 'normal', title: 'Standard', sample: '100% default scale' },
    { value: 'large', title: 'Large', sample: '112% comfortable reading' },
    { value: 'xlarge', title: 'Extra Large', sample: '125% low-vision scale' },
  ];

  const handleContinue = () => {
    cue('success');
    navigate('dashboard', { announceText: 'Opening Main Dashboard.' });
    speak(
      prefs.demoMode
        ? 'Welcome to DRISHTI AI Dashboard in Demo Mode. Five tools are ready to try with sample scenes.'
        : 'Welcome to DRISHTI AI Dashboard. Select AI Vision, Read Anything, Ask My Surroundings, Smart Navigation, or Voice Phone Assistant.',
      { force: true }
    );
  };

  return (
    <div className="min-h-screen bg-[var(--drishti-bg)] text-[var(--drishti-text)] pb-24">
      <AppHeader title="Accessibility Setup" backTo="landing" />

      <main id="main-content" tabIndex={-1} className="mx-auto max-w-3xl px-4 sm:px-6 py-10 sm:py-14 outline-none">
        <div>
          <p className="text-sm font-semibold text-[var(--drishti-cyan-text)]">
            Step 1 of 2 · Personalize Your Experience
          </p>
          <h1 className="mt-2 text-balance text-3xl font-bold tracking-tight text-[var(--drishti-text)] sm:text-4xl">
            Make DRISHTI AI comfortable for you.
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[var(--drishti-text-muted)]">
            Choose how you prefer to read and hear responses. Permissions for your camera,
            microphone, and GPS are only asked later when you open a tool.
          </p>
        </div>

        <div className="mt-8 space-y-6">
          {/* Text Size */}
          <section
            aria-labelledby="setup-text-heading"
            className="rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] p-6"
          >
            <div className="flex items-center gap-2.5">
              <Type className="h-5 w-5 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
              <h2 id="setup-text-heading" className="text-lg font-bold text-[var(--drishti-text)]">
                Text Size
              </h2>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Text size">
              {textSizes.map((item) => {
                const selected = prefs.textSize === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => {
                      updatePrefs({ textSize: item.value });
                      cue('click');
                    }}
                    className={`flex min-h-[76px] flex-col items-start justify-center rounded-xl border p-4 text-left transition-colors ${
                      selected
                        ? 'border-[var(--drishti-navy)] bg-[var(--drishti-navy)] text-white high-contrast:border-[#38D9F5]'
                        : 'border-[var(--drishti-border)] bg-[var(--drishti-bg)] text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)]'
                    }`}
                  >
                    <span className="text-base font-bold">{item.title}</span>
                    <span
                      className={`mt-1 text-xs ${
                        selected ? 'text-slate-200' : 'text-[var(--drishti-text-muted)]'
                      }`}
                    >
                      {item.sample}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Visual & Audio Toggles */}
          <section
            aria-labelledby="setup-prefs-heading"
            className="rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] p-6 space-y-3"
          >
            <h2 id="setup-prefs-heading" className="text-lg font-bold text-[var(--drishti-text)]">
              Display & Audio Preferences
            </h2>

            <button
              type="button"
              role="switch"
              aria-checked={prefs.highContrast}
              onClick={() => updatePrefs({ highContrast: !prefs.highContrast })}
              className="flex w-full min-h-[60px] items-center justify-between gap-4 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] px-4 py-3 text-left hover:bg-[var(--drishti-surface-alt)] transition-colors"
            >
              <span className="flex items-center gap-3">
                <Contrast className="h-5 w-5 text-[var(--drishti-cyan-text)] shrink-0" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-bold text-[var(--drishti-text)]">
                    High-Contrast Mode
                  </span>
                  <span className="block text-xs text-[var(--drishti-text-muted)]">
                    Pure dark canvas with high-contrast text and strong borders
                  </span>
                </span>
              </span>
              <span className="text-sm font-bold text-[var(--drishti-cyan-text)] shrink-0">
                {prefs.highContrast ? 'On' : 'Off'}
              </span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={prefs.autoSpeak}
              onClick={() => updatePrefs({ autoSpeak: !prefs.autoSpeak })}
              className="flex w-full min-h-[60px] items-center justify-between gap-4 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] px-4 py-3 text-left hover:bg-[var(--drishti-surface-alt)] transition-colors"
            >
              <span className="flex items-center gap-3">
                <Volume2 className="h-5 w-5 text-[var(--drishti-cyan-text)] shrink-0" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-bold text-[var(--drishti-text)]">
                    Auto Read Aloud
                  </span>
                  <span className="block text-xs text-[var(--drishti-text-muted)]">
                    Speak AI descriptions, answers, and directions automatically
                  </span>
                </span>
              </span>
              <span className="text-sm font-bold text-[var(--drishti-cyan-text)] shrink-0">
                {prefs.autoSpeak ? 'On' : 'Off'}
              </span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={prefs.useNaturalVoice}
              onClick={() => updatePrefs({ useNaturalVoice: !prefs.useNaturalVoice })}
              className="flex w-full min-h-[60px] items-center justify-between gap-4 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] px-4 py-3 text-left hover:bg-[var(--drishti-surface-alt)] transition-colors"
            >
              <span className="flex items-center gap-3">
                <AudioWaveform className="h-5 w-5 text-[var(--drishti-cyan-text)] shrink-0" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-bold text-[var(--drishti-text)]">
                    Natural AI Voice Output
                  </span>
                  <span className="block text-xs text-[var(--drishti-text-muted)]">
                    Uses natural spoken AI voices with seamless browser fallback
                  </span>
                </span>
              </span>
              <span className="text-sm font-bold text-[var(--drishti-cyan-text)] shrink-0">
                {prefs.useNaturalVoice ? 'On' : 'Off'}
              </span>
            </button>

            {prefs.useNaturalVoice && (
              <div className="rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface-alt)] px-4 py-3">
                <label htmlFor="setup-voice-select" className="block text-xs font-semibold text-[var(--drishti-text)]">
                  AI Voice Profile
                </label>
                <select
                  id="setup-voice-select"
                  value={prefs.voiceName}
                  onChange={(e) => updatePrefs({ voiceName: e.target.value as VoiceName })}
                  className="mt-2 min-h-[44px] w-full rounded-lg border border-[var(--drishti-border)] bg-[var(--drishti-bg)] px-3 text-sm text-[var(--drishti-text)]"
                >
                  {VOICE_OPTIONS.map((v) => (
                    <option key={v.value} value={v.value}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="button"
              role="switch"
              aria-checked={prefs.touchToExplain}
              onClick={() => {
                const next = !prefs.touchToExplain;
                updatePrefs({ touchToExplain: next, ...(!next ? { exploreByTouch: false } : {}) });
                speak(
                  next
                    ? 'Touch-to-Explain enabled. Focusing controls will read their name and purpose.'
                    : 'Touch-to-Explain paused.',
                  { force: true, priority: 'critical' }
                );
              }}
              className="flex w-full min-h-[60px] items-center justify-between gap-4 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] px-4 py-3 text-left hover:bg-[var(--drishti-surface-alt)] transition-colors"
            >
              <span className="flex items-center gap-3">
                <Headphones className="h-5 w-5 text-[var(--drishti-cyan-text)] shrink-0" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-bold text-[var(--drishti-text)]">
                    Touch-to-Explain Guidance
                  </span>
                  <span className="block text-xs text-[var(--drishti-text-muted)]">
                    Announces each button’s name and purpose when focused (Alt+T)
                  </span>
                </span>
              </span>
              <span className="text-sm font-bold text-[var(--drishti-cyan-text)] shrink-0">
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
                    ? 'Explore by Touch enabled. Tap once to hear what a button does; double-tap to open.'
                    : 'Explore by Touch disabled. Single tap opens controls directly.',
                  { force: true, priority: 'critical' }
                );
              }}
              className="flex w-full min-h-[60px] items-center justify-between gap-4 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] px-4 py-3 text-left hover:bg-[var(--drishti-surface-alt)] transition-colors"
            >
              <span className="flex items-center gap-3">
                <Volume2 className="h-5 w-5 text-[var(--drishti-cyan-text)] shrink-0" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-bold text-[var(--drishti-text)]">
                    Explore by Touch (Double-Tap Mode)
                  </span>
                  <span className="block text-xs text-[var(--drishti-text-muted)]">
                    First tap explains any control; double-tap activates like TalkBack
                  </span>
                </span>
              </span>
              <span className="text-sm font-bold text-[var(--drishti-cyan-text)] shrink-0">
                {prefs.exploreByTouch ? 'On' : 'Off'}
              </span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={prefs.soundCues}
              onClick={() => updatePrefs({ soundCues: !prefs.soundCues })}
              className="flex w-full min-h-[60px] items-center justify-between gap-4 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] px-4 py-3 text-left hover:bg-[var(--drishti-surface-alt)] transition-colors"
            >
              <span className="flex items-center gap-3">
                <Headphones className="h-5 w-5 text-[var(--drishti-cyan-text)] shrink-0" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-bold text-[var(--drishti-text)]">
                    Audio Feedback Chimes
                  </span>
                  <span className="block text-xs text-[var(--drishti-text-muted)]">
                    Gentle sound cues when voice listening starts or completes
                  </span>
                </span>
              </span>
              <span className="text-sm font-bold text-[var(--drishti-cyan-text)] shrink-0">
                {prefs.soundCues ? 'On' : 'Off'}
              </span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={prefs.demoMode}
              onClick={() => updatePrefs({ demoMode: !prefs.demoMode })}
              className="flex w-full min-h-[60px] items-center justify-between gap-4 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] px-4 py-3 text-left hover:bg-[var(--drishti-surface-alt)] transition-colors"
            >
              <span className="flex items-center gap-3">
                <Sparkles className="h-5 w-5 text-[var(--drishti-cyan-text)] shrink-0" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-bold text-[var(--drishti-text)]">
                    Start in Demo Mode
                  </span>
                  <span className="block text-xs text-[var(--drishti-text-muted)]">
                    Explore labelled sample images and responses without camera permissions
                  </span>
                </span>
              </span>
              <span className="text-sm font-bold text-[var(--drishti-cyan-text)] shrink-0">
                {prefs.demoMode ? 'On' : 'Off'}
              </span>
            </button>
          </section>

          {/* Voice Speed & Language */}
          <section
            aria-labelledby="setup-voice-heading"
            className="rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] p-6 grid gap-5 sm:grid-cols-2"
          >
            <div>
              <div className="flex items-center justify-between text-sm font-bold text-[var(--drishti-text)]">
                <label htmlFor="setup-speech-rate">Speech Speed</label>
                <span className="tabular-nums text-[var(--drishti-cyan-text)]">
                  {prefs.speechRate.toFixed(1)}x
                </span>
              </div>
              <input
                id="setup-speech-rate"
                type="range"
                min={0.7}
                max={1.6}
                step={0.1}
                value={prefs.speechRate}
                onChange={(e) => updatePrefs({ speechRate: Number(e.target.value) })}
                className="mt-3 h-3 w-full cursor-pointer accent-[#0b6e8a]"
              />
              <button
                type="button"
                onClick={() =>
                  speak('This is a sample of your chosen speaking speed in DRISHTI AI.', {
                    force: true,
                  })
                }
                className="mt-3 min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-[var(--drishti-border)] px-4 text-sm font-semibold text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)]"
              >
                <Volume2 className="h-4 w-4 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
                <span>Test Voice Audio</span>
              </button>
            </div>

            <div>
              <label
                htmlFor="setup-language"
                className="block text-sm font-bold text-[var(--drishti-text)]"
              >
                Preferred Spoken Language
              </label>
              <select
                id="setup-language"
                value={prefs.preferredLang}
                onChange={(e) => updatePrefs({ preferredLang: e.target.value })}
                className="mt-2 min-h-[48px] w-full rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] px-4 text-sm text-[var(--drishti-text)]"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>
          </section>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="min-h-[48px] rounded-xl px-4 text-sm font-semibold text-[var(--drishti-text-muted)] hover:text-[var(--drishti-text)] hover:underline underline-offset-4"
          >
            Skip for Now
          </button>
          <button
            type="button"
            onClick={handleContinue}
            className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-xl bg-[var(--drishti-navy)] px-7 py-3 text-base font-semibold text-white hover:bg-[var(--drishti-navy-soft)] transition-colors"
          >
            <span>Continue to Dashboard</span>
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </main>
    </div>
  );
}
