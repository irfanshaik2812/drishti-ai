import { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  MessageCircle,
  Navigation,
  Pause,
  Play,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';
import { DEMO_ROUTE_STEPS, DEMO_SCENARIOS } from '../data/demoData';

const ROOM_SAMPLE = DEMO_SCENARIOS.find((s) => s.id === 'demo-room') || DEMO_SCENARIOS[0];
const OCR_SAMPLE = DEMO_SCENARIOS.find((s) => s.id === 'demo-ocr') || DEMO_SCENARIOS[0];

interface WalkthroughStep {
  id: string;
  label: string;
  title: string;
  narration: string;
  caption: string;
  screen: 'vision' | 'ask' | 'read' | 'navigation' | 'dashboard';
  imageUrl?: string;
  icon: typeof Eye;
}

const WALKTHROUGH_STEPS: WalkthroughStep[] = [
  {
    id: 'vision',
    label: 'Step 1 of 5 · AI Vision',
    title: 'Understand a Room Through Sound',
    narration: `Sample demo walkthrough, step 1: AI Vision. ${ROOM_SAMPLE.visionResult.summary} ${ROOM_SAMPLE.visionResult.spatialLayout}`,
    caption: ROOM_SAMPLE.visionResult.summary,
    screen: 'vision',
    imageUrl: ROOM_SAMPLE.imageUrl,
    icon: Eye,
  },
  {
    id: 'ask',
    label: 'Step 2 of 5 · Ask My Surroundings',
    title: 'Ask Natural Follow-Up Questions',
    narration:
      'Step 2: Ask My Surroundings. The user asks: Where is the water bottle? DRISHTI AI answers: I can see a clear water bottle on the wooden table, slightly to your left.',
    caption:
      'Q: “Where is the bottle?” — A: “I can see a clear water bottle on the wooden table, slightly to your left.”',
    screen: 'ask',
    imageUrl: ROOM_SAMPLE.imageUrl,
    icon: MessageCircle,
  },
  {
    id: 'read',
    label: 'Step 3 of 5 · Read Anything OCR',
    title: 'Read Printed Medicine Labels Aloud',
    narration: `Step 3: Read Anything. ${OCR_SAMPLE.ocrResult?.spokenSummary || 'Sample medicine label reading ready.'}`,
    caption: OCR_SAMPLE.ocrResult?.spokenSummary || OCR_SAMPLE.visionResult.summary,
    screen: 'read',
    imageUrl: OCR_SAMPLE.imageUrl,
    icon: FileText,
  },
  {
    id: 'navigation',
    label: 'Step 4 of 5 · Smart Navigation',
    title: 'Spoken Turn-by-Turn Walking Guidance',
    narration: `Step 4: Smart Navigation. Illustrative walking cue: ${DEMO_ROUTE_STEPS[0].instruction} Then, ${DEMO_ROUTE_STEPS[1].instruction}`,
    caption: `${DEMO_ROUTE_STEPS[0].instruction} (${DEMO_ROUTE_STEPS[0].distanceMeters} m)`,
    screen: 'navigation',
    icon: Navigation,
  },
  {
    id: 'voice-guide',
    label: 'Step 5 of 5 · Voice-Guided Accessibility',
    title: 'Operate Every Screen Hands-Free',
    narration:
      'Step 5: Touch-to-Explain and Ask-to-Navigate. Focusing any button automatically explains its purpose. Ask What is on my screen, say Go back, or open any tool by voice without relying on sight.',
    caption:
      'Touch-to-Explain focus speech, optional Double-Tap Explore mode, and “What’s on my screen?” available everywhere.',
    screen: 'dashboard',
    icon: Sparkles,
  },
];

export function DemoWalkthrough() {
  const {
    demoWalkthroughOpen,
    setDemoWalkthroughOpen,
    navigate,
    updatePrefs,
    setCapturedScene,
    speak,
    stopSpeaking,
    cue,
  } = useAccessibility();

  const [stepIdx, setStepIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);

  const activateStep = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(WALKTHROUGH_STEPS.length - 1, idx));
      const step = WALKTHROUGH_STEPS[clamped];
      setStepIdx(clamped);

      updatePrefs({ demoMode: true });
      if (step.id === 'vision' || step.id === 'ask') {
        setCapturedScene({
          id: ROOM_SAMPLE.id,
          dataUrl: ROOM_SAMPLE.imageUrl,
          mimeType: 'image/jpeg',
          label: ROOM_SAMPLE.title,
          isDemo: true,
          demoScenarioId: ROOM_SAMPLE.id,
          description: ROOM_SAMPLE.visionResult,
        });
      }

      navigate(step.screen, { silent: true });
      cue('click');
      speak(step.narration, {
        force: true,
        priority: 'critical',
        onEnd: () => {
          if (autoPlay && clamped < WALKTHROUGH_STEPS.length - 1) {
            window.setTimeout(() => {
              setStepIdx((cur) => (cur === clamped ? clamped + 1 : cur));
            }, 900);
          }
        },
      });
    },
    [autoPlay, cue, navigate, setCapturedScene, speak, updatePrefs]
  );

  // Trigger narration whenever walkthrough opens or step changes via autoPlay
  useEffect(() => {
    if (!demoWalkthroughOpen) return;
    activateStep(stepIdx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demoWalkthroughOpen, stepIdx]);

  if (!demoWalkthroughOpen) return null;

  const current = WALKTHROUGH_STEPS[stepIdx];
  const Icon = current.icon;

  return (
    <div
      data-explore-bypass="true"
      className="fixed inset-x-0 bottom-0 z-50 flex justify-center p-3 sm:p-5 pointer-events-none"
      role="dialog"
      aria-modal="false"
      aria-label="Guided Sample Demo Walkthrough"
    >
      <div className="pointer-events-auto w-full max-w-3xl overflow-hidden rounded-2xl border-2 border-[#38D9F5] bg-[#101B35] text-white shadow-2xl">
        {/* Progress bar */}
        <div className="h-1 w-full bg-white/15" aria-hidden="true">
          <div
            className="h-full bg-[#38D9F5] transition-all duration-300"
            style={{ width: `${((stepIdx + 1) / WALKTHROUGH_STEPS.length) * 100}%` }}
          />
        </div>

        <div className="p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#38D9F5] text-[#101B35]">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#38D9F5]">
                  Guided Sample Walkthrough · {current.label}
                </p>
                <h2 className="mt-0.5 text-base sm:text-lg font-bold leading-snug">
                  {current.title}
                </h2>
              </div>
            </div>
            <button
              type="button"
              data-explore-bypass="true"
              onClick={() => {
                setDemoWalkthroughOpen(false);
                stopSpeaking();
              }}
              aria-label="Exit demo walkthrough"
              className="flex min-h-[42px] min-w-[42px] shrink-0 items-center justify-center rounded-xl border border-white/20 text-white hover:bg-white/10"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
            {current.imageUrl && (
              <img
                src={current.imageUrl}
                alt={current.title}
                className="h-16 w-24 shrink-0 rounded-lg object-cover border border-white/20 hidden sm:block"
              />
            )}
            <p className="text-xs sm:text-sm leading-relaxed text-slate-200">{current.caption}</p>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-explore-bypass="true"
                disabled={stepIdx === 0}
                onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                aria-label="Previous walkthrough step"
                className="inline-flex min-h-[42px] items-center gap-1 rounded-lg border border-white/20 px-3 text-xs font-semibold text-white hover:bg-white/10 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Prev</span>
              </button>

              <button
                type="button"
                data-explore-bypass="true"
                onClick={() => {
                  const next = !autoPlay;
                  setAutoPlay(next);
                  if (!next) stopSpeaking();
                  else activateStep(stepIdx);
                }}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#38D9F5] px-3.5 text-xs font-bold text-[#101B35] hover:bg-[#6be4f8]"
              >
                {autoPlay ? (
                  <>
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Auto-Play On</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Resume Tour</span>
                  </>
                )}
              </button>

              <button
                type="button"
                data-explore-bypass="true"
                onClick={() => speak(current.narration, { force: true, priority: 'critical' })}
                aria-label="Replay step narration"
                className="inline-flex min-h-[42px] items-center gap-1 rounded-lg border border-white/20 px-3 text-xs font-semibold text-white hover:bg-white/10"
              >
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Replay</span>
              </button>
            </div>

            {stepIdx < WALKTHROUGH_STEPS.length - 1 ? (
              <button
                type="button"
                data-explore-bypass="true"
                onClick={() => setStepIdx((i) => Math.min(WALKTHROUGH_STEPS.length - 1, i + 1))}
                className="inline-flex min-h-[42px] items-center gap-1 rounded-lg bg-white px-4 text-xs font-bold text-[#101B35] hover:bg-slate-100"
              >
                <span>Next Step</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                data-explore-bypass="true"
                onClick={() => {
                  setDemoWalkthroughOpen(false);
                  stopSpeaking();
                  navigate('dashboard');
                }}
                className="inline-flex min-h-[42px] items-center gap-1 rounded-lg bg-[#38D9F5] px-4 text-xs font-bold text-[#101B35]"
              >
                <span>Finish Tour</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
