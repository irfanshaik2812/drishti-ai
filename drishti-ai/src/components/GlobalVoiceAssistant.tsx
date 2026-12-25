import { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send, Volume2, X, Square, Loader2 } from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';
import type { AssistantAction, TextSize } from '../types/drishti';
import { describeCurrentScreen } from '../utils/screenGuide';
import {
  createSpeechRecognition,
  isSpeechRecognitionSupported,
  langLabelToBcp47,
  type SpeechRecognitionLike,
} from '../utils/speech';

const QUICK_COMMANDS = [
  "What's on my screen?",
  'Open AI Vision',
  'I want to read a document',
  'Take me to Smart Navigation',
  'Go back',
  'Repeat explanation',
];

function matchLocalCommand(rawText: string): AssistantAction | null {
  const q = rawText.toLowerCase().trim();
  if (!q) return null;

  // Section 12C: What's on My Screen? / Explain current page
  if (
    q.includes("what's on my screen") ||
    q.includes('what is on my screen') ||
    q.includes('whats on my screen') ||
    q.includes('what can i do here') ||
    q.includes('explain the options') ||
    q.includes('explain this page') ||
    q.includes('explain this screen') ||
    q.includes('describe this page') ||
    q.includes('describe this screen') ||
    q.includes('list options') ||
    q.includes('list buttons') ||
    q.includes('what options')
  ) {
    return { intent: 'describe_screen', spokenResponse: '', source: 'local' };
  }

  // Repeat last explanation specifically
  if (q.includes('repeat explanation') || q.includes('explain that again') || q.includes('explain again')) {
    return { intent: 'repeat_explanation', spokenResponse: '', source: 'local' };
  }

  // Guided Demo Walkthrough
  if (
    q.includes('demo walkthrough') ||
    q.includes('start demo') ||
    q.includes('guided tour') ||
    q.includes('demo tour') ||
    q.includes('run demo')
  ) {
    return { intent: 'start_demo', spokenResponse: 'Starting the guided demo walkthrough.', source: 'local' };
  }

  // Saved History
  if (q.includes('open history') || q.includes('saved scan') || q.includes('saved doc') || q.includes('my history')) {
    return { intent: 'open_history', spokenResponse: 'Opening your saved scans and documents.', source: 'local' };
  }

  // Emergency Contact & Location Share
  if (q.includes('share location') || q.includes('share my location') || q.includes('send location')) {
    return {
      intent: 'share_location',
      spokenResponse: 'Opening your emergency contact card to share your live location.',
      source: 'local',
    };
  }
  if (q.includes('emergency contact') || q.includes('sos') || q.includes('call emergency')) {
    return {
      intent: 'emergency_contact',
      spokenResponse: 'Opening your trusted emergency contact.',
      source: 'local',
    };
  }

  // Go back in navigation history
  if (
    q === 'back' ||
    q.includes('go back') ||
    q.includes('previous page') ||
    q.includes('previous screen') ||
    q.includes('last page')
  ) {
    return { intent: 'go_back', spokenResponse: '', source: 'local' };
  }

  // Touch-to-Explain & Explore-by-Touch toggles
  if (q.includes('explore by touch') || q.includes('double tap mode') || q.includes('double-tap mode')) {
    const turnOff = q.includes('off') || q.includes('disable') || q.includes('stop');
    const turnOn = q.includes('on') || q.includes('enable') || q.includes('start');
    return {
      intent: 'toggle_explore_touch',
      enabled: turnOff ? false : turnOn ? true : undefined,
      spokenResponse: '',
      source: 'local',
    };
  }
  if (q.includes('touch to explain') || q.includes('touch-to-explain') || q.includes('automatic announcement')) {
    const turnOff = q.includes('off') || q.includes('disable') || q.includes('stop');
    const turnOn = q.includes('on') || q.includes('enable') || q.includes('start');
    return {
      intent: 'toggle_touch_explain',
      enabled: turnOff ? false : turnOn ? true : undefined,
      spokenResponse: '',
      source: 'local',
    };
  }

  if (q.includes('repeat') || q.includes('say again') || q.includes('what did you say')) {
    return { intent: 'repeat_last', spokenResponse: '', source: 'local' };
  }
  if (q === 'stop' || q.includes('stop speaking') || q.includes('quiet') || q.includes('silence')) {
    return { intent: 'stop_speaking', spokenResponse: 'Audio stopped.', source: 'local' };
  }
  if (q.includes('describe') && (q.includes('surrounding') || q.includes('scene') || q.includes('front'))) {
    return {
      intent: 'describe_surroundings',
      targetScreen: 'vision',
      spokenResponse: '',
      source: 'local',
    };
  }
  if (
    q.includes('read') &&
    (q.includes('document') || q.includes('text') || q.includes('label') || q.includes('medicine') || q.includes('this'))
  ) {
    return {
      intent: 'navigate_screen',
      targetScreen: 'read',
      spokenResponse: '',
      source: 'local',
    };
  }
  if (q.includes('open ai vision') || q.includes('open vision') || q.includes('open camera') || q.includes('take me to ai vision')) {
    return {
      intent: 'navigate_screen',
      targetScreen: 'vision',
      spokenResponse: '',
      source: 'local',
    };
  }
  if (
    q.includes('ask my surroundings') ||
    q.includes('ask about') ||
    q.includes('ask surroundings') ||
    q.includes('open ask')
  ) {
    return {
      intent: 'navigate_screen',
      targetScreen: 'ask',
      spokenResponse: '',
      source: 'local',
    };
  }
  if (
    q.includes('navigate to') ||
    q.includes('directions to') ||
    q.includes('take me to the nearest') ||
    q.includes('find the nearest')
  ) {
    const dest = rawText
      .replace(/^(please\s+)?(navigate to|directions to|take me to the nearest|find the nearest)\s+/i, '')
      .replace(/[.,!?]+$/, '')
      .trim();
    return {
      intent: 'start_route',
      targetScreen: 'navigation',
      destinationQuery: dest || 'hospital',
      spokenResponse: `Opening Smart Navigation for ${dest || 'your destination'}.`,
      source: 'local',
    };
  }
  if (
    q.includes('open navigation') ||
    q.includes('smart navigation') ||
    q.includes('open map') ||
    q.includes('take me to smart navigation')
  ) {
    return {
      intent: 'navigate_screen',
      targetScreen: 'navigation',
      spokenResponse: '',
      source: 'local',
    };
  }
  if (q.includes('voice assistant') || q.includes('phone assistant')) {
    return {
      intent: 'navigate_screen',
      targetScreen: 'assistant',
      spokenResponse: '',
      source: 'local',
    };
  }
  if (q.includes('indoor') || q.includes('find room') || q.includes('find lift') || q.includes('restroom') || q.includes('reception')) {
    return { intent: 'navigate_screen', targetScreen: 'indoor', spokenResponse: '', source: 'local' };
  }
  if (q.includes('companion') || q.includes('my preferences') || q.includes('personalize') || q.includes('personal ai')) {
    return { intent: 'navigate_screen', targetScreen: 'companion', spokenResponse: '', source: 'local' };
  }
  if (q.includes('conversation') || q.includes('transcribe') || q.includes('live caption')) {
    return { intent: 'navigate_screen', targetScreen: 'conversation', spokenResponse: '', source: 'local' };
  }
  if (q.includes('translator') || q.includes('translate') || q.includes('telugu') || q.includes('hindi')) {
    return { intent: 'navigate_screen', targetScreen: 'translator', spokenResponse: '', source: 'local' };
  }
  if (q.includes('transport') || q.includes('bus number') || q.includes('platform') || q.includes('destination board')) {
    return { intent: 'navigate_screen', targetScreen: 'transport', spokenResponse: '', source: 'local' };
  }
  if (q.includes('appliance') || q.includes('microwave') || q.includes('washing machine') || q.includes('oven buttons')) {
    return { intent: 'navigate_screen', targetScreen: 'appliance', spokenResponse: '', source: 'local' };
  }
  if (q.includes('find my') || q.includes('where are my') || q.includes('where is my') || q.includes('find object')) {
    return { intent: 'navigate_screen', targetScreen: 'find-object', spokenResponse: '', source: 'local' };
  }
  if (q.includes('clothing') || q.includes('colour') || q.includes('color') || q.includes('outfit') || q.includes('shirt') || q.includes('dress')) {
    return { intent: 'navigate_screen', targetScreen: 'clothing', spokenResponse: '', source: 'local' };
  }
  if (q.includes('product') || q.includes('barcode') || q.includes('ingredient') || q.includes('expiry')) {
    return { intent: 'navigate_screen', targetScreen: 'product', spokenResponse: '', source: 'local' };
  }
  if (q.includes('currency') || q.includes('rupee') || q.includes('banknote') || q.includes('note') || q.includes('cash') || q.includes('money')) {
    return { intent: 'navigate_screen', targetScreen: 'currency', spokenResponse: '', source: 'local' };
  }
  if (q.includes('medicine') || q.includes('tablet') || q.includes('pill') || q.includes('prescription')) {
    return { intent: 'navigate_screen', targetScreen: 'medicine', spokenResponse: '', source: 'local' };
  }
  if (q.includes('dashboard') || q.includes('go home') || q.includes('main menu')) {
    return {
      intent: 'navigate_screen',
      targetScreen: 'dashboard',
      spokenResponse: '',
      source: 'local',
    };
  }
  if (q.includes('high contrast') || q.includes('contrast mode')) {
    return {
      intent: 'toggle_contrast',
      spokenResponse: 'Toggling high contrast mode.',
      source: 'local',
    };
  }
  if (q.includes('larger text') || q.includes('big text') || q.includes('increase text')) {
    return {
      intent: 'set_text_size',
      textSize: 'large',
      spokenResponse: 'Text size increased to large.',
      source: 'local',
    };
  }
  if (q.includes('extra large')) {
    return {
      intent: 'set_text_size',
      textSize: 'xlarge',
      spokenResponse: 'Text size set to extra large.',
      source: 'local',
    };
  }
  if (q.includes('normal text') || q.includes('standard text')) {
    return {
      intent: 'set_text_size',
      textSize: 'normal',
      spokenResponse: 'Text size reset to standard.',
      source: 'local',
    };
  }
  if (q.includes('demo mode')) {
    return {
      intent: 'toggle_demo',
      spokenResponse: 'Switching demo mode.',
      source: 'local',
    };
  }
  if (q.includes('what time') || q.includes('current time') || q.includes("what's the time")) {
    const now = new Date();
    return {
      intent: 'read_time',
      spokenResponse: `It is currently ${now.toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      })} on ${now.toLocaleDateString([], {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
      })}.`,
      source: 'local',
    };
  }
  if (q.includes('settings') || q.includes('accessibility setup')) {
    return {
      intent: 'open_settings',
      spokenResponse: 'Opening accessibility settings.',
      source: 'local',
    };
  }
  return null;
}

