import { DrishtiLogo } from './DrishtiLogo';
import { useAccessibility } from '../context/AccessibilityContext';

export function GlobalFooter() {
  const { activeScreen, navigate } = useAccessibility();

  return (
    <footer
      aria-label="Site footer"
      className="border-t border-[var(--drishti-border)] bg-[var(--drishti-surface)] text-[var(--drishti-text-muted)]"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 sm:px-6 py-8 md:flex-row md:items-center md:justify-between">
        <div>
          <DrishtiLogo variant="compact" />
          <p className="mt-2 text-xs leading-relaxed text-[var(--drishti-text-muted)]">
            Your World, Understood Through Sound · Accessibility companion supplementing traditional
            mobility aids.
          </p>
        </div>

        <div className="flex flex-col items-start md:items-end gap-2">
          <p className="text-xs font-bold tracking-[0.14em] text-[var(--drishti-text)]">
            MADE BY TEAM THE CONSORTIUM
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              data-explain-name="Footer Dashboard Link"
              data-explain="Returns to the main DRISHTI AI dashboard."
              className="hover:text-[var(--drishti-text)] hover:underline underline-offset-4"
            >
              Dashboard
            </button>
            {activeScreen === 'landing' && (
              <>
                <a href="#features" className="hover:text-[var(--drishti-text)] hover:underline underline-offset-4">
                  Features
                </a>
                <a href="#accessibility" className="hover:text-[var(--drishti-text)] hover:underline underline-offset-4">
                  Accessibility
                </a>
              </>
            )}
            <button
              type="button"
              onClick={() => navigate('companion')}
              data-explain-name="Footer Personal Companion Link"
              data-explain="Opens your Personal AI Companion and saved preferences."
              className="hover:text-[var(--drishti-text)] hover:underline underline-offset-4"
            >
              Preferences
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
