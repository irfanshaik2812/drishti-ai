import { motion } from 'framer-motion';
import {
  ArrowRight,
  Eye,
  FileText,
  MessageCircle,
  Navigation,
  Mic,
  Volume2,
  ShieldCheck,
  Smartphone,
  Keyboard,
  Globe,
  Ear,
  Layers,
} from 'lucide-react';
import { DrishtiLogo } from './DrishtiLogo';
import { useAccessibility } from '../context/AccessibilityContext';
import { ACCESSIBILITY_LIFESTYLE_IMAGE, HERO_COMPANION_IMAGE } from '../data/demoData';
import type { FeatureId } from '../types/drishti';

const CORE_FEATURES: Array<{
  id: FeatureId;
  num: string;
  title: string;
  summary: string;
  detail: string;
  icon: typeof Eye;
  wide?: boolean;
}> = [
  {
    id: 'vision',
    num: '01',
    title: 'AI Vision',
    summary: 'Point your camera to hear clear spatial descriptions of any room, street, or object.',
    detail: 'Left, right, ahead, and background cues spoken calmly.',
    icon: Eye,
    wide: true,
  },
  {
    id: 'read',
    num: '02',
    title: 'Read Anything',
    summary: 'Extract printed text from medicine labels, mail, menus, or signs and listen aloud.',
    detail: 'Pause, resume, replay, and multi-language reading.',
    icon: FileText,
  },
  {
    id: 'ask',
    num: '03',
    title: 'Ask My Surroundings',
    summary: 'Have a natural voice conversation about the exact photo you just captured.',
    detail: 'Follow-up questions like “Where is the water bottle?”',
    icon: MessageCircle,
  },
  {
    id: 'navigation',
    num: '04',
    title: 'Smart Navigation',
    summary: 'Voice-based walking directions with spoken turn prompts and Google Maps routing.',
    detail: 'Designed to complement traditional canes and guide dogs.',
    icon: Navigation,
  },
  {
    id: 'assistant',
    num: '05',
    title: 'Voice Phone Assistant',
    summary: 'Navigate DRISHTI AI hands-free with global voice commands from every screen.',
    detail: 'Switch contrast, adjust text size, or hear the time.',
    icon: Mic,
    wide: true,
  },
];

const TECH_STEPS = [
  {
    step: '01',
    title: 'Capture or Speak',
    description: 'Take a camera frame, upload a printed page, or speak a natural question using the floating mic.',
  },
  {
    step: '02',
    title: 'Understand Context',
    description: 'Multimodal vision and OCR models analyze spatial layout, text, and follow-up references securely on the server.',
  },
  {
    step: '03',
    title: 'Speak Clearly',
    description: 'Responses are formatted for natural listening with pause, replay, adjustable speed, and screen-reader sync.',
  },
  {
    step: '04',
    title: 'Continue Exploring',
    description: 'Ask follow-up questions about the same scene or switch straight to navigation without re-starting.',
  },
];

