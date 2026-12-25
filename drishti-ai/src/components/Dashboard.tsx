import {
  ArrowRight,
  Banknote,
  Building2,
  Bus,
  Eye,
  FileText,
  History,
  Info,
  Languages,
  MessageCircle,
  MessagesSquare,
  Mic,
  Navigation,
  PhoneCall,
  Pill,
  ScanBarcode,
  Search,
  Shirt,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
  Volume2,
} from 'lucide-react';
import { AppHeader } from './AppHeader';
import { useAccessibility } from '../context/AccessibilityContext';
import type { FeatureId } from '../types/drishti';

const FEATURES: Array<{
  id: FeatureId;
  shortcut: string;
  title: string;
  subtitle: string;
  actionLabel: string;
  explain: string;
  icon: typeof Eye;
  featured?: boolean;
}> = [
  {
    id: 'vision',
    shortcut: 'Alt+1',
    title: 'AI Vision',
    subtitle:
      'Open your camera or select a scene to hear clear spatial descriptions of what is around you.',
    actionLabel: 'Open Camera & Describe',
    explain: 'This feature uses your camera to describe your surroundings.',
    icon: Eye,
    featured: true,
  },
  {
    id: 'read',
    shortcut: 'Alt+2',
    title: 'Read Anything',
    subtitle:
      'Capture or upload printed labels, letters, and signs to extract text and listen aloud.',
    actionLabel: 'Read Printed Text',
    explain: 'This feature extracts printed text from documents, labels, and signs and reads it aloud.',
    icon: FileText,
  },
  {
    id: 'ask',
    shortcut: 'Alt+3',
    title: 'Ask My Surroundings',
    subtitle:
      'Ask follow-up questions by voice or text about your captured camera scene and hear answers.',
    actionLabel: 'Start Conversation',
    explain: 'This feature lets you ask spoken follow-up questions about your captured photo.',
    icon: MessageCircle,
  },
  {
    id: 'navigation',
    shortcut: 'Alt+4',
    title: 'Smart Navigation',
    subtitle:
      'Get voice-based directions, one-tap nearby search, and spoken walking turn guidance.',
    actionLabel: 'Plan a Route',
    explain: 'This feature gives voice-guided directions and searches nearby hospitals, pharmacies, and bus stops.',
    icon: Navigation,
  },
  {
    id: 'assistant',
    shortcut: 'Alt+5',
    title: 'Voice Phone Assistant',
    subtitle:
      'Trigger voice commands, manage emergency contact and location share, and check time.',
    actionLabel: 'Open Voice Controls',
    explain: 'This feature provides hands-free shortcuts, time readout, sample alerts, and your emergency contact.',
    icon: Mic,
  },
];

const EXTENDED_FEATURES: Array<{
  id: FeatureId;
  category: string;
  title: string;
  subtitle: string;
  explain: string;
  icon: typeof Eye;
}> = [
  {
    id: 'indoor',
    category: 'Mobility',
    title: 'Indoor Navigation',
    subtitle: 'Locate lifts, reception desks, rooms, and restrooms with spoken steps and camera sign scans.',
    explain: 'Helps you find indoor destinations like lifts, reception desks, restrooms, and rooms with spoken directions.',
    icon: Building2,
  },
  {
    id: 'transport',
    category: 'Mobility',
    title: 'Public Transport Assistant',
    subtitle: 'Read bus numbers, destination boards, and platform signboards with your camera.',
    explain: 'Uses your camera to identify bus numbers, route destinations, and platform signs.',
    icon: Bus,
  },
  {
    id: 'translator',
    category: 'Language',
    title: 'Live Language Translator',
    subtitle: 'Translate spoken speech or camera text across Telugu, Hindi, English, and more languages.',
    explain: 'Translates live speech, typed text, or camera signs into your preferred language and reads it aloud.',
    icon: Languages,
  },
  {
    id: 'conversation',
    category: 'Communication',
    title: 'Conversation Assistant',
    subtitle: 'Consent-first live speech transcription with speaker labels, summaries, and suggested replies.',
    explain: 'Transcribes spoken conversations with participant consent, reads them aloud, and suggests helpful replies.',
    icon: MessagesSquare,
  },
  {
    id: 'companion',
    category: 'Personal',
    title: 'Personal AI Companion',
    subtitle: 'Review, edit, or delete saved language, voice speed, tone, and accessibility preferences.',
    explain: 'Stores your approved personal preferences and gives tailored accessibility suggestions.',
    icon: UserCheck,
  },
  {
    id: 'find-object',
    category: 'Everyday',
    title: 'Find My Object',
    subtitle: 'Scan a table or room to locate keys, glasses, bottles, chargers, or phones with clock directions.',
    explain: 'Scans your view to help locate a specific everyday object and gives directional guidance.',
    icon: Search,
  },
  {
    id: 'appliance',
    category: 'Everyday',
    title: 'Appliance Assistant',
    subtitle: 'Identify microwave, washing machine, or stove dials, buttons, and display status aloud.',
    explain: 'Reads buttons, dials, screens, and indicator lights on household appliances.',
    icon: SlidersHorizontal,
  },
  {
    id: 'clothing',
    category: 'Everyday',
    title: 'Colour & Clothing Assistant',
    subtitle: 'Describe garment colours, patterns, and optionally compare two items for outfit matching.',
    explain: 'Identifies clothing colours and patterns and checks whether two items match.',
    icon: Shirt,
  },
  {
    id: 'product',
    category: 'Shopping',
    title: 'Product Identifier',
    subtitle: 'Read packaging names, sizes, ingredients, and barcodes when available.',
    explain: 'Identifies packaged products by scanning labels or barcodes and reading key details aloud.',
    icon: ScanBarcode,
  },
  {
    id: 'currency',
    category: 'Finance',
    title: 'Currency Recognition',
    subtitle: 'Identify banknotes and coins with uncertainty alerts when multiple notes or dim light appear.',
    explain: 'Helps recognize currency notes and coins and clearly warns when you should double-check.',
    icon: Banknote,
  },
  {
    id: 'medicine',
    category: 'Health',
    title: 'Medicine Reader',
    subtitle: 'Read medicine strip names, dosages, and expiry text aloud with safety verification reminders.',
    explain: 'Reads printed medicine labels aloud and always reminds you to verify with a pharmacist or doctor.',
    icon: Pill,
  },
];

