import { useEffect, useState } from 'react';
import {
  Battery,
  Bell,
  Clock,
  Contrast,
  Eye,
  FileText,
  Hand,
  HelpCircle,
  History,
  Info,
  MessageCircle,
  Mic,
  Navigation,
  Repeat,
  Sparkles,
  Type,
  Volume2,
} from 'lucide-react';
import { AppHeader } from '../AppHeader';
import { useAccessibility } from '../../context/AccessibilityContext';
import { DEMO_NOTIFICATIONS } from '../../data/demoData';
import { EmergencyContactCard } from './EmergencyContactCard';

export function VoicePhoneAssistant() {
  const {
    navigate,
    prefs,
    updatePrefs,
    speak,
    repeatLast,
    voiceHistory,
    triggerVisionDescribeFromVoice,
    setSettingsOpen,
    setHistoryOpen,
    setDemoWalkthroughOpen,
    speakScreenSummary,
    savedHistory,
    cue,
  } = useAccessibility();

  const [batteryInfo, setBatteryInfo] = useState<string | null>(null);
  const [nowText, setNowText] = useState<string>(() =>
    new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowText(new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
    }, 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const nav = navigator as Navigator & {
      getBattery?: () => Promise<{ level: number; charging: boolean }>;
    };
    if (!nav.getBattery) return;
    nav
      .getBattery()
      .then((bat) => {
        setBatteryInfo(
          `${Math.round(bat.level * 100)}%${bat.charging ? ' · Charging' : ''}`
        );
      })
      .catch(() => {});
  }, []);

  const readCurrentTime = () => {
    const now = new Date();
    const spoken = `It is ${now.toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    })} on ${now.toLocaleDateString([], {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    })}.`;
    cue('success');
    speak(spoken, { force: true });
  };

  const readNotifications = () => {
    const combined = DEMO_NOTIFICATIONS.map(
      (n, idx) => `Sample message ${idx + 1} from ${n.sender}: ${n.text}`
    ).join(' ');
    cue('success');
    speak(`Reading three demonstration sample notifications. ${combined}`, { force: true });
  };

  const quickActions = [
    {
      label: 'Describe Surroundings',
      hint: 'Opens AI Vision',
      icon: Eye,
      onClick: triggerVisionDescribeFromVoice,
    },
    {
      label: 'Read a Document',
      hint: 'Opens Read Anything',
      icon: FileText,
      onClick: () => navigate('read'),
    },
    {
      label: 'Ask About Scene',
      hint: 'Opens conversational Q&A',
      icon: MessageCircle,
      onClick: () => navigate('ask'),
    },
    {
      label: 'Start Navigation',
      hint: 'Opens Smart Navigation',
      icon: Navigation,
      onClick: () => navigate('navigation'),
    },
    {
      label: 'Repeat Last Spoken',
      hint: 'Shortcut Alt+R',
      icon: Repeat,
      onClick: repeatLast,
    },
    {
      label: 'Toggle High Contrast',
      hint: prefs.highContrast ? 'Currently On' : 'Currently Off',
      icon: Contrast,
      onClick: () => {
        const next = !prefs.highContrast;
        updatePrefs({ highContrast: next });
        speak(next ? 'High contrast enabled.' : 'High contrast disabled.', { force: true });
      },
    },
    {
      label: 'Cycle Text Size',
      hint: `Current: ${prefs.textSize}`,
      icon: Type,
      onClick: () => {
        const order: Array<'normal' | 'large' | 'xlarge'> = ['normal', 'large', 'xlarge'];
        const next = order[(order.indexOf(prefs.textSize) + 1) % order.length];
        updatePrefs({ textSize: next });
        speak(`Text size set to ${next}.`, { force: true });
      },
    },
    {
      label: 'Explain This Page',
      hint: 'Shortcut Alt+W',
      icon: HelpCircle,
      onClick: () => speakScreenSummary(),
    },
    {
      label: 'Explore by Touch',
      hint: prefs.exploreByTouch ? 'Double-tap On' : 'Single-tap On',
      icon: Hand,
      onClick: () => {
        const next = !prefs.exploreByTouch;
        updatePrefs({ exploreByTouch: next, ...(next ? { touchToExplain: true } : {}) });
        speak(
          next
            ? 'Explore by Touch enabled. First tap explains any control; double-tap activates.'
            : 'Explore by Touch disabled. Single tap opens controls directly.',
          { force: true, priority: 'critical' }
        );
      },
    },
    {
      label: 'Saved History',
      hint: `${savedHistory.length} items on device`,
      icon: History,
      onClick: () => setHistoryOpen(true),
    },
    {
      label: 'Guided Demo Tour',
      hint: '5-step narrated showcase',
      icon: Sparkles,
      onClick: () => setDemoWalkthroughOpen(true),
    },
    {
      label: 'Open Settings',
      hint: 'Voice profile & speed',
      icon: Volume2,
      onClick: () => setSettingsOpen(true),
    },
  ];

  return (
    <div className="min-h-screen bg-[var(--drishti-bg)] text-[var(--drishti-text)] pb-24">
      <AppHeader title="Voice Phone Assistant" />

      <main id="main-content" tabIndex={-1} className="mx-auto max-w-6xl px-4 sm:px-6 py-8 outline-none space-y-8">
        {/* Transparent Web Capability Notice */}
        <div
          role="note"
          className="flex items-start gap-3 rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface-alt)] p-4 text-sm text-[var(--drishti-text)]"
        >
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
          <p className="leading-relaxed">
            In this web app, voice commands control all DRISHTI AI screens, reading playback,
            contrast, and device time/battery checks supported by your browser. Reading notifications
            from other Android apps or launching third-party apps requires a native Android build
            with explicit OS accessibility and notification permissions.
          </p>
        </div>

        {/* Hero Action Bar */}
        <section className="grid gap-6 md:grid-cols-12">
          <div className="flex flex-col justify-between rounded-2xl bg-[#101B35] p-6 text-white md:col-span-7">
            <div>
              <p className="text-xs font-semibold text-[#38D9F5]">Global Hands-Free Control</p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight">
                Speak any command from any screen.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-200">
                Use the floating cyan microphone button in the bottom-right corner—or press{' '}
                <strong>Alt+V</strong>—to say “Open AI Vision”, “Read this document”, “Navigate to
                nearest hospital”, or “Repeat that”.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={readCurrentTime}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#38D9F5] px-5 text-sm font-bold text-[#101B35] hover:bg-[#6be4f8]"
              >
                <Clock className="h-4 w-4" aria-hidden="true" />
                <span>Speak Time ({nowText})</span>
              </button>
              {batteryInfo && (
                <button
                  type="button"
                  onClick={() => speak(`Battery level is ${batteryInfo.replace('·', ',')}.`, { force: true })}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-white/25 px-4 text-sm font-semibold text-white hover:bg-white/10 tabular-nums"
                >
                  <Battery className="h-4 w-4 text-[#38D9F5]" aria-hidden="true" />
                  <span>{batteryInfo}</span>
                </button>
              )}
            </div>
          </div>

          {/* Sample Notifications Reader */}
          <div className="rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] p-6 md:col-span-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[var(--drishti-text)]">
                  Sample Notifications
                </h2>
                <p className="text-xs text-[var(--drishti-text-muted)]">
                  Demonstration alerts inside DRISHTI AI
                </p>
              </div>
              <button
                type="button"
                onClick={readNotifications}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[var(--drishti-navy)] px-3.5 text-xs font-semibold text-white hover:bg-[var(--drishti-navy-soft)] whitespace-nowrap"
              >
                <Bell className="h-4 w-4 text-[#38D9F5]" aria-hidden="true" />
                <span>Read All</span>
              </button>
            </div>
            <ul className="mt-4 space-y-2.5">
              {DEMO_NOTIFICATIONS.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => speak(`${item.sender}. ${item.text}`, { force: true })}
                    className="w-full rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] p-3 text-left hover:bg-[var(--drishti-surface-alt)] transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-[var(--drishti-cyan-text)] font-semibold">
                      <span>{item.sender}</span>
                      <span className="tabular-nums text-[var(--drishti-text-muted)]">{item.time}</span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--drishti-text)]">
                      {item.text}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Trusted Emergency Contact & Location Share */}
        <EmergencyContactCard />

        {/* Quick Voice Action Grid */}
        <section aria-labelledby="quick-actions-heading">
          <h2 id="quick-actions-heading" className="text-xl font-bold text-[var(--drishti-text)]">
            Quick Access Controls
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.label}
                  type="button"
                  onClick={action.onClick}
                  className="flex min-h-[104px] flex-col items-start justify-between rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] p-5 text-left hover:border-[#0b6e8a] hover:bg-[var(--drishti-surface-alt)] transition-colors"
                >
                  <Icon className="h-6 w-6 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
                  <div className="mt-3">
                    <span className="block text-sm font-bold text-[var(--drishti-text)]">
                      {action.label}
                    </span>
                    <span className="block text-xs text-[var(--drishti-text-muted)]">
                      {action.hint}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Recent Voice History */}
        <section
          aria-labelledby="voice-history-heading"
          className="rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] p-6"
        >
          <div className="flex items-center gap-2">
            <Mic className="h-5 w-5 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
            <h2 id="voice-history-heading" className="text-lg font-bold text-[var(--drishti-text)]">
              Recent Voice Commands
            </h2>
          </div>

          {voiceHistory.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--drishti-text-muted)]">
              No voice commands used yet in this session. Tap the floating microphone or press Alt+V
              to try “Describe my surroundings” or “Open AI Vision”.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[var(--drishti-border)]">
              {voiceHistory.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <div>
                    <p className="font-semibold text-[var(--drishti-text)]">“{item.command}”</p>
                    <p className="text-xs text-[var(--drishti-text-muted)]">{item.response}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => speak(item.response, { force: true })}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-lg px-3 text-xs font-semibold text-[var(--drishti-cyan-text)] hover:bg-[var(--drishti-surface-alt)]"
                  >
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Replay</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
