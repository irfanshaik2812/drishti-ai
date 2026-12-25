import { useEffect, useRef, useState } from 'react';
import { Volume2, X } from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';
import { buildElementExplanation, isInteractiveElement } from '../utils/screenGuide';

/**
 * Global Touch-to-Explain & Explore-by-Touch controller.
 * - On keyboard focus (focusin), announces the control's accessible name & purpose
 *   using non-interrupting 'hint' priority speech (deduplicated).
 * - When Explore by Touch (Double-Tap Mode) is enabled, the first tap on any
 *   button/link/card speaks its explanation and waits for a second tap within 4s
 *   to activate — matching TalkBack ergonomics without blocking normal users when off.
 */
export function VoiceGuideController() {
  const { prefs, speak, recordExplanation, cue, repeatExplanation } = useAccessibility();
  const lastTapRef = useRef<{ el: HTMLElement | null; time: number }>({ el: null, time: 0 });
  const [activeHintBanner, setActiveHintBanner] = useState<string>('');
  const bannerTimerRef = useRef<number | null>(null);

  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;

  useEffect(() => {
    const showHint = (text: string) => {
      if (!prefsRef.current.exploreByTouch) return;
      setActiveHintBanner(text);
      if (bannerTimerRef.current) {
        window.clearTimeout(bannerTimerRef.current);
      }
      bannerTimerRef.current = window.setTimeout(() => {
        setActiveHintBanner('');
      }, 4500);
    };

    const handleFocusIn = (e: FocusEvent) => {
      if (!prefsRef.current.touchToExplain) return;
      const el = isInteractiveElement(e.target);
      if (!el) return;
      // Ignore programmatic focus onto main container
      if (el.id === 'main-content') return;

      const explanation = buildElementExplanation(el, prefsRef.current.exploreByTouch);
      if (!explanation) return;
      recordExplanation(explanation);
      speak(explanation, { priority: 'hint', force: true });
      showHint(explanation);
    };

    const handleClickCapture = (e: MouseEvent) => {
      if (!prefsRef.current.exploreByTouch) return;
      // Allow bypassing inside controls explicitly opting out (e.g., banner close / repeat / voice stop)
      const target = e.target;
      if (target instanceof Element && target.closest('[data-explore-bypass="true"]')) {
        return;
      }

      const el = isInteractiveElement(target);
      if (!el) return;

      // Never block text inputs/selects from receiving keyboard input
      const tag = el.tagName.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') {
        const explanation = buildElementExplanation(el, false);
        if (explanation) {
          recordExplanation(explanation);
          speak(explanation, { priority: 'hint', force: true });
        }
        return;
      }

      const now = Date.now();
      const isSecondTap = lastTapRef.current.el === el && now - lastTapRef.current.time < 4200;

      if (!isSecondTap) {
        e.preventDefault();
        e.stopPropagation();
        lastTapRef.current = { el, time: now };
        const explanation = buildElementExplanation(el, true);
        if (explanation) {
          cue('click');
          recordExplanation(explanation);
          speak(explanation, { priority: 'hint', force: true });
          showHint(explanation);
        }
        return;
      }

      // Second tap activates the control normally
      lastTapRef.current = { el: null, time: 0 };
      setActiveHintBanner('');
    };

    document.addEventListener('focusin', handleFocusIn, true);
    document.addEventListener('click', handleClickCapture, true);
    return () => {
      document.removeEventListener('focusin', handleFocusIn, true);
      document.removeEventListener('click', handleClickCapture, true);
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    };
  }, [cue, recordExplanation, speak]);

  if (!prefs.exploreByTouch || !activeHintBanner) return null;

  return (
    <div
      data-explore-bypass="true"
      className="fixed bottom-22 left-4 right-20 z-40 mx-auto max-w-md rounded-xl border-2 border-[#38D9F5] bg-[#101B35] px-4 py-3 text-white shadow-xl"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2 text-xs leading-relaxed">
          <Volume2 className="mt-0.5 h-4 w-4 shrink-0 text-[#38D9F5]" aria-hidden="true" />
          <span>{activeHintBanner}</span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            data-explore-bypass="true"
            onClick={repeatExplanation}
            aria-label="Repeat last explanation"
            className="min-h-[32px] rounded-lg bg-white/10 px-2 text-[11px] font-semibold text-[#38D9F5] hover:bg-white/20"
          >
            Repeat
          </button>
          <button
            type="button"
            data-explore-bypass="true"
            onClick={() => setActiveHintBanner('')}
            aria-label="Dismiss hint"
            className="flex min-h-[32px] min-w-[32px] items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