export function Dashboard() {
  const {
    navigate,
    prefs,
    capturedScene,
    speakScreenSummary,
    serviceStatus,
    savedHistory,
    setHistoryOpen,
    setDemoWalkthroughOpen,
    emergencyContact,
  } = useAccessibility();

  return (
    <div className="min-h-screen bg-[var(--drishti-bg)] text-[var(--drishti-text)] pb-24">
      <AppHeader title="Dashboard" backTo="landing" />

      <main id="main-content" tabIndex={-1} className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 outline-none">
        {/* Heading Row */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-[var(--drishti-cyan-text)]">
              Main Dashboard · Your World, Understood Through Sound
            </p>
            <h1 className="mt-1.5 text-balance text-3xl font-bold tracking-tight text-[var(--drishti-text)] sm:text-4xl">
              How would you like to explore today?
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              data-explain-name="Guided Demo Walkthrough"
              data-explain="Plays a 5-step narrated demonstration across AI Vision, Ask My Surroundings, Read Anything, Navigation, and Voice Guidance."
              onClick={() => setDemoWalkthroughOpen(true)}
              className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--drishti-navy)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--drishti-navy-soft)] transition-colors whitespace-nowrap"
            >
              <Sparkles className="h-4 w-4 text-[#38D9F5]" aria-hidden="true" />
              <span>Run Demo Tour</span>
            </button>
            <button
              type="button"
              data-explain-name="What's on My Screen"
              data-explain="Reads out all available tools and actions on this dashboard page. Shortcut Alt+W."
              onClick={() => speakScreenSummary()}
              className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-4 py-2 text-sm font-semibold text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)] transition-colors whitespace-nowrap"
            >
              <Volume2 className="h-4 w-4 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
              <span>Explain Options</span>
            </button>
          </div>
        </div>

        {/* Compact Utility Bar: Saved History + Emergency Contact */}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-explain-name="Saved History"
            data-explain="Opens your previously scanned scenes and documents stored privately on this device."
            onClick={() => setHistoryOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-4 text-xs font-semibold text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)] transition-colors whitespace-nowrap"
          >
            <History className="h-4 w-4 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
            <span>Saved Scans ({savedHistory.length})</span>
          </button>

          <button
            type="button"
            data-explain-name="Emergency Contact and Location Share"
            data-explain="Opens your trusted emergency contact so you can call or share your live GPS coordinates in one tap."
            onClick={() => navigate('assistant')}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-4 text-xs font-semibold text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)] transition-colors whitespace-nowrap"
          >
            <PhoneCall className="h-4 w-4 text-[var(--drishti-orange)]" aria-hidden="true" />
            <span>
              {emergencyContact.name
                ? `SOS · ${emergencyContact.name}`
                : 'Set Emergency Contact'}
            </span>
          </button>
        </div>

        {/* Clear notice when Demo Mode is active or live AI isn't configured */}
        {(prefs.demoMode || !serviceStatus.geminiConfigured) && (
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface-alt)] p-4 text-sm text-[var(--drishti-text)]">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
            <div>
              {prefs.demoMode ? (
                <p>
                  <strong className="font-semibold">Demo Mode is on.</strong> Sample images and
                  clearly labelled sample AI responses are ready so you can explore every workflow
                  without camera or microphone permissions. Toggle Demo Mode off anytime in the top
                  bar for live AI.
                </p>
              ) : (
                <p>
                  <strong className="font-semibold">Live AI is currently unavailable.</strong> Turn
                  on <strong>Demo Mode</strong> above to explore labelled sample scenes and spoken
                  responses.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Active Captured Scene Quick Shortcut */}
        {capturedScene && (
          <section
            aria-label="Recent captured scene"
            className="mt-6 flex flex-col gap-4 rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-4 min-w-0">
              <img
                src={capturedScene.dataUrl}
                alt={capturedScene.label}
                className="h-16 w-20 shrink-0 rounded-xl object-cover border border-[var(--drishti-border)]"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[var(--drishti-cyan-text)]">
                  Active Scene Ready · {capturedScene.isDemo ? 'Sample Demo Photo' : 'Captured Photo'}
                </p>
                <p className="truncate text-sm font-semibold text-[var(--drishti-text)]">
                  {capturedScene.label}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('ask')}
              className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--drishti-navy)] px-5 text-sm font-semibold text-white hover:bg-[var(--drishti-navy-soft)] transition-colors whitespace-nowrap"
            >
              <span>Ask About This Scene</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </section>
        )}

        {/* Five Large Feature Cards */}
        <section aria-label="Primary features" className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <button
                key={feat.id}
                type="button"
                data-explain-name={feat.title}
                data-explain={feat.explain}
                onClick={() => navigate(feat.id)}
                className={`group flex min-h-[210px] flex-col justify-between rounded-2xl border p-6 text-left transition-colors ${
                  feat.featured
                    ? 'border-[var(--drishti-navy)] bg-[#101B35] text-white hover:bg-[#1b2c52] lg:col-span-2'
                    : 'border-[var(--drishti-border)] bg-[var(--drishti-surface)] text-[var(--drishti-text)] hover:border-[#0b6e8a] hover:bg-[var(--drishti-surface-alt)]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <span
                      className={`flex h-14 w-14 items-center justify-center rounded-2xl ${
                        feat.featured
                          ? 'bg-[#38D9F5] text-[#101B35]'
                          : 'bg-[var(--drishti-navy)] text-[#38D9F5]'
                      }`}
                    >
                      <Icon className="h-7 w-7" aria-hidden="true" />
                    </span>
                    <span
                      className={`tabular-nums text-xs font-semibold ${
                        feat.featured ? 'text-slate-300' : 'text-[var(--drishti-text-muted)]'
                      }`}
                    >
                      {feat.shortcut}
                    </span>
                  </div>

                  <h2 className="mt-5 text-2xl font-bold tracking-tight">{feat.title}</h2>
                  <p
                    className={`mt-2 max-w-xl text-sm leading-relaxed sm:text-base ${
                      feat.featured ? 'text-slate-200' : 'text-[var(--drishti-text-muted)]'
                    }`}
                  >
                    {feat.subtitle}
                  </p>
                </div>

                <div
                  className={`mt-6 flex items-center justify-between border-t pt-4 text-sm font-semibold ${
                    feat.featured
                      ? 'border-white/15 text-[#38D9F5]'
                      : 'border-[var(--drishti-border)] text-[var(--drishti-cyan-text)]'
                  }`}
                >
                  <span>{feat.actionLabel}</span>
                  <ArrowRight
                    className="h-5 w-5 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </div>
              </button>
            );
          })}
        </section>

        {/* Eleven Everyday & Mobility Assistants */}
        <section aria-labelledby="extended-assistants-heading" className="mt-12">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--drishti-cyan-text)]">
                Everyday &amp; Mobility Assistants
              </p>
              <h2
                id="extended-assistants-heading"
                className="mt-1 text-2xl font-bold tracking-tight text-[var(--drishti-text)]"
              >
                Specialized tools for daily independence
              </h2>
            </div>
            <p className="text-xs text-[var(--drishti-text-muted)]">
              11 voice-accessible assistants ready for camera, speech, or demo preview
            </p>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {EXTENDED_FEATURES.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-explain-name={item.title}
                  data-explain={item.explain}
                  onClick={() => navigate(item.id)}
                  className="group flex min-h-[156px] flex-col justify-between rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] p-5 text-left transition-colors hover:border-[#0b6e8a] hover:bg-[var(--drishti-surface-alt)]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--drishti-navy)] text-[#38D9F5]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="text-xs font-medium text-[var(--drishti-text-muted)]">
                        {item.category}
                      </span>
                    </div>
                    <h3 className="mt-3.5 text-lg font-bold tracking-tight text-[var(--drishti-text)]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--drishti-text-muted)]">
                      {item.subtitle}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between pt-3 border-t border-[var(--drishti-border)] text-xs font-semibold text-[var(--drishti-cyan-text)]">
                    <span>Open Assistant</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Quiet keyboard help strip */}
        <p className="mt-8 text-center text-xs text-[var(--drishti-text-muted)]">
          Tip: Tap the floating microphone or press <strong>Alt+V</strong> from any screen to speak
          commands like “Open AI Vision”, “Open Medicine Reader”, or “Translate to Telugu”.
        </p>
      </main>
    </div>
  );
}