export function LandingPage() {
  const { navigate, speak, updatePrefs, setDemoWalkthroughOpen } = useAccessibility();

  const handleStartExploring = () => {
    navigate('setup', { announceText: 'Opening Accessibility Setup.' });
  };

  const handleTryDemo = () => {
    updatePrefs({ demoMode: true });
    navigate('dashboard', { announceText: 'Demo mode enabled. Opening Main Dashboard.' });
    speak('Demo mode enabled. Choose any tool to try sample scenes and spoken responses.', {
      force: true,
    });
  };

  const handleFeatureLaunch = (id: FeatureId) => {
    navigate(id);
  };

  return (
    <div className="min-h-screen bg-[var(--drishti-bg)] text-[var(--drishti-text)]">
      {/* Top Bar Contract: 3 zones only */}
      <header className="sticky top-0 z-30 border-b border-[var(--drishti-border)] bg-[var(--drishti-surface)]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 py-3">
          {/* Zone 1: Brand mark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="shrink-0 whitespace-nowrap rounded-lg focus-visible:outline-offset-4"
            aria-label="DRISHTI AI Home"
          >
            <DrishtiLogo variant="compact" />
          </a>

          {/* Zone 2: 4 single-line nav links */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6 text-sm font-medium text-[var(--drishti-text-muted)]">
            <a href="#challenges" className="hover:text-[var(--drishti-text)] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">
              Challenge
            </a>
            <a href="#features" className="hover:text-[var(--drishti-text)] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#technology" className="hover:text-[var(--drishti-text)] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">
              Technology
            </a>
            <a href="#accessibility" className="hover:text-[var(--drishti-text)] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0">
              Accessibility
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            type="button"
            onClick={handleStartExploring}
            className="min-h-[44px] shrink-0 whitespace-nowrap rounded-xl bg-[var(--drishti-navy)] px-4 sm:px-5 py-2 text-sm font-semibold text-white hover:bg-[var(--drishti-navy-soft)] transition-colors"
          >
            Start Exploring
          </button>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="outline-none">
        {/* Hero Split */}
        <section id="top" className="bg-[var(--drishti-surface)] border-b border-[var(--drishti-border)]">
          <div className="mx-auto grid max-w-6xl items-stretch gap-8 px-4 sm:px-6 py-12 sm:py-16 lg:grid-cols-12 lg:gap-10 lg:py-20">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col justify-center lg:col-span-6"
            >
              <p className="text-sm font-semibold text-[var(--drishti-cyan-text)]">
                Your World, Understood Through Sound
              </p>
              <h1 className="mt-3 text-balance text-4xl font-bold leading-[1.1] tracking-tight text-[var(--drishti-text)] sm:text-5xl lg:text-[3.25rem]">
                Experience the World Beyond Sight.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--drishti-text-muted)] sm:text-lg">
                An intelligent AI companion that helps you understand your surroundings through the
                power of sound—describing rooms, reading printed labels, answering scene questions,
                and guiding daily routes by voice.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleStartExploring}
                  className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[var(--drishti-navy)] px-6 py-3 text-base font-semibold text-white hover:bg-[var(--drishti-navy-soft)] transition-colors whitespace-nowrap"
                >
                  <span>Start Exploring</span>
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </button>
                <a
                  href="#features"
                  className="inline-flex min-h-[52px] items-center justify-center rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-5 py-3 text-base font-semibold text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)] transition-colors whitespace-nowrap"
                >
                  Discover Features
                </a>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[var(--drishti-text-muted)]">
                <button
                  type="button"
                  data-explain-name="Run Guided Demo Walkthrough"
                  data-explain="Starts an automated 5-step narrated tour across AI Vision, Q&A, OCR, Navigation, and Voice Guidance."
                  onClick={() => setDemoWalkthroughOpen(true)}
                  className="font-semibold text-[var(--drishti-cyan-text)] hover:underline underline-offset-4 whitespace-nowrap"
                >
                  Run Guided Demo Walkthrough
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  data-explain-name="Try Demo Mode"
                  data-explain="Opens the main dashboard with sample images and labelled sample AI outputs."
                  onClick={handleTryDemo}
                  className="font-medium text-[var(--drishti-text)] hover:underline underline-offset-4 whitespace-nowrap"
                >
                  Open Demo Dashboard
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() =>
                    speak(
                      'Welcome to DRISHTI AI. Your world, understood through sound. Press Start Exploring to configure your reading speed and contrast, or open Demo Mode to test sample scenes.',
                      { force: true }
                    )
                  }
                  className="inline-flex items-center gap-1.5 font-medium text-[var(--drishti-text)] hover:underline underline-offset-4 whitespace-nowrap"
                >
                  <Volume2 className="h-4 w-4 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
                  <span>Hear welcome message</span>
                </button>
              </div>
            </motion.div>

            {/* Product demonstration visual */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="relative overflow-hidden rounded-2xl border border-[var(--drishti-border)] bg-[#101B35] lg:col-span-6 min-h-[300px] sm:min-h-[380px]"
            >
              <img
                src={HERO_COMPANION_IMAGE}
                alt="A person walking through a bright architectural hallway holding a smartphone camera forward while wearing wireless earbuds to listen to spoken scene guidance."
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-center lg:absolute lg:inset-0"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101B35]/90 via-[#101B35]/20 to-transparent" />
              <div className="absolute inset-x-4 bottom-4 sm:inset-x-6 sm:bottom-6 rounded-xl bg-[#101B35]/92 p-4 text-white backdrop-blur-sm border border-white/15">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#38D9F5]">
                      Example Spoken Description
                    </p>
                    <p className="mt-1 text-sm leading-snug text-white">
                      “There is a wooden table in front of you. A chair is positioned on the right
                      side, and a door is visible behind the table.”
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      speak(
                        'There is a wooden table in front of you. A chair is positioned on the right side, and a door is visible behind the table.',
                        { force: true }
                      )
                    }
                    aria-label="Play example spoken description"
                    className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl bg-[#38D9F5] text-[#101B35] hover:bg-[#6be4f8] transition-colors"
                  >
                    <Volume2 className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Section 1: Challenges & How DRISHTI AI Helps */}
        <section id="challenges" className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-20">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-sm font-semibold text-[var(--drishti-cyan-text)]">
                01. Why This Matters
              </p>
              <h2 className="mt-2 text-balance text-3xl font-bold tracking-tight text-[var(--drishti-text)]">
                Everyday visual tasks shouldn’t depend on sight alone.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[var(--drishti-text-muted)]">
                Navigating an unfamiliar room, confirming a prescription label, spotting a bus stop
                sign, or asking where an object rests on a table can slow down daily independence
                when visual interfaces assume every user can read tiny screens.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:col-span-7">
              <div className="rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] p-6">
                <h3 className="text-lg font-semibold text-[var(--drishti-text)]">
                  The Challenge
                </h3>
                <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[var(--drishti-text-muted)]">
                  <li>Printed medicine bottles, bills, and signs remain inaccessible without live reading help.</li>
                  <li>Single-shot object labels rarely tell you where an item sits relative to your hand.</li>
                  <li>Many mobile apps bury key actions behind small visual icons instead of natural speech.</li>
                </ul>
              </div>

              <div className="rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-navy)] p-6 text-white">
                <h3 className="text-lg font-semibold text-[#38D9F5]">
                  How DRISHTI AI Helps
                </h3>
                <ul className="mt-4 space-y-3 text-sm leading-relaxed text-slate-200">
                  <li>Converts camera frames into clear spatial directions—left, right, ahead, and behind.</li>
                  <li>Reads printed text aloud with pause, resume, replay, and language selection.</li>
                  <li>Lets you follow up naturally by voice and navigate the entire app hands-free.</li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Core Features Bento */}
        <section id="features" className="border-y border-[var(--drishti-border)] bg-[var(--drishti-surface)] py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-[var(--drishti-cyan-text)]">
                02. Core Features
              </p>
              <h2 className="mt-2 text-balance text-3xl font-bold tracking-tight text-[var(--drishti-text)]">
                Five focused tools designed for ears and touch first.
              </h2>
            </div>

            <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {CORE_FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <button
                    key={feat.id}
                    type="button"
                    onClick={() => handleFeatureLaunch(feat.id)}
                    className={`group flex flex-col justify-between rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] p-6 text-left transition-colors hover:border-[#0b6e8a] hover:bg-[var(--drishti-surface-alt)] ${
                      feat.wide ? 'lg:col-span-2' : ''
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-4">
                        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--drishti-navy)] text-[#38D9F5]">
                          <Icon className="h-6 w-6" aria-hidden="true" />
                        </span>
                        <span className="tabular-nums text-sm font-semibold text-[var(--drishti-text-muted)]">
                          {feat.num}
                        </span>
                      </div>
                      <h3 className="mt-5 text-xl font-bold text-[var(--drishti-text)]">
                        {feat.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[var(--drishti-text-muted)] sm:text-base">
                        {feat.summary}
                      </p>
                    </div>
                    <div className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--drishti-border)] pt-4 text-sm font-semibold text-[var(--drishti-cyan-text)]">
                      <span>{feat.detail}</span>
                      <ArrowRight
                        className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Section 4: How Technology Works */}
        <section id="technology" className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-20">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[var(--drishti-cyan-text)]">
              03. How It Works
            </p>
            <h2 className="mt-2 text-balance text-3xl font-bold tracking-tight text-[var(--drishti-text)]">
              From camera frame or spoken word to clear audio guidance.
            </h2>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {TECH_STEPS.map((item) => (
              <div
                key={item.step}
                className="flex flex-col border-t-2 border-[var(--drishti-navy)] high-contrast:border-[#38D9F5] pt-5"
              >
                <span className="tabular-nums text-sm font-bold text-[var(--drishti-cyan-text)]">
                  Step {item.step}
                </span>
                <h3 className="mt-2 text-lg font-bold text-[var(--drishti-text)]">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--drishti-text-muted)]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Section 5: Accessibility-First Approach */}
        <section id="accessibility" className="border-y border-[var(--drishti-border)] bg-[var(--drishti-surface)] py-16 sm:py-20">
          <div className="mx-auto grid max-w-6xl items-stretch gap-10 px-4 sm:px-6 lg:grid-cols-12">
            <div className="relative overflow-hidden rounded-2xl border border-[var(--drishti-border)] bg-[#101B35] lg:col-span-6 min-h-[280px]">
              <img
                src={ACCESSIBILITY_LIFESTYLE_IMAGE}
                alt="A blind young woman walking confidently across a sunny tree-lined plaza with a white mobility cane, wireless earphones, and smartphone."
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-top lg:absolute lg:inset-0"
              />
            </div>

            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-sm font-semibold text-[var(--drishti-cyan-text)]">
                04. Accessibility-First Design
              </p>
              <h2 className="mt-2 text-balance text-3xl font-bold tracking-tight text-[var(--drishti-text)]">
                Built so blind and low-vision users stay in control.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[var(--drishti-text-muted)]">
                Every screen honors semantic landmarks, clear keyboard focus, large touch targets,
                high-contrast mode, adjustable text scaling, and polite screen-reader announcements.
              </p>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="flex items-start gap-3">
                  <Ear className="mt-0.5 h-5 w-5 shrink-0 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
                  <div>
                    <h3 className="text-sm font-bold text-[var(--drishti-text)]">Audio Feedback</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--drishti-text-muted)]">
                      Speech playback controls with pause, resume, replay, and optional listening chimes.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Keyboard className="mt-0.5 h-5 w-5 shrink-0 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
                  <div>
                    <h3 className="text-sm font-bold text-[var(--drishti-text)]">Keyboard Shortcuts</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--drishti-text-muted)]">
                      Jump between tools with Alt+1–5, open Voice with Alt+V, toggle contrast with Alt+C.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Globe className="mt-0.5 h-5 w-5 shrink-0 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
                  <div>
                    <h3 className="text-sm font-bold text-[var(--drishti-text)]">No Hue-Only Cues</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--drishti-text-muted)]">
                      Every warning and state pairs clear icons and plain text labels for clarity.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
                  <div>
                    <h3 className="text-sm font-bold text-[var(--drishti-text)]">Explicit Consent</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--drishti-text-muted)]">
                      Camera, microphone, and GPS are requested only when you activate each feature.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 6: Future Vision */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-20">
          <div className="rounded-3xl bg-[#101B35] px-6 py-12 text-white sm:px-12 sm:py-14">
            <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <p className="text-sm font-semibold text-[#38D9F5]">05. Future Vision</p>
                <h2 className="mt-2 text-balance text-3xl font-bold tracking-tight sm:text-4xl">
                  Ready to grow from web companion to native mobile.
                </h2>
                <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-200">
                  DRISHTI AI is structured with modular services so it can evolve seamlessly into a
                  native Android application using on-device ML Kit OCR, system-level accessibility
                  services, haptic turn feedback, and hands-free smart-glass audio.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:col-span-5">
                <div className="rounded-2xl border border-white/15 bg-white/5 p-5">
                  <Smartphone className="h-5 w-5 text-[#38D9F5]" aria-hidden="true" />
                  <h3 className="mt-3 text-base font-semibold">Native Android Bridge</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">
                    Notification reading and OS shortcuts with explicit Android permissions.
                  </p>
                </div>
                <div className="rounded-2xl border border-white/15 bg-white/5 p-5">
                  <Layers className="h-5 w-5 text-[#38D9F5]" aria-hidden="true" />
                  <h3 className="mt-3 text-base font-semibold">Offline OCR & Edge Audio</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">
                    Local text reading and faster voice feedback without network dependency.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleStartExploring}
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#38D9F5] px-6 py-3 text-base font-bold text-[#101B35] hover:bg-[#6be4f8] transition-colors whitespace-nowrap"
              >
                <span>Start Exploring</span>
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleTryDemo}
                className="inline-flex min-h-[52px] items-center justify-center rounded-xl border border-white/25 px-6 py-3 text-base font-semibold text-white hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                Launch Demo Mode
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
