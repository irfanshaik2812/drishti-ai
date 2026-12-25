import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {
  AccessibilityPrefs,
  AppScreen,
  CapturedScene,
  EmergencyContact,
  SavedHistoryItem,
  ServiceStatus,
  SpeechPriority,
  TextSize,
  VoiceName,
} from '../types/drishti';
import {
  isSpeechSynthesisSupported,
  langLabelToBcp47,
  playAudioCue,
} from '../utils/speech';
import {
  SCREEN_ARRIVAL_GUIDE,
  SCREEN_NAMES,
  SCREEN_OPENING_LINE,
  describeCurrentScreen,
} from '../utils/screenGuide';
import {
  DEFAULT_EMERGENCY_CONTACT,
  loadEmergencyContact,
  loadSavedHistory,
  saveEmergencyContact,
  saveHistoryList,
} from '../utils/storage';

const PREFS_STORAGE_KEY = 'drishti_ai_prefs_v1';
const VALID_VOICES: VoiceName[] = ['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'];

const DEFAULT_PREFS: AccessibilityPrefs = {
  highContrast: false,
  textSize: 'normal',
  autoSpeak: true,
  speechRate: 1.0,
  soundCues: true,
  preferredLang: 'English',
  demoMode: false,
  touchToExplain: true,
  exploreByTouch: false,
  confirmBeforeAction: true,
  useNaturalVoice: true,
  voiceName: 'Kore',
};

interface SpeakOptions {
  force?: boolean;
  lang?: string;
  priority?: SpeechPriority;
  onEnd?: () => void;
}

interface QueuedUtterance {
  text: string;
  lang?: string;
  priority: SpeechPriority;
  onEnd?: () => void;
}

interface AccessibilityContextValue {
  prefs: AccessibilityPrefs;
  updatePrefs: (patch: Partial<AccessibilityPrefs>) => void;
  activeScreen: AppScreen;
  canGoBack: boolean;
  navigate: (screen: AppScreen, options?: { announceText?: string; silent?: boolean }) => void;
  goBack: () => void;
  isSpeaking: boolean;
  isPaused: boolean;
  voiceEngineUsed: 'ai' | 'browser' | null;
  ttsLimited: boolean;
  lastSpoken: string;
  lastExplanation: string;
  recordExplanation: (text: string) => void;
  repeatExplanation: () => void;
  speechSupported: boolean;
  speak: (text: string, opts?: SpeakOptions) => void;
  speakSequence: (lines: string[], opts?: { force?: boolean; lang?: string }) => void;
  speakScreenSummary: () => string;
  confirmActionSpoken: (message: string) => void;
  stopSpeaking: () => void;
  pauseSpeaking: () => void;
  resumeSpeaking: () => void;
  repeatLast: () => void;
  announce: (text: string) => void;
  cue: (kind: 'start' | 'success' | 'error' | 'click') => void;
  capturedScene: CapturedScene | null;
  setCapturedScene: (scene: CapturedScene | null) => void;
  pendingVisionAction: boolean;
  consumePendingVisionAction: () => void;
  triggerVisionDescribeFromVoice: () => void;
  pendingNavQuery: string;
  setPendingNavQuery: (query: string) => void;
  serviceStatus: ServiceStatus;
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
  historyOpen: boolean;
  setHistoryOpen: (open: boolean) => void;
  demoWalkthroughOpen: boolean;
  setDemoWalkthroughOpen: (open: boolean) => void;
  liveAnnouncement: string;
  voiceHistory: Array<{ id: string; command: string; response: string; timestamp: number }>;
  addVoiceHistory: (command: string, response: string) => void;
  savedHistory: SavedHistoryItem[];
  addSavedHistoryItem: (item: Omit<SavedHistoryItem, 'id' | 'timestamp'>) => void;
  deleteSavedHistoryItem: (id: string) => void;
  clearSavedHistory: () => void;
  emergencyContact: EmergencyContact;
  updateEmergencyContact: (contact: EmergencyContact) => void;
  clearEmergencyContact: () => void;
}

const AccessibilityContext = createContext<AccessibilityContextValue | null>(null);

