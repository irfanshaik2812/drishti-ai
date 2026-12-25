import { ArrowLeft, HelpCircle, Settings, VolumeX } from 'lucide-react';
import { DrishtiLogo } from './DrishtiLogo';
import { useAccessibility } from '../context/AccessibilityContext';

interface AppHeaderProps {
  title: string;
  backTo?: 'landing' | 'dashboard';
}

export function AppHeader({ title, backTo = 'dashboard' }: AppHeaderProps) {
  const {
    navigate,
    goBack,
    setSettingsOpen,
    isSpeaking,
    stopSpeaking,
    speakScreenSummary,
    prefs,
    updatePrefs,
    speak,
  } = useAccessibility();

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--drishti-border)] bg-[var(--drishti-surface)]/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 sm:gap-3 px-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          {backTo === 'dashboard' ? (
            <button
              type="button"
              onClick={goBack}
              aria-label="Go back to previous page"
              data-explain-name="Go Back"
              data-explain="Returns to the previous page you visited."
              className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-[var(--drishti-border)] text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)] transition-colors"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('landing')}
              aria-label="DRISHTI AI Home"
              data-explain-name="DRISHTI AI Home"
              data-explain="Returns to the main welcome page."
              className="shrink-0 rounded-lg focus-visible:outline-offset-4"
            >
              <DrishtiLogo variant="compact" />
            </button>
          )}
          {backTo === 'dashboard' && (
            <h1 className="truncate font-display text-base sm:text-lg font-bold text-[var(--drishti-text)]">
              {title}
            </h1>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {isSpeaking && (
            <button
              type="button"
              data-explore-bypass="true"
              onClick={stopSpeaking}
              aria-label="Stop reading aloud"
              data-explain-name="Stop Audio"
              data-explain="Immediately stops all spoken announcements."
              className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface-alt)] px-2.5 sm:px-3 text-xs font-semibold text-[var(--drishti-text)] hover:opacity-90 whitespace-nowrap"
            >
              <VolumeX className="h-4 w-4 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
              <span className="hidden sm:inline">Stop</span>
            </button>
          )}
          <button
            type="button"
            data-explore-bypass="true"
            onClick={speakScreenSummary}
            aria-label="Describe what is on this screen (Alt+W)"
            data-explain-name="What's on My Screen"
            data-explain="Reads out the current page, available features, and buttons."
            className="flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-2.5 text-xs font-semibold text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)] transition-colors whitespace-nowrap"
          >
            <HelpCircle className="h-5 w-5 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
            <span className="hidden md:inline">Explain Page</span>
          </button>
          <button
            type="button"
            role="switch"
            aria-checked={prefs.demoMode}
            data-explain-name="Demo Mode"
            data-explain="Switches between clearly labelled sample scenes and live camera AI."
            onClick={() => {
              const next = !prefs.demoMode;
              updatePrefs({ demoMode: next });
              speak(
                next
                  ? 'Demo mode turned on. Sample scenes are ready.'
                  : 'Demo mode turned off. Live camera and AI mode is active.',
                { force: true, priority: 'critical' }
              );
            }}
            className={`min-h-[44px] rounded-xl border px-2.5 sm:px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
              prefs.demoMode
                ? 'border-[#0b6e8a] bg-[#101B35] text-[#38D9F5]'
                : 'border-[var(--drishti-border)] bg-[var(--drishti-surface)] text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)]'
            }`}
          >
            {prefs.demoMode ? 'Demo On' : 'Demo Off'}
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Open accessibility settings"
            data-explain-name="Accessibility Settings"
            data-explain="Opens contrast, text size, Touch-to-Explain, double-tap mode, and speech speed controls."
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--drishti-border)] text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)] transition-colors"
          >
            <Settings className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}