export function GlobalVoiceAssistant() {
  const {
    activeScreen,
    navigate,
    goBack,
    prefs,
    updatePrefs,
    speak,
    stopSpeaking,
    repeatLast,
    repeatExplanation,
    speakScreenSummary,
    isSpeaking,
    cue,
    capturedScene,
    setSettingsOpen,
    setHistoryOpen,
    setDemoWalkthroughOpen,
    setPendingNavQuery,
    triggerVisionDescribeFromVoice,
    addVoiceHistory,
  } = useAccessibility();

  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [textInput, setTextInput] = useState('');
  const [replyText, setReplyText] = useState('');
  const [errorText, setErrorText] = useState('');

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const speechRecSupported = isSpeechRecognitionSupported();

  const executeAction = useCallback(
    (action: AssistantAction, userCommand: string) => {
      switch (action.intent) {
        case 'describe_screen': {
          const summary = speakScreenSummary();
          setReplyText(summary);
          addVoiceHistory(userCommand, 'Described current screen and available options.');
          return;
        }
        case 'repeat_explanation':
          repeatExplanation();
          setReplyText('Repeating the last control explanation.');
          addVoiceHistory(userCommand, 'Repeated last explanation.');
          return;
        case 'go_back':
          goBack();
          setReplyText('Going back to the previous page.');
          addVoiceHistory(userCommand, 'Navigated back.');
          setOpen(false);
          return;
        case 'toggle_touch_explain': {
          const next = typeof action.enabled === 'boolean' ? action.enabled : !prefs.touchToExplain;
          updatePrefs({ touchToExplain: next });
          const msg = next
            ? 'Touch-to-Explain automatic announcements turned on.'
            : 'Touch-to-Explain automatic announcements turned off.';
          setReplyText(msg);
          speak(msg, { force: true, priority: 'critical' });
          addVoiceHistory(userCommand, msg);
          return;
        }
        case 'toggle_explore_touch': {
          const next = typeof action.enabled === 'boolean' ? action.enabled : !prefs.exploreByTouch;
          updatePrefs({ exploreByTouch: next, ...(next ? { touchToExplain: true } : {}) });
          const msg = next
            ? 'Explore by Touch enabled. Single-tap any control to hear what it does, and double-tap to open.'
            : 'Explore by Touch disabled. Single-tap will open controls directly.';
          setReplyText(msg);
          speak(msg, { force: true, priority: 'critical' });
          addVoiceHistory(userCommand, msg);
          return;
        }
        case 'start_demo':
          setDemoWalkthroughOpen(true);
          setReplyText('Starting the guided 5-step demo walkthrough.');
          addVoiceHistory(userCommand, 'Started guided demo walkthrough.');
          setOpen(false);
          return;
        case 'open_history':
          setHistoryOpen(true);
          setReplyText('Opened saved scans and documents.');
          speak('Opened saved scans and documents.', { force: true, priority: 'normal' });
          addVoiceHistory(userCommand, 'Opened saved history.');
          setOpen(false);
          return;
        case 'emergency_contact':
        case 'share_location':
          navigate('assistant', {
            announceText: 'Opening Voice Phone Assistant. Your trusted emergency contact and location share controls are ready.',
          });
          addVoiceHistory(userCommand, 'Opened emergency contact & location share.');
          setOpen(false);
          return;
        case 'repeat_last':
          repeatLast();
          setReplyText('Repeating the previous spoken message.');
          addVoiceHistory(userCommand, 'Repeated previous message.');
          return;
        case 'stop_speaking':
          stopSpeaking();
          setReplyText('Audio playback stopped.');
          addVoiceHistory(userCommand, 'Stopped audio playback.');
          return;
        case 'describe_surroundings':
          triggerVisionDescribeFromVoice();
          addVoiceHistory(userCommand, 'Opened AI Vision to describe surroundings.');
          setOpen(false);
          return;
        case 'start_route':
          if (action.destinationQuery) {
            setPendingNavQuery(action.destinationQuery);
          }
          navigate('navigation', {
            announceText: `Opening Smart Navigation for ${action.destinationQuery || 'your destination'}.`,
          });
          addVoiceHistory(userCommand, `Opened Smart Navigation for ${action.destinationQuery || 'destination'}.`);
          setOpen(false);
          return;
        case 'navigate_screen':
          if (action.targetScreen) {
            // navigate() announces "Opening <Screen>." followed by arrival instructions in queue
            navigate(action.targetScreen);
            addVoiceHistory(userCommand, `Opened ${action.targetScreen}.`);
            setOpen(false);
            return;
          }
          break;
        case 'toggle_contrast':
          updatePrefs({ highContrast: !prefs.highContrast });
          break;
        case 'set_text_size':
          updatePrefs({ textSize: (action.textSize as TextSize) || 'large' });
          break;
        case 'toggle_demo':
          updatePrefs({ demoMode: !prefs.demoMode });
          break;
        case 'open_settings':
          setSettingsOpen(true);
          setOpen(false);
          break;
        default:
          break;
      }

      if (action.spokenResponse) {
        setReplyText(action.spokenResponse);
        speak(action.spokenResponse, { force: true, priority: 'normal' });
        addVoiceHistory(userCommand, action.spokenResponse);
      }
    },
    [
      addVoiceHistory,
      goBack,
      navigate,
      prefs.demoMode,
      prefs.exploreByTouch,
      prefs.highContrast,
      prefs.touchToExplain,
      repeatExplanation,
      repeatLast,
      setPendingNavQuery,
      setSettingsOpen,
      setHistoryOpen,
      setDemoWalkthroughOpen,
      speak,
      speakScreenSummary,
      stopSpeaking,
      triggerVisionDescribeFromVoice,
      updatePrefs,
    ]
  );

  const handleCommand = useCallback(
    async (rawCommand: string) => {
      const cmd = rawCommand.trim();
      if (!cmd) return;
      setErrorText('');
      setTranscript(cmd);

      const local = matchLocalCommand(cmd);
      if (local) {
        cue('success');
        executeAction(local, cmd);
        return;
      }

      setProcessing(true);
      try {
        const screenContext = describeCurrentScreen(activeScreen, {
          demoMode: prefs.demoMode,
          hasCapturedScene: Boolean(capturedScene),
          capturedLabel: capturedScene?.label,
          highContrast: prefs.highContrast,
          touchToExplain: prefs.touchToExplain,
          exploreByTouch: prefs.exploreByTouch,
        });

        const res = await fetch('/api/assistant/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            command: cmd,
            currentScreen: activeScreen,
            screenContext: screenContext.slice(0, 580),
            language: prefs.preferredLang,
          }),
        });
        const data = (await res.json()) as AssistantAction & { error?: string };
        if (!res.ok) {
          throw new Error(data.error || 'Could not process voice command.');
        }
        cue('success');
        executeAction({ ...data, source: 'live-ai' }, cmd);
      } catch (err) {
        cue('error');
        const msg =
          err instanceof Error
            ? err.message
            : 'Voice command could not be processed. Try saying Open AI Vision or What is on my screen.';
        setErrorText(msg);
        speak(msg, { force: true, priority: 'critical' });
      } finally {
        setProcessing(false);
      }
    },
    [
      activeScreen,
      capturedScene,
      cue,
      executeAction,
      prefs.demoMode,
      prefs.exploreByTouch,
      prefs.highContrast,
      prefs.preferredLang,
      prefs.touchToExplain,
      speak,
    ]
  );

  const startListening = useCallback(() => {
    setErrorText('');
    setReplyText('');
    setTranscript('');
    stopSpeaking();

    if (!speechRecSupported) {
      setErrorText('Voice input is not supported in this browser. Type your command below instead.');
      return;
    }

    try {
      const rec = createSpeechRecognition(langLabelToBcp47(prefs.preferredLang));
      if (!rec) return;
      recognitionRef.current = rec;
      let latestText = '';

      rec.onstart = () => {
        setListening(true);
        cue('start');
      };
      rec.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const piece = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) {
            latestText += piece;
          } else {
            interim += piece;
          }
        }
        setTranscript((latestText || interim).trim());
      };
      rec.onerror = (event) => {
        setListening(false);
        if (event.error === 'not-allowed') {
          setErrorText(
            'Microphone access was denied. Enable microphone permission in your browser settings, or type a command below.'
          );
        } else if (event.error !== 'aborted') {
          setErrorText('Could not hear clearly. Tap the microphone to try again or type below.');
        }
      };
      rec.onend = () => {
        setListening(false);
        recognitionRef.current = null;
        if (latestText.trim()) {
          void handleCommand(latestText.trim());
        }
      };
      rec.start();
    } catch {
      setListening(false);
      setErrorText('Could not start microphone. Please type your command below.');
    }
  }, [cue, handleCommand, prefs.preferredLang, speechRecSupported, stopSpeaking]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setListening(false);
  }, []);

  // Keyboard shortcut Alt+V opens the Global Voice Assistant
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        setOpen((prev) => {
          const next = !prev;
          if (next) {
            window.setTimeout(() => startListening(), 120);
          } else {
            stopListening();
          }
          return next;
        });
      }
      if (e.key === 'Escape' && open) {
        stopListening();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, startListening, stopListening]);

  const isLanding = activeScreen === 'landing';

  return (
    <>
      {open && (
        <div
          data-explore-bypass="true"
          className="fixed inset-x-0 bottom-0 z-50 flex justify-center p-3 sm:p-6 pointer-events-none"
          role="dialog"
          aria-modal="false"
          aria-label="Global voice navigation assistant"
        >
          <div className="pointer-events-auto w-full max-w-lg rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[var(--drishti-text)]">
                  Voice Navigation Assistant
                </h2>
                <p className="text-xs text-[var(--drishti-text-muted)]">
                  Ask to open any tool, explain this page, or go back. Shortcut: Alt+V
                </p>
              </div>
              <div className="flex items-center gap-2">
                {isSpeaking && (
                  <button
                    type="button"
                    data-explore-bypass="true"
                    onClick={stopSpeaking}
                    aria-label="Stop speaking"
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--drishti-border)] text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)]"
                  >
                    <Square className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  data-explore-bypass="true"
                  onClick={() => {
                    stopListening();
                    setOpen(false);
                  }}
                  aria-label="Close voice assistant"
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--drishti-border)] text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)]"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="mt-4 flex flex-col items-center gap-3 rounded-xl bg-[var(--drishti-surface-alt)] p-4 text-center">
              <button
                type="button"
                data-explore-bypass="true"
                onClick={listening ? stopListening : startListening}
                disabled={processing}
                aria-label={listening ? 'Stop listening' : 'Start listening for voice command'}
                className={`flex h-16 w-16 items-center justify-center rounded-full border-2 transition-transform active:scale-95 ${
                  listening
                    ? 'border-[var(--drishti-cyan)] bg-[#0b6e8a] text-white'
                    : 'border-[var(--drishti-navy)] bg-[var(--drishti-navy)] text-white hover:bg-[var(--drishti-navy-soft)]'
                }`}
              >
                {processing ? (
                  <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
                ) : listening ? (
                  <MicOff className="h-7 w-7" aria-hidden="true" />
                ) : (
                  <Mic className="h-7 w-7" aria-hidden="true" />
                )}
              </button>
              <p className="text-sm font-medium text-[var(--drishti-text)]">
                {processing
                  ? 'Understanding your command…'
                  : listening
                  ? 'Listening… speak clearly now.'
                  : transcript
                  ? `You said: “${transcript}”`
                  : 'Ask “What’s on my screen?” or say a tool name'}
              </p>
              {replyText && (
                <div className="flex max-h-28 overflow-y-auto items-start gap-2 rounded-lg bg-[var(--drishti-surface)] px-3 py-2 text-left text-xs leading-relaxed text-[var(--drishti-text)] border border-[var(--drishti-border)] w-full thin-scroll">
                  <Volume2 className="h-4 w-4 mt-0.5 shrink-0 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
                  <span>{replyText}</span>
                </div>
              )}
              {errorText && (
                <p
                  role="alert"
                  className="w-full rounded-lg border border-[var(--drishti-orange-border)] bg-[var(--drishti-orange-bg)] px-3 py-2 text-left text-xs font-medium text-[var(--drishti-orange)]"
                >
                  {errorText}
                </p>
              )}
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {QUICK_COMMANDS.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  data-explore-bypass="true"
                  onClick={() => void handleCommand(cmd)}
                  className="min-h-[38px] rounded-lg border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)] transition-colors whitespace-nowrap"
                >
                  {cmd}
                </button>
              ))}
            </div>

            <form
              className="mt-3 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (textInput.trim()) {
                  const val = textInput;
                  setTextInput('');
                  void handleCommand(val);
                }
              }}
            >
              <label htmlFor="global-voice-text" className="sr-only">
                Type a voice command
              </label>
              <input
                id="global-voice-text"
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Or type a command…"
                className="min-h-[44px] flex-1 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-3.5 text-sm text-[var(--drishti-text)] placeholder:text-[var(--drishti-text-muted)]"
              />
              <button
                type="submit"
                data-explore-bypass="true"
                disabled={processing || !textInput.trim()}
                aria-label="Send command"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-[var(--drishti-navy)] px-4 text-white hover:bg-[var(--drishti-navy-soft)] disabled:opacity-50"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        </div>
      )}

      {!open && (
        <button
          type="button"
          data-explore-bypass="true"
          data-explain-name="Global Voice Assistant"
          data-explain="Tap to speak commands, navigate to any feature, go back, or ask what is on your screen. Shortcut Alt+V."
          onClick={() => {
            setOpen(true);
            cue('click');
            if (!isLanding && speechRecSupported) {
              window.setTimeout(() => startListening(), 120);
            }
          }}
          aria-label="Open global voice navigation assistant (Alt+V)"
          className="fixed bottom-5 right-5 z-40 flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full border-2 border-[#38D9F5] bg-[#101B35] text-white shadow-xl hover:bg-[#1b2c52] active:scale-95 transition-transform"
        >
          <Mic className="h-6 w-6 sm:h-7 sm:w-7 text-[#38D9F5]" aria-hidden="true" />
        </button>
      )}
    </>
  );
}