function loadStoredPrefs(): AccessibilityPrefs {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<AccessibilityPrefs>;
    const voice = VALID_VOICES.includes(parsed.voiceName as VoiceName)
      ? (parsed.voiceName as VoiceName)
      : 'Kore';
    return {
      highContrast: Boolean(parsed.highContrast),
      textSize:
        parsed.textSize === 'large' || parsed.textSize === 'xlarge' ? parsed.textSize : 'normal',
      autoSpeak: typeof parsed.autoSpeak === 'boolean' ? parsed.autoSpeak : true,
      speechRate:
        typeof parsed.speechRate === 'number' && parsed.speechRate >= 0.6 && parsed.speechRate <= 1.8
          ? parsed.speechRate
          : 1.0,
      soundCues: typeof parsed.soundCues === 'boolean' ? parsed.soundCues : true,
      preferredLang: typeof parsed.preferredLang === 'string' ? parsed.preferredLang : 'English',
      demoMode: Boolean(parsed.demoMode),
      touchToExplain: typeof parsed.touchToExplain === 'boolean' ? parsed.touchToExplain : true,
      exploreByTouch: Boolean(parsed.exploreByTouch),
      confirmBeforeAction:
        typeof parsed.confirmBeforeAction === 'boolean' ? parsed.confirmBeforeAction : true,
      useNaturalVoice:
        typeof parsed.useNaturalVoice === 'boolean' ? parsed.useNaturalVoice : true,
      voiceName: voice,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function screenLabel(screen: AppScreen): string {
  return SCREEN_NAMES[screen];
}

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<AccessibilityPrefs>(loadStoredPrefs);
  const [activeScreen, setActiveScreen] = useState<AppScreen>('landing');
  const [historyStack, setHistoryStack] = useState<AppScreen[]>([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [voiceEngineUsed, setVoiceEngineUsed] = useState<'ai' | 'browser' | null>(null);
  const [ttsLimited, setTtsLimited] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      const until = Number(window.sessionStorage.getItem('drishti_tts_backoff_until') || '0');
      return Number.isFinite(until) && until > Date.now();
    } catch {
      return false;
    }
  });
  const [lastSpoken, setLastSpoken] = useState('');
  const [lastExplanation, setLastExplanation] = useState('');
  const [capturedScene, setCapturedScene] = useState<CapturedScene | null>(null);
  const [pendingVisionAction, setPendingVisionAction] = useState(false);
  const [pendingNavQuery, setPendingNavQuery] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [demoWalkthroughOpen, setDemoWalkthroughOpen] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [serviceStatus, setServiceStatus] = useState<ServiceStatus>({
    geminiConfigured: true,
    mapsServerKeyConfigured: false,
  });
  const [voiceHistory, setVoiceHistory] = useState<
    Array<{ id: string; command: string; response: string; timestamp: number }>
  >([]);
  const [savedHistory, setSavedHistory] = useState<SavedHistoryItem[]>(loadSavedHistory);
  const [emergencyContact, setEmergencyContact] = useState<EmergencyContact>(loadEmergencyContact);

  const speechSupported = isSpeechSynthesisSupported() || prefs.useNaturalVoice;
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;
  const activeScreenRef = useRef(activeScreen);
  activeScreenRef.current = activeScreen;
  const capturedSceneRef = useRef(capturedScene);
  capturedSceneRef.current = capturedScene;
  const lastSpokenRef = useRef(lastSpoken);
  lastSpokenRef.current = lastSpoken;
  const lastExplanationRef = useRef(lastExplanation);
  lastExplanationRef.current = lastExplanation;
  const serviceStatusRef = useRef(serviceStatus);
  serviceStatusRef.current = serviceStatus;

  // Smart non-interrupting speech queue + natural AI audio playback refs
  const speechQueueRef = useRef<QueuedUtterance[]>([]);
  const activePriorityRef = useRef<SpeechPriority | null>(null);
  const lastHintRef = useRef<{ text: string; time: number }>({ text: '', time: 0 });
  const isSpeakingRef = useRef(false);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const activeTtsAbortRef = useRef<AbortController | null>(null);
  const ttsCacheRef = useRef<Map<string, string>>(new Map());
  const speechGenRef = useRef(0);
  const ttsBackoffUntilRef = useRef<number>((() => {
    if (typeof window === 'undefined') return 0;
    try {
      return Number(window.sessionStorage.getItem('drishti_tts_backoff_until') || '0') || 0;
    } catch {
      return 0;
    }
  })());

  // Apply high contrast & text size to documentElement
  useEffect(() => {
    const root = document.documentElement;
    if (prefs.highContrast) {
      root.classList.add('high-contrast');
    } else {
      root.classList.remove('high-contrast');
    }
    root.setAttribute('data-text-size', prefs.textSize);
    try {
      window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota errors
    }
  }, [prefs]);

  // Persist local history & emergency contact
  useEffect(() => {
    saveHistoryList(savedHistory);
  }, [savedHistory]);

  useEffect(() => {
    saveEmergencyContact(emergencyContact);
  }, [emergencyContact]);

  // Check backend service configuration once on load (never leaks secrets)
  useEffect(() => {
    let cancelled = false;
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) {
          setServiceStatus({
            geminiConfigured: Boolean(data.geminiConfigured),
            mapsServerKeyConfigured: Boolean(data.mapsServerKeyConfigured),
          });
          if (data.ttsAvailable === false) {
            const backoff = Date.now() + 15 * 60 * 1000;
            ttsBackoffUntilRef.current = backoff;
            setTtsLimited(true);
            try {
              window.sessionStorage.setItem('drishti_tts_backoff_until', String(backoff));
            } catch {
              // ignore
            }
          }
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const announce = useCallback((text: string) => {
    setLiveAnnouncement('');
    window.setTimeout(() => setLiveAnnouncement(text), 40);
  }, []);

  const cue = useCallback((kind: 'start' | 'success' | 'error' | 'click') => {
    if (prefsRef.current.soundCues) {
      playAudioCue(kind);
    }
  }, []);

  const haltCurrentAudioOnly = useCallback(() => {
    speechGenRef.current += 1;
    if (activeTtsAbortRef.current) {
      activeTtsAbortRef.current.abort();
      activeTtsAbortRef.current = null;
    }
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current.src = '';
      activeAudioRef.current = null;
    }
    if (isSpeechSynthesisSupported()) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const speakBrowserFallback = useCallback(
    (item: QueuedUtterance, gen: number, onFinished: () => void) => {
      if (!isSpeechSynthesisSupported()) {
        onFinished();
        return;
      }
      try {
        const utterance = new SpeechSynthesisUtterance(item.text);
        const bcp47 = langLabelToBcp47(item.lang || prefsRef.current.preferredLang);
        utterance.lang = bcp47;
        utterance.rate = prefsRef.current.speechRate;

        const voices = window.speechSynthesis.getVoices();
        const matchedVoice =
          voices.find((v) => v.lang.toLowerCase() === bcp47.toLowerCase()) ||
          voices.find((v) => v.lang.toLowerCase().startsWith(bcp47.slice(0, 2).toLowerCase()));
        if (matchedVoice) {
          utterance.voice = matchedVoice;
        }

        setVoiceEngineUsed('browser');
        utterance.onend = () => {
          if (speechGenRef.current !== gen) return;
          item.onEnd?.();
          onFinished();
        };
        utterance.onerror = () => {
          if (speechGenRef.current !== gen) return;
          onFinished();
        };
        window.speechSynthesis.speak(utterance);
      } catch {
        onFinished();
      }
    },
    []
  );

  const flushQueue = useCallback(() => {
    const next = speechQueueRef.current.shift();
    if (!next) {
      activePriorityRef.current = null;
      isSpeakingRef.current = false;
      setIsSpeaking(false);
      setIsPaused(false);
      setVoiceEngineUsed(null);
      return;
    }

    const gen = ++speechGenRef.current;
    activePriorityRef.current = next.priority;
    isSpeakingRef.current = true;
    setIsSpeaking(true);
    setIsPaused(false);

    const shouldUseNatural =
      prefsRef.current.useNaturalVoice &&
      serviceStatusRef.current.geminiConfigured &&
      Date.now() >= ttsBackoffUntilRef.current &&
      next.priority !== 'hint' &&
      next.text.length >= 40 &&
      next.text.length <= 850;

    if (!shouldUseNatural) {
      speakBrowserFallback(next, gen, () => flushQueue());
      return;
    }

    const bcp47 = langLabelToBcp47(next.lang || prefsRef.current.preferredLang);
    const voice = prefsRef.current.voiceName;
    const cacheKey = `${voice}:${bcp47}:${next.text.slice(0, 320)}`;
    const cachedDataUrl = ttsCacheRef.current.get(cacheKey);

    const playWavDataUrl = (dataUrl: string) => {
      if (speechGenRef.current !== gen) return;
      try {
        const audio = new Audio(dataUrl);
        audio.playbackRate = Math.min(1.5, Math.max(0.75, prefsRef.current.speechRate));
        activeAudioRef.current = audio;
        setVoiceEngineUsed('ai');

        audio.onended = () => {
          if (speechGenRef.current !== gen) return;
          activeAudioRef.current = null;
          next.onEnd?.();
          flushQueue();
        };
        audio.onerror = () => {
          if (speechGenRef.current !== gen) return;
          activeAudioRef.current = null;
          speakBrowserFallback(next, gen, () => flushQueue());
        };
        audio.play().catch(() => {
          if (speechGenRef.current !== gen) return;
          activeAudioRef.current = null;
          speakBrowserFallback(next, gen, () => flushQueue());
        });
      } catch {
        speakBrowserFallback(next, gen, () => flushQueue());
      }
    };

    if (cachedDataUrl) {
      playWavDataUrl(cachedDataUrl);
      return;
    }

    const controller = new AbortController();
    activeTtsAbortRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort(), 9000);

    fetch('/api/tts/speak', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        text: next.text,
        language: bcp47,
        voice,
      }),
    })
      .then(async (res) => {
        window.clearTimeout(timeoutId);
        if (activeTtsAbortRef.current === controller) {
          activeTtsAbortRef.current = null;
        }
        const data = (await res.json()) as {
          audioBase64?: string;
          mimeType?: string;
          fallback?: string;
          code?: string;
          retryAfterSeconds?: number;
        };

        if (!res.ok || data.fallback === 'browser' || !data.audioBase64) {
          if (data.code === 'TTS_RATE_LIMITED' || res.status === 429) {
            const waitSec = typeof data.retryAfterSeconds === 'number' ? data.retryAfterSeconds : 900;
            const until = Date.now() + waitSec * 1000;
            ttsBackoffUntilRef.current = until;
            setTtsLimited(true);
            try {
              window.sessionStorage.setItem('drishti_tts_backoff_until', String(until));
            } catch {
              // ignore
            }
          }
          if (speechGenRef.current !== gen) return;
          speakBrowserFallback(next, gen, () => flushQueue());
          return;
        }

        const dataUrl = `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`;
        if (ttsCacheRef.current.size >= 24) {
          const oldestKey = ttsCacheRef.current.keys().next().value;
          if (oldestKey) ttsCacheRef.current.delete(oldestKey);
        }
        ttsCacheRef.current.set(cacheKey, dataUrl);
        playWavDataUrl(dataUrl);
      })
      .catch(() => {
        window.clearTimeout(timeoutId);
        if (activeTtsAbortRef.current === controller) {
          activeTtsAbortRef.current = null;
        }
        if (speechGenRef.current !== gen) return;
        // Seamless fallback to browser speech synthesis
        speakBrowserFallback(next, gen, () => flushQueue());
      });
  }, [speakBrowserFallback]);

  const stopSpeaking = useCallback(() => {
    speechQueueRef.current = [];
    activePriorityRef.current = null;
    isSpeakingRef.current = false;
    haltCurrentAudioOnly();
    setIsSpeaking(false);
    setIsPaused(false);
    setVoiceEngineUsed(null);
  }, [haltCurrentAudioOnly]);

  const speak = useCallback(
    (text: string, opts?: SpeakOptions) => {
      const clean = text.trim();
      if (!clean) return;

      const priority: SpeechPriority = opts?.priority || 'normal';

      if (priority === 'hint') {
        const now = Date.now();
        if (lastHintRef.current.text === clean && now - lastHintRef.current.time < 3000) {
          return;
        }
        if (
          isSpeakingRef.current &&
          (activePriorityRef.current === 'normal' || activePriorityRef.current === 'critical')
        ) {
          announce(clean);
          return;
        }
        lastHintRef.current = { text: clean, time: now };
        setLastExplanation(clean);
      } else {
        setLastSpoken(clean);
      }

      announce(clean);

      if (!opts?.force && !prefsRef.current.autoSpeak) {
        return;
      }

      if (priority === 'critical') {
        speechQueueRef.current = [{ text: clean, lang: opts?.lang, priority, onEnd: opts?.onEnd }];
        haltCurrentAudioOnly();
        flushQueue();
        return;
      }

      if (priority === 'hint') {
        speechQueueRef.current = [{ text: clean, lang: opts?.lang, priority, onEnd: opts?.onEnd }];
        if (activePriorityRef.current === 'hint') {
          haltCurrentAudioOnly();
          flushQueue();
        } else if (!isSpeakingRef.current) {
          flushQueue();
        }
        return;
      }

      if (activePriorityRef.current === 'hint') {
        speechQueueRef.current = [{ text: clean, lang: opts?.lang, priority, onEnd: opts?.onEnd }];
        haltCurrentAudioOnly();
        flushQueue();
        return;
      }

      speechQueueRef.current.push({ text: clean, lang: opts?.lang, priority, onEnd: opts?.onEnd });
      if (!isSpeakingRef.current) {
        flushQueue();
      }
    },
    [announce, flushQueue, haltCurrentAudioOnly]
  );

  const speakSequence = useCallback(
    (lines: string[], opts?: { force?: boolean; lang?: string }) => {
      const cleaned = lines.map((l) => l.trim()).filter(Boolean);
      if (cleaned.length === 0) return;

      setLastSpoken(cleaned.join(' '));
      announce(cleaned.join(' '));

      if (!opts?.force && !prefsRef.current.autoSpeak) return;

      if (activePriorityRef.current === 'hint') {
        haltCurrentAudioOnly();
        speechQueueRef.current = [];
        isSpeakingRef.current = false;
      }

      for (const line of cleaned) {
        speechQueueRef.current.push({ text: line, lang: opts?.lang, priority: 'normal' });
      }
      if (!isSpeakingRef.current) {
        flushQueue();
      }
    },
    [announce, flushQueue, haltCurrentAudioOnly]
  );

  const recordExplanation = useCallback((text: string) => {
    const clean = text.trim();
    if (clean) setLastExplanation(clean);
  }, []);

  const repeatExplanation = useCallback(() => {
    if (lastExplanationRef.current) {
      speak(lastExplanationRef.current, { force: true, priority: 'critical' });
    } else if (lastSpokenRef.current) {
      speak(lastSpokenRef.current, { force: true, priority: 'critical' });
    } else {
      speak('Focus or tap any control first to hear its explanation.', {
        force: true,
        priority: 'critical',
      });
    }
  }, [speak]);

  const confirmActionSpoken = useCallback(
    (message: string) => {
      if (prefsRef.current.confirmBeforeAction) {
        speak(message, { force: true, priority: 'normal' });
      } else {
        announce(message);
      }
    },
    [announce, speak]
  );

  const pauseSpeaking = useCallback(() => {
    if (activeAudioRef.current && !activeAudioRef.current.paused) {
      activeAudioRef.current.pause();
      setIsPaused(true);
      return;
    }
    if (isSpeechSynthesisSupported() && window.speechSynthesis.speaking) {
      window.speechSynthesis.pause();
      setIsPaused(true);
    }
  }, []);

  const resumeSpeaking = useCallback(() => {
    if (activeAudioRef.current && activeAudioRef.current.paused) {
      void activeAudioRef.current.play().catch(() => {});
      setIsPaused(false);
      return;
    }
    if (isSpeechSynthesisSupported() && window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
    }
  }, []);

  const repeatLast = useCallback(() => {
    if (lastSpokenRef.current) {
      speak(lastSpokenRef.current, { force: true, priority: 'critical' });
    } else {
      speak('There is no previous message to repeat yet.', { force: true, priority: 'critical' });
    }
  }, [speak]);

  const speakScreenSummary = useCallback(() => {
    const summary = describeCurrentScreen(activeScreenRef.current, {
      demoMode: prefsRef.current.demoMode,
      hasCapturedScene: Boolean(capturedSceneRef.current),
      capturedLabel: capturedSceneRef.current?.label,
      highContrast: prefsRef.current.highContrast,
      touchToExplain: prefsRef.current.touchToExplain,
      exploreByTouch: prefsRef.current.exploreByTouch,
    });
    setLastExplanation(summary);
    speak(summary, { force: true, priority: 'normal' });
    return summary;
  }, [speak]);

  const updatePrefs = useCallback((patch: Partial<AccessibilityPrefs>) => {
    setPrefs((prev) => ({ ...prev, ...patch }));
  }, []);

  const navigate = useCallback(
    (screen: AppScreen, options?: { announceText?: string; silent?: boolean }) => {
      const current = activeScreenRef.current;
      if (current !== screen) {
        setHistoryStack((prev) => [...prev.slice(-12), current]);
      }

      setActiveScreen(screen);
      window.scrollTo({ top: 0, behavior: 'auto' });
      cue('click');

      if (!options?.silent) {
        if (options?.announceText) {
          speak(options.announceText, { force: false, priority: 'normal' });
        } else {
          speakSequence([SCREEN_OPENING_LINE[screen], SCREEN_ARRIVAL_GUIDE[screen]]);
        }
      }

      window.setTimeout(() => {
        const mainEl = document.getElementById('main-content');
        if (mainEl) {
          mainEl.focus({ preventScroll: true });
        }
      }, 60);
    },
    [cue, speak, speakSequence]
  );

  const goBack = useCallback(() => {
    setHistoryStack((prev) => {
      if (prev.length === 0) {
        const fallback: AppScreen = activeScreenRef.current === 'dashboard' ? 'landing' : 'dashboard';
        setActiveScreen(fallback);
        window.scrollTo({ top: 0, behavior: 'auto' });
        speakSequence([SCREEN_OPENING_LINE[fallback], SCREEN_ARRIVAL_GUIDE[fallback]], {
          force: true,
        });
        return [];
      }
      const nextStack = prev.slice(0, -1);
      const target = prev[prev.length - 1];
      setActiveScreen(target);
      window.scrollTo({ top: 0, behavior: 'auto' });
      speakSequence([`Going back. ${SCREEN_OPENING_LINE[target]}`, SCREEN_ARRIVAL_GUIDE[target]], {
        force: true,
      });
      return nextStack;
    });
    cue('click');
  }, [cue, speakSequence]);

  const triggerVisionDescribeFromVoice = useCallback(() => {
    const current = activeScreenRef.current;
    if (current !== 'vision') {
      setHistoryStack((prev) => [...prev.slice(-12), current]);
    }
    setActiveScreen('vision');
    setPendingVisionAction(true);
    window.scrollTo({ top: 0, behavior: 'auto' });
    speakSequence([
      'Opening AI Vision.',
      'You are now on AI Vision. Preparing to describe your surroundings.',
    ]);
  }, [speakSequence]);

  const consumePendingVisionAction = useCallback(() => {
    setPendingVisionAction(false);
  }, []);

  const addVoiceHistory = useCallback((command: string, response: string) => {
    setVoiceHistory((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        command,
        response,
        timestamp: Date.now(),
      },
      ...prev.slice(0, 14),
    ]);
  }, []);

  const addSavedHistoryItem = useCallback((item: Omit<SavedHistoryItem, 'id' | 'timestamp'>) => {
    const newItem: SavedHistoryItem = {
      ...item,
      id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
    };
    setSavedHistory((prev) => {
      // Avoid duplicate consecutive identical entry
      const top = prev[0];
      if (top && top.type === newItem.type && top.summary === newItem.summary) {
        return prev;
      }
      return [newItem, ...prev.slice(0, 29)];
    });
  }, []);

  const deleteSavedHistoryItem = useCallback((id: string) => {
    setSavedHistory((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearSavedHistory = useCallback(() => {
    setSavedHistory([]);
  }, []);

  const updateEmergencyContact = useCallback((contact: EmergencyContact) => {
    setEmergencyContact(contact);
  }, []);

  const clearEmergencyContact = useCallback(() => {
    setEmergencyContact(DEFAULT_EMERGENCY_CONTACT);
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (demoWalkthroughOpen) {
          setDemoWalkthroughOpen(false);
          stopSpeaking();
        } else if (historyOpen) {
          setHistoryOpen(false);
          speak('Saved history closed.', { force: true, priority: 'normal' });
        } else if (settingsOpen) {
          setSettingsOpen(false);
          speak('Settings closed.', { force: true, priority: 'normal' });
        } else {
          stopSpeaking();
        }
        return;
      }

      if (!e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === 'h') {
        e.preventDefault();
        navigate('dashboard');
      } else if (key === 'b') {
        e.preventDefault();
        goBack();
      } else if (key === 'w') {
        e.preventDefault();
        speakScreenSummary();
      } else if (key === 'e') {
        e.preventDefault();
        repeatExplanation();
      } else if (key === 't') {
        e.preventDefault();
        setPrefs((prev) => {
          const next = !prev.touchToExplain;
          speak(
            next
              ? 'Touch-to-Explain announcements enabled.'
              : 'Touch-to-Explain announcements paused.',
            { force: true, priority: 'critical' }
          );
          return { ...prev, touchToExplain: next };
        });
      } else if (key === '1') {
        e.preventDefault();
        navigate('vision');
      } else if (key === '2') {
        e.preventDefault();
        navigate('read');
      } else if (key === '3') {
        e.preventDefault();
        navigate('ask');
      } else if (key === '4') {
        e.preventDefault();
        navigate('navigation');
      } else if (key === '5') {
        e.preventDefault();
        navigate('assistant');
      } else if (key === 'c') {
        e.preventDefault();
        setPrefs((prev) => {
          const next = !prev.highContrast;
          speak(next ? 'High contrast mode enabled.' : 'High contrast mode disabled.', {
            force: true,
            priority: 'critical',
          });
          return { ...prev, highContrast: next };
        });
      } else if (key === 'r') {
        e.preventDefault();
        repeatLast();
      } else if (key === 's') {
        e.preventDefault();
        setSettingsOpen((o) => !o);
      } else if (key === '+') {
        e.preventDefault();
        const order: TextSize[] = ['normal', 'large', 'xlarge'];
        setPrefs((prev) => {
          const next = order[Math.min(2, order.indexOf(prev.textSize) + 1)];
          speak(`Text size set to ${next}.`, { force: true, priority: 'critical' });
          return { ...prev, textSize: next };
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    demoWalkthroughOpen,
    goBack,
    historyOpen,
    navigate,
    repeatExplanation,
    repeatLast,
    settingsOpen,
    speak,
    speakScreenSummary,
    stopSpeaking,
  ]);

  return (
    <AccessibilityContext.Provider
      value={{
        prefs,
        updatePrefs,
        activeScreen,
        canGoBack: historyStack.length > 0 || activeScreen !== 'landing',
        navigate,
        goBack,
        isSpeaking,
        isPaused,
        voiceEngineUsed,
        ttsLimited,
        lastSpoken,
        lastExplanation,
        recordExplanation,
        repeatExplanation,
        speechSupported,
        speak,
        speakSequence,
        speakScreenSummary,
        confirmActionSpoken,
        stopSpeaking,
        pauseSpeaking,
        resumeSpeaking,
        repeatLast,
        announce,
        cue,
        capturedScene,
        setCapturedScene,
        pendingVisionAction,
        consumePendingVisionAction,
        triggerVisionDescribeFromVoice,
        pendingNavQuery,
        setPendingNavQuery,
        serviceStatus,
        settingsOpen,
        setSettingsOpen,
        historyOpen,
        setHistoryOpen,
        demoWalkthroughOpen,
        setDemoWalkthroughOpen,
        liveAnnouncement,
        voiceHistory,
        addVoiceHistory,
        savedHistory,
        addSavedHistoryItem,
        deleteSavedHistoryItem,
        clearSavedHistory,
        emergencyContact,
        updateEmergencyContact,
        clearEmergencyContact,
      }}
    >
      {children}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {liveAnnouncement}
      </div>
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility(): AccessibilityContextValue {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) {
    throw new Error('useAccessibility must be used within AccessibilityProvider');
  }
  return ctx;
}
