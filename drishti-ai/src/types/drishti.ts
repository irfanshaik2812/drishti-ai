export type AppScreen =
  | 'landing'
  | 'setup'
  | 'dashboard'
  | 'vision'
  | 'read'
  | 'ask'
  | 'navigation'
  | 'assistant'
  | 'indoor'
  | 'companion'
  | 'conversation'
  | 'translator'
  | 'transport'
  | 'appliance'
  | 'find-object'
  | 'clothing'
  | 'product'
  | 'currency'
  | 'medicine';

export type FeatureId =
  | 'vision'
  | 'read'
  | 'ask'
  | 'navigation'
  | 'assistant'
  | 'indoor'
  | 'companion'
  | 'conversation'
  | 'translator'
  | 'transport'
  | 'appliance'
  | 'find-object'
  | 'clothing'
  | 'product'
  | 'currency'
  | 'medicine';

export type ToolAnalysisMode =
  | 'indoor'
  | 'transport'
  | 'appliance'
  | 'find-object'
  | 'clothing'
  | 'product'
  | 'currency'
  | 'medicine';

export interface CompanionProfile {
  displayName: string;
  detailLevel: 'concise' | 'detailed';
  tone: 'warm' | 'direct' | 'encouraging';
  savedNotes: string;
  approved: boolean;
}

export type TextSize = 'normal' | 'large' | 'xlarge';

export type VoiceName = 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';

export interface AccessibilityPrefs {
  highContrast: boolean;
  textSize: TextSize;
  autoSpeak: boolean;
  speechRate: number;
  soundCues: boolean;
  preferredLang: string;
  demoMode: boolean;
  touchToExplain: boolean;
  exploreByTouch: boolean;
  confirmBeforeAction: boolean;
  useNaturalVoice: boolean;
  voiceName: VoiceName;
}

export type SpeechPriority = 'critical' | 'normal' | 'hint';

export interface VisionResult {
  summary: string;
  detailedDescription: string;
  objects: string[];
  spatialLayout: string;
  hazards: string[];
  source: 'live-ai' | 'demo';
  timestamp: number;
}

export interface OcrResult {
  extractedText: string;
  spokenSummary: string;
  detectedLanguage: string;
  targetLanguage: string;
  source: 'live-ai' | 'demo';
  timestamp: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
  source?: 'live-ai' | 'demo';
}

export interface CapturedScene {
  id: string;
  dataUrl: string;
  mimeType: string;
  label: string;
  isDemo: boolean;
  demoScenarioId?: string;
  description?: VisionResult;
}

export interface SavedHistoryItem {
  id: string;
  type: 'vision' | 'ocr';
  title: string;
  summary: string;
  detailedDescription?: string;
  extractedText?: string;
  objects?: string[];
  hazards?: string[];
  source: 'live-ai' | 'demo';
  thumbnailUrl?: string;
  language?: string;
  timestamp: number;
}

export interface EmergencyContact {
  name: string;
  phone: string;
  relationship: string;
  defaultMessage: string;
}

export interface DemoSampleScenario {
  id: string;
  category: 'vision' | 'ocr' | 'street';
  title: string;
  shortLabel: string;
  imageUrl: string;
  alt: string;
  visionResult: VisionResult;
  ocrResult?: OcrResult;
  suggestedQuestions: string[];
  qaResponses: Array<{
    keywords: string[];
    answer: string;
  }>;
  defaultFallbackAnswer: string;
}

export interface RouteStepItem {
  instruction: string;
  distanceMeters: number;
  durationSeconds: number;
  maneuver?: string;
  landmarkNote?: string;
}

export interface AssistantAction {
  intent:
    | 'navigate_screen'
    | 'describe_surroundings'
    | 'describe_screen'
    | 'go_back'
    | 'repeat_explanation'
    | 'start_route'
    | 'start_demo'
    | 'open_history'
    | 'emergency_contact'
    | 'share_location'
    | 'repeat_last'
    | 'stop_speaking'
    | 'toggle_contrast'
    | 'toggle_touch_explain'
    | 'toggle_explore_touch'
    | 'set_text_size'
    | 'toggle_demo'
    | 'read_time'
    | 'open_settings'
    | 'general_reply';
  targetScreen?: AppScreen;
  destinationQuery?: string;
  textSize?: TextSize;
  enabled?: boolean;
  spokenResponse: string;
  source: 'local' | 'live-ai';
}

export interface ServiceStatus {
  geminiConfigured: boolean;
  mapsServerKeyConfigured: boolean;
}
