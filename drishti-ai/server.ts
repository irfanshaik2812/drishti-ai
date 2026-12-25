import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const MAX_BASE64_LENGTH = 8 * 1024 * 1024; // ~6MB raw image binary
const VALID_MODES = new Set(['WALK', 'DRIVE', 'TRANSIT', 'BICYCLE']);

const ALLOWED_TTS_VOICES = new Set(['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr']);
const MAX_TTS_TEXT_LENGTH = 900;
const MAX_TTS_CACHE_ITEMS = 32;

const ttsAudioCache = new Map<string, { audioBase64: string; mimeType: string; voice: string }>();
let ttsCooldownUntil = 0;

function parseRetryAfterSeconds(rawError: string): number {
  const match = rawError.match(/retry in\s+(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?/i);
  if (match) {
    const hrs = Number(match[1] || 0);
    const mins = Number(match[2] || 0);
    const secs = Number(match[3] || 0);
    const total = hrs * 3600 + mins * 60 + secs;
    if (total > 0) return Math.min(total, 24 * 3600);
  }
  return 15 * 60;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

let cachedAudioClient: GoogleGenAI | null = null;
let cachedAudioKey = '';

function getAudioGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  if (!cachedAudioClient || cachedAudioKey !== apiKey) {
    cachedAudioKey = apiKey;
    cachedAudioClient = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAudioClient;
}

function parseImagePayload(
  rawData: unknown,
  rawMimeType: unknown
): { data: string; mimeType: string } | { error: string } {
  if (typeof rawData !== 'string' || !rawData.trim()) {
    return { error: 'Please provide a valid image before analyzing.' };
  }

  let base64 = rawData.trim();
  let mimeType = typeof rawMimeType === 'string' ? rawMimeType.trim().toLowerCase() : 'image/jpeg';

  // Strip optional data URL prefix if client sends one
  const match = base64.match(/^data:([^;]+);base64,(.+)$/s);
  if (match) {
    mimeType = match[1].toLowerCase();
    base64 = match[2].trim();
  }

  if (!ALLOWED_IMAGE_MIME.has(mimeType)) {
    return { error: 'Unsupported image format. Please use JPEG, PNG, or WebP.' };
  }

  if (base64.length > MAX_BASE64_LENGTH) {
    return { error: 'Image is too large. Please capture or upload an image under 6 MB.' };
  }

  if (!/^[A-Za-z0-9+/=\s]+$/.test(base64)) {
    return { error: 'Image data is malformed. Please retake the photo and try again.' };
  }

  return { data: base64.replace(/\s+/g, ''), mimeType };
}

function parseJsonSafe<T>(text: string | undefined, fallback: T): T {
  if (!text) return fallback;
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    // Strip optional markdown code fences if returned
    const stripped = trimmed.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
    try {
      return JSON.parse(stripped) as T;
    } catch {
      return fallback;
    }
  }
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();
  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('401') || lower.includes('403')) {
    return {
      status: 403,
      message: 'The AI service key is invalid or unauthorized. Please check GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'The AI service is temporarily rate-limited. Please wait a moment and try again, or try Demo Mode.',
    };
  }
  return {
    status: 502,
    message: 'Unable to complete AI analysis right now. Please try again or switch to Demo Mode.',
  };
}

function mapServerTravelMode(mode: unknown): string {
  const upper = typeof mode === 'string' ? mode.toUpperCase() : 'WALK';
  if (upper === 'WALKING') return 'WALK';
  if (upper === 'DRIVING') return 'DRIVE';
  if (upper === 'BICYCLING') return 'BICYCLE';
  return VALID_MODES.has(upper) ? upper : 'WALK';
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '10mb' }));

  // Health & capability status (never exposes key values)
  app.get('/api/health', (_req, res) => {
    const geminiConfigured = Boolean(
      process.env.GEMINI_API_KEY?.trim() &&
        process.env.GEMINI_API_KEY.trim() !== 'MY_GEMINI_API_KEY'
    );
    const mapsServerKeyConfigured = Boolean(process.env.GOOGLE_MAPS_API_KEY?.trim());
    const ttsAvailable = geminiConfigured && Date.now() >= ttsCooldownUntil;
    res.json({
      status: 'ok',
      geminiConfigured,
      mapsServerKeyConfigured,
      ttsAvailable,
    });
  });

  // 1. POST /api/vision/describe — Spatial description for visually impaired users
  app.post('/api/vision/describe', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Live AI Vision is not configured because GEMINI_API_KEY is missing. Use Demo Mode to preview sample scenes.',
        code: 'AI_NOT_CONFIGURED',
      });
      return;
    }

    const parsed = parseImagePayload(req.body?.imageBase64, req.body?.mimeType);
    if ('error' in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }

    const detailLevel = req.body?.detailLevel === 'concise' ? 'concise' : 'detailed';
    const language = typeof req.body?.language === 'string' ? req.body.language.slice(0, 40) : 'English';

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: [
          {
            type: 'image',
            mime_type: parsed.mimeType,
            data: parsed.data,
          },
          {
            type: 'text',
            text:
              detailLevel === 'concise'
                ? `Describe what is directly in front of the user in clear, natural spoken ${language}. Include spatial positions (left, right, straight ahead, behind). Mention any obstacles or hazards calmly.`
                : `Provide an accessible, clear spatial description of this scene in natural spoken ${language} for a blind or visually impaired user. Explain objects from nearest to farthest using clock or directional cues (left, right, in front, behind). List visible objects and any potential obstacles or caution items.`,
          },
        ],
        system_instruction:
          'You are DRISHTI AI, a calm, accurate spatial vision assistant for blind and visually impaired people. Speak clearly in plain everyday words without visual jargon. Never hallucinate items that are not visible; if the image is blurry or dark, say so plainly.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: {
                type: 'string',
                description: 'One or two clear spoken sentences describing the immediate scene.',
              },
              detailedDescription: {
                type: 'string',
                description: 'Full spatial description suitable for reading aloud.',
              },
              objects: {
                type: 'array',
                items: { type: 'string' },
                description: 'Up to 8 prominent visible objects.',
              },
              spatialLayout: {
                type: 'string',
                description: 'Directional breakdown of left, center, right, and background.',
              },
              hazards: {
                type: 'array',
                items: { type: 'string' },
                description: 'Potential tripping, traffic, or low-clearance caution items if clearly visible. Empty array if none.',
              },
            },
            required: ['summary', 'detailedDescription', 'objects', 'spatialLayout', 'hazards'],
          },
        },
      });

      const data = parseJsonSafe(interaction.output_text, {
        summary: interaction.output_text?.trim() || 'Unable to generate a clear description for this image.',
        detailedDescription: interaction.output_text?.trim() || '',
        objects: [] as string[],
        spatialLayout: '',
        hazards: [] as string[],
      });

      res.json({
        summary: String(data.summary || ''),
        detailedDescription: String(data.detailedDescription || data.summary || ''),
        objects: Array.isArray(data.objects) ? data.objects.slice(0, 10).map(String) : [],
        spatialLayout: String(data.spatialLayout || ''),
        hazards: Array.isArray(data.hazards) ? data.hazards.slice(0, 6).map(String) : [],
        source: 'live-ai',
        timestamp: Date.now(),
      });
    } catch (err) {
      console.error('Vision describe error:', err);
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 2. POST /api/vision/ask — Context-aware follow-up Q&A on captured scene
  app.post('/api/vision/ask', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Live scene Q&A is not configured because GEMINI_API_KEY is missing. Try Demo Mode for sample Q&A.',
        code: 'AI_NOT_CONFIGURED',
      });
      return;
    }

    const question = typeof req.body?.question === 'string' ? req.body.question.trim().slice(0, 500) : '';
    if (!question) {
      res.status(400).json({ error: 'Please ask a question about the scene.' });
      return;
    }

    const parsed = parseImagePayload(req.body?.imageBase64, req.body?.mimeType);
    if ('error' in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }

    const language = typeof req.body?.language === 'string' ? req.body.language.slice(0, 40) : 'English';
    const rawHistory = Array.isArray(req.body?.history) ? req.body.history.slice(-6) : [];
    const historyTranscript = rawHistory
      .filter((m: unknown): m is { role: string; text: string } => {
        return (
          typeof m === 'object' &&
          m !== null &&
          'role' in m &&
          'text' in m &&
          typeof (m as { text: unknown }).text === 'string'
        );
      })
      .map((m: { role: string; text: string }) => {
        const speaker = m.role === 'user' ? 'User' : 'DRISHTI AI';
        return `${speaker}: ${m.text.slice(0, 300)}`;
      })
      .join('\n');

    try {
      const promptParts = [
        historyTranscript ? `Recent conversation about this scene:\n${historyTranscript}\n` : '',
        `User question: ${question}`,
        `Respond in natural spoken ${language} in 1 to 3 short, direct sentences using spatial directions (left, right, straight ahead, near, behind). If you cannot see the requested item clearly, say so honestly.`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: [
          {
            type: 'image',
            mime_type: parsed.mimeType,
            data: parsed.data,
          },
          {
            type: 'text',
            text: promptParts,
          },
        ],
        system_instruction:
          'You are DRISHTI AI answering spoken follow-up questions about a camera photo for a blind or visually impaired person. Be concise, accurate, spatially clear, and never invent unseen objects.',
        store: false,
      });

      const answer = interaction.output_text?.trim();
      if (!answer) {
        res.status(502).json({ error: 'No answer was returned. Please rephrase your question.' });
        return;
      }

      res.json({
        answer,
        source: 'live-ai',
        timestamp: Date.now(),
      });
    } catch (err) {
      console.error('Vision ask error:', err);
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 3. POST /api/ocr/extract — Document text extraction & spoken summary
  app.post('/api/ocr/extract', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Live document reading is not configured because GEMINI_API_KEY is missing. Try Demo Mode to inspect the sample document.',
        code: 'AI_NOT_CONFIGURED',
      });
      return;
    }

    const parsed = parseImagePayload(req.body?.imageBase64, req.body?.mimeType);
    if ('error' in parsed) {
      res.status(400).json({ error: parsed.error });
      return;
    }

    const targetLanguage =
      typeof req.body?.targetLanguage === 'string' && req.body.targetLanguage.trim()
        ? req.body.targetLanguage.trim().slice(0, 40)
        : 'English';

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: [
          {
            type: 'image',
            mime_type: parsed.mimeType,
            data: parsed.data,
          },
          {
            type: 'text',
            text: `Transcribe all legible printed or handwritten text from this image accurately, preserving line breaks. Detect the original language. Then provide a natural spoken summary/reading in ${targetLanguage}. If no readable text is present, state clearly that no text was detected.`,
          },
        ],
        system_instruction:
          'You are an accurate OCR document reader for blind and visually impaired users. Transcribe exact visible text without inventing missing words or dosages. For medicine labels, dates, or prices, double-check every digit carefully.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              extractedText: {
                type: 'string',
                description: 'Exact transcribed text from the document.',
              },
              spokenSummary: {
                type: 'string',
                description: `Smooth, natural text-to-speech reading or translation in ${targetLanguage}.`,
              },
              detectedLanguage: {
                type: 'string',
                description: 'Language detected in the document.',
              },
            },
            required: ['extractedText', 'spokenSummary', 'detectedLanguage'],
          },
        },
      });

      const data = parseJsonSafe(interaction.output_text, {
        extractedText: interaction.output_text?.trim() || '',
        spokenSummary: interaction.output_text?.trim() || 'No readable text was detected in this image.',
        detectedLanguage: 'Unknown',
      });

      res.json({
        extractedText: String(data.extractedText || ''),
        spokenSummary: String(data.spokenSummary || data.extractedText || ''),
        detectedLanguage: String(data.detectedLanguage || 'Detected automatically'),
        targetLanguage,
        source: 'live-ai',
        timestamp: Date.now(),
      });
    } catch (err) {
      console.error('OCR extract error:', err);
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 4. POST /api/assistant/chat — Natural voice command routing & spoken replies
  app.post('/api/assistant/chat', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Live voice AI is not configured because GEMINI_API_KEY is missing. Built-in navigation commands still work.',
        code: 'AI_NOT_CONFIGURED',
      });
      return;
    }

    const command = typeof req.body?.command === 'string' ? req.body.command.trim().slice(0, 400) : '';
    if (!command) {
      res.status(400).json({ error: 'Please speak or type a command.' });
      return;
    }

    const currentScreen = typeof req.body?.currentScreen === 'string' ? req.body.currentScreen.slice(0, 30) : 'dashboard';
    const screenContext = typeof req.body?.screenContext === 'string' ? req.body.screenContext.slice(0, 600) : '';
    const language = typeof req.body?.language === 'string' ? req.body.language.slice(0, 40) : 'English';

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Current screen: ${currentScreen}\n${screenContext ? `Screen summary: ${screenContext}\n` : ''}User command: "${command}"\nRespond in ${language}. Choose the best supported in-app action.`,
        system_instruction:
          'You are the global voice-guided navigation assistant for DRISHTI AI, a web-based accessibility app for blind and visually impaired users. Supported screens: landing, setup, dashboard, vision (AI Vision camera), read (Read Anything OCR), ask (Ask My Surroundings Q&A), navigation (Smart Navigation map), assistant (Voice Phone Assistant), indoor (Indoor Navigation), companion (Personal AI Companion), conversation (Conversation Assistant), translator (Live Language Translator), transport (Public Transport Assistant), appliance (Appliance Assistant), find-object (Find My Object), clothing (Colour & Clothing Assistant), product (Product Identifier), currency (Currency Recognition), medicine (Medicine Reader). Supported intents: navigate_screen, describe_surroundings, describe_screen (when user asks what is on my screen / explain options on this page / what can I do here), go_back (previous screen), repeat_explanation, start_route (extracting destinationQuery), start_demo (run guided competition demo walkthrough), open_history (saved scans and documents), emergency_contact (call/view trusted emergency contact), share_location (share GPS coordinates with trusted contact), repeat_last, stop_speaking, toggle_contrast, toggle_touch_explain (enable/disable automatic touch-to-explain announcements), toggle_explore_touch (enable/disable double-tap mode), set_text_size (normal|large|xlarge), toggle_demo, read_time, open_settings, or general_reply. IMPORTANT: Never claim you can control external Android apps or read other apps notifications from the web browser.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              intent: {
                type: 'string',
                enum: [
                  'navigate_screen',
                  'describe_surroundings',
                  'describe_screen',
                  'go_back',
                  'repeat_explanation',
                  'start_route',
                  'start_demo',
                  'open_history',
                  'emergency_contact',
                  'share_location',
                  'repeat_last',
                  'stop_speaking',
                  'toggle_contrast',
                  'toggle_touch_explain',
                  'toggle_explore_touch',
                  'set_text_size',
                  'toggle_demo',
                  'read_time',
                  'open_settings',
                  'general_reply',
                ],
              },
              targetScreen: {
                type: 'string',
                enum: [
                  'landing',
                  'setup',
                  'dashboard',
                  'vision',
                  'read',
                  'ask',
                  'navigation',
                  'assistant',
                  'indoor',
                  'companion',
                  'conversation',
                  'translator',
                  'transport',
                  'appliance',
                  'find-object',
                  'clothing',
                  'product',
                  'currency',
                  'medicine',
                ],
              },
              destinationQuery: { type: 'string' },
              textSize: { type: 'string', enum: ['normal', 'large', 'xlarge'] },
              enabled: { type: 'boolean' },
              spokenResponse: {
                type: 'string',
                description: 'Brief, calm, natural spoken confirmation or answer (1-2 sentences).',
              },
            },
            required: ['intent', 'spokenResponse'],
          },
        },
      });

      const data = parseJsonSafe(interaction.output_text, {
        intent: 'general_reply',
        spokenResponse: interaction.output_text?.trim() || 'Sorry, I did not catch that command.',
      }) as {
        intent?: string;
        targetScreen?: string;
        destinationQuery?: string;
        textSize?: string;
        enabled?: boolean;
        spokenResponse?: string;
      };

      res.json({
        intent: data.intent || 'general_reply',
        targetScreen: data.targetScreen,
        destinationQuery: data.destinationQuery,
        textSize: data.textSize,
        enabled: typeof data.enabled === 'boolean' ? data.enabled : undefined,
        spokenResponse: data.spokenResponse || 'Done.',
        source: 'live-ai',
      });
    } catch (err) {
      console.error('Assistant chat error:', err);
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 4b. POST /api/tts/speak — Natural human-like AI voice synthesis (WAV, 24kHz mono 16-bit)
  app.post('/api/tts/speak', async (req, res) => {
    const audioAi = getAudioGeminiClient();
    if (!audioAi) {
      res.status(503).json({
        error: 'Natural AI voice is unavailable because the AI service is not configured.',
        code: 'TTS_NOT_CONFIGURED',
      });
      return;
    }

    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!rawText) {
      res.status(400).json({ error: 'Text is required for speech synthesis.' });
      return;
    }
    const text = rawText.slice(0, MAX_TTS_TEXT_LENGTH);

    const rawVoice = typeof req.body?.voice === 'string' ? req.body.voice.trim() : 'Kore';
    const voice = ALLOWED_TTS_VOICES.has(rawVoice) ? rawVoice : 'Kore';

    const rawLang = typeof req.body?.language === 'string' ? req.body.language.trim() : 'en-US';
    const language = /^[a-z]{2}(-[A-Z]{2})?$/.test(rawLang) ? rawLang : 'en-US';

    const style =
      typeof req.body?.style === 'string' && req.body.style.trim()
        ? req.body.style.trim().slice(0, 120)
        : 'Calm, warm, clear accessibility guide speaking at a steady pace';

    const cacheKey = `${voice}:${language}:${text}`;
    const cached = ttsAudioCache.get(cacheKey);
    if (cached) {
      res.json({ ...cached, cached: true });
      return;
    }

    const now = Date.now();
    if (now < ttsCooldownUntil) {
      const retryAfterSeconds = Math.max(1, Math.ceil((ttsCooldownUntil - now) / 1000));
      res.json({
        fallback: 'browser',
        code: 'TTS_RATE_LIMITED',
        retryAfterSeconds,
        message: 'Natural AI voice daily limit reached. Using your browser voice instead.',
      });
      return;
    }

    try {
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text,
            annotations: [{ type: 'speech_metadata', style }],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [{ language, voice }],
        },
        store: false,
      });

      const audioBase64 = interaction.output_audio?.data;
      if (!audioBase64 || typeof audioBase64 !== 'string') {
        res.json({
          fallback: 'browser',
          code: 'TTS_EMPTY_AUDIO',
          message: 'No AI audio returned. Using your browser voice instead.',
        });
        return;
      }

      const payload = {
        audioBase64,
        mimeType: interaction.output_audio?.mime_type || 'audio/wav',
        voice,
      };
      if (ttsAudioCache.size >= MAX_TTS_CACHE_ITEMS) {
        const oldestKey = ttsAudioCache.keys().next().value;
        if (oldestKey) ttsAudioCache.delete(oldestKey);
      }
      ttsAudioCache.set(cacheKey, payload);

      res.json(payload);
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      const lower = raw.toLowerCase();
      if (
        lower.includes('429') ||
        lower.includes('rate limit') ||
        lower.includes('too_many_requests') ||
        lower.includes('resource_exhausted') ||
        lower.includes('quota')
      ) {
        const retryAfterSeconds = parseRetryAfterSeconds(raw);
        ttsCooldownUntil = Date.now() + retryAfterSeconds * 1000;
        console.warn(
          `[TTS] Gemini TTS quota reached; switching to browser fallback for ${Math.round(
            retryAfterSeconds / 60
          )} min.`
        );
        res.json({
          fallback: 'browser',
          code: 'TTS_RATE_LIMITED',
          retryAfterSeconds,
          message: 'Natural AI voice daily limit reached. Using your browser voice instead.',
        });
        return;
      }

      console.warn('[TTS] Synthesis failed; falling back to browser voice:', raw.slice(0, 180));
      res.json({
        fallback: 'browser',
        code: 'TTS_UNAVAILABLE',
        message: 'Natural AI voice is temporarily unavailable. Using your browser voice instead.',
      });
    }
  });

  // 4c. POST /api/tools/analyze-image — Specialized image analyzers (transport, appliance, find-object, clothing, product, currency, medicine, indoor)
  const TOOL_PROMPTS: Record<string, { system: string; task: (q: string, lang: string) => string }> = {
    indoor: {
      system:
        'You are an indoor landmark reader for blind and visually impaired people. Identify visible room signs, lift/elevator buttons, reception desks, restroom icons, exits, and floor numbers. Speak calmly using directional cues.',
      task: (q, lang) =>
        `Identify indoor landmarks, room numbers, signs, doors, lifts, reception desks, or restrooms visible in this image. ${q ? `User goal: ${q}.` : ''} Respond in clear spoken ${lang}. State plainly if lighting or framing makes signs hard to read.`,
    },
    transport: {
      system:
        'You are a public transport signage assistant for blind and visually impaired users. Carefully read bus numbers, route codes, destination boards, platform numbers, and departure times. Never guess blurred digits; report uncertainty clearly.',
      task: (q, lang) =>
        `Read any visible bus numbers, destination boards, platform signs, route maps, or transport notices in this image. ${q ? `Focus on: ${q}.` : ''} Summarize clearly in spoken ${lang}. Include uncertaintyNote if text is distant, angled, or partially cut off.`,
    },
    appliance: {
      system:
        'You are a household appliance interface assistant for blind and visually impaired people. Identify the appliance type, explain visible buttons, dials, displays, icons, and warning labels from left to right and top to bottom.',
      task: (q, lang) =>
        `Identify this household appliance and explain its visible buttons, dials, screen text, settings, and warning labels spatially in spoken ${lang}. ${q ? `User question: ${q}.` : ''}`,
    },
    'find-object': {
      system:
        'You are a visual object finder for blind and visually impaired people. Carefully scan the photo for the requested item. Describe its position relative to the camera (left, center, right, near, far, on top of, next to) OR clearly state found: false if not visible.',
      task: (q, lang) =>
        `Look carefully for this item: "${q || 'keys'}". In spoken ${lang}, state clearly whether it is visible in the photo. If visible, describe exact relative position and nearby reference objects. If not visible, suggest where to point the camera next and set confidence to "low".`,
    },
    clothing: {
      system:
        'You are a colour and clothing assistant for blind and visually impaired users. Accurately name clothing items, colours (plain everyday colour names), patterns (striped, checked, solid, floral), and practical matching suggestions. If two images are provided, compare how well the outfits coordinate.',
      task: (q, lang) =>
        `Describe the clothing colour(s), pattern(s), and item type(s) clearly in spoken ${lang}. Provide helpful outfit matching advice. ${q ? `User note: ${q}.` : ''}`,
    },
    product: {
      system:
        'You are a retail product scanner for blind and visually impaired shoppers. Read product brand/name, net weight/size, clearly visible ingredients, allergens, expiry/best-before dates, and any visible barcode numbers. Never fabricate unreadable text.',
      task: (q, lang) =>
        `Identify the product in this image. Transcribe visible brand name, ingredients, allergens, expiry/best-before date, and barcode digits if legible. ${q ? `Barcode detected by device: ${q}.` : ''} Respond in clear spoken ${lang}.`,
    },
    currency: {
      system:
        'You are an Indian currency note identifier for blind and visually impaired users. Carefully inspect colour, size cues, numerals, Mahatma Gandhi motif, and reserve bank markings. Support multiple notes when clearly visible. ALWAYS communicate uncertainty clearly if lighting, folding, or angle could cause misreading, and remind the user to verify high-value cash with a trusted person or bank.',
      task: (_q, lang) =>
        `Identify any visible Indian Rupee (INR) banknote denominations in this image (e.g., ₹10, ₹20, ₹50, ₹100, ₹200, ₹500). If multiple notes are visible, count them and list each clearly plus the visible total. Be honest about confidence and note any fold, glare, or partial view in uncertaintyNote. Respond in clear spoken ${lang}.`,
    },
    medicine: {
      system:
        'You are a medicine label reader for blind and visually impaired people. Read ONLY clearly visible medicine names, strengths, dosage instructions printed on the label, warnings, and expiry/manufacturing dates. CRITICAL: Never recommend medication, never suggest changing dosages, and always warn the user to verify medical details with the original packaging, pharmacist, or doctor.',
      task: (_q, lang) =>
        `Read the visible medicine name, printed dosage instructions, warnings, and expiry date from this packaging in spoken ${lang}. Do NOT invent unreadable digits or give medical advice. Include a clear verification reminder in warnings.`,
    },
  };

  app.post('/api/tools/analyze-image', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Live AI analysis is currently unavailable. Try Demo Mode to preview sample results.',
        code: 'AI_NOT_CONFIGURED',
      });
      return;
    }

    const mode = typeof req.body?.mode === 'string' ? req.body.mode.trim() : '';
    const promptConfig = TOOL_PROMPTS[mode];
    if (!promptConfig) {
      res.status(400).json({ error: 'Unsupported tool analysis mode.' });
      return;
    }

    const parsedPrimary = parseImagePayload(req.body?.imageBase64, req.body?.mimeType);
    if ('error' in parsedPrimary) {
      res.status(400).json({ error: parsedPrimary.error });
      return;
    }

    const inputParts: Array<
      { type: 'image'; mime_type: string; data: string } | { type: 'text'; text: string }
    > = [{ type: 'image', mime_type: parsedPrimary.mimeType, data: parsedPrimary.data }];

    if (typeof req.body?.secondImageBase64 === 'string' && req.body.secondImageBase64.trim()) {
      const parsedSecond = parseImagePayload(
        req.body.secondImageBase64,
        req.body?.secondMimeType || 'image/jpeg'
      );
      if (!('error' in parsedSecond)) {
        inputParts.push({
          type: 'image',
          mime_type: parsedSecond.mimeType,
          data: parsedSecond.data,
        });
      }
    }

    const query = typeof req.body?.query === 'string' ? req.body.query.trim().slice(0, 260) : '';
    const language =
      typeof req.body?.language === 'string' && req.body.language.trim()
        ? req.body.language.trim().slice(0, 40)
        : 'English';

    inputParts.push({ type: 'text', text: promptConfig.task(query, language) });

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: inputParts,
        system_instruction: promptConfig.system,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              headline: { type: 'string', description: 'Short 3-8 word title of what was found.' },
              spokenSummary: {
                type: 'string',
                description: 'Clear 2-4 sentence spoken answer ready for text-to-speech.',
              },
              details: {
                type: 'array',
                items: { type: 'string' },
                description: 'Up to 8 concise structured details (buttons, dates, denominations, colours, etc.).',
              },
              confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
              found: { type: 'boolean', description: 'Whether the requested target/item was clearly found.' },
              uncertaintyNote: {
                type: 'string',
                description: 'Plain note if lighting, angle, blur, or missing info reduces certainty. Empty string if clear.',
              },
              warnings: {
                type: 'array',
                items: { type: 'string' },
                description: 'Safety, allergy, or verification warnings if applicable.',
              },
            },
            required: ['headline', 'spokenSummary', 'details', 'confidence', 'warnings'],
          },
        },
      });

      const data = parseJsonSafe(interaction.output_text, {
        headline: 'Analysis Complete',
        spokenSummary: interaction.output_text?.trim() || 'Could not interpret the image clearly.',
        details: [] as string[],
        confidence: 'low' as 'high' | 'medium' | 'low',
        found: false,
        uncertaintyNote: 'Please retake the photo in bright, steady light.',
        warnings: [] as string[],
      });

      res.json({
        headline: String(data.headline || 'Analysis Result'),
        spokenSummary: String(data.spokenSummary || ''),
        details: Array.isArray(data.details) ? data.details.slice(0, 10).map(String) : [],
        confidence:
          data.confidence === 'high' || data.confidence === 'medium' ? data.confidence : 'low',
        found: typeof data.found === 'boolean' ? data.found : true,
        uncertaintyNote: String(data.uncertaintyNote || ''),
        warnings: Array.isArray(data.warnings) ? data.warnings.slice(0, 6).map(String) : [],
        source: 'live-ai',
        timestamp: Date.now(),
      });
    } catch (err) {
      console.error(`Tool analyze error (${mode}):`, err);
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 4d. POST /api/tools/translate — Live text/speech translation across Telugu, Hindi, English, etc.
  app.post('/api/tools/translate', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Live translation is currently unavailable.',
        code: 'AI_NOT_CONFIGURED',
      });
      return;
    }

    const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 1000) : '';
    if (!text) {
      res.status(400).json({ error: 'Please enter or speak text to translate.' });
      return;
    }
    const targetLanguage =
      typeof req.body?.targetLanguage === 'string' && req.body.targetLanguage.trim()
        ? req.body.targetLanguage.trim().slice(0, 40)
        : 'Telugu';
    const sourceLanguage =
      typeof req.body?.sourceLanguage === 'string' && req.body.sourceLanguage.trim()
        ? req.body.sourceLanguage.trim().slice(0, 40)
        : 'Auto-detect';

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Source language hint: ${sourceLanguage}\nTarget language: ${targetLanguage}\nTranslate this naturally for spoken conversation:\n"${text}"`,
        system_instruction:
          'You are a natural real-time translator for blind and visually impaired users. Provide accurate, everyday spoken translations (especially Telugu, Hindi, English, Tamil, and other requested languages) plus a simple Latin pronunciation guide when translating into non-Latin scripts.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              translatedText: { type: 'string' },
              detectedLanguage: { type: 'string' },
              pronunciationHint: { type: 'string' },
            },
            required: ['translatedText', 'detectedLanguage'],
          },
        },
      });

      const data = parseJsonSafe(interaction.output_text, {
        translatedText: interaction.output_text?.trim() || '',
        detectedLanguage: sourceLanguage,
        pronunciationHint: '',
      });

      res.json({
        translatedText: String(data.translatedText || ''),
        detectedLanguage: String(data.detectedLanguage || sourceLanguage),
        targetLanguage,
        pronunciationHint: String(data.pronunciationHint || ''),
        source: 'live-ai',
      });
    } catch (err) {
      console.error('Translation error:', err);
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 4e. POST /api/tools/conversation — Consented conversation summary & suggested replies
  app.post('/api/tools/conversation', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Live conversation assistance is currently unavailable.',
        code: 'AI_NOT_CONFIGURED',
      });
      return;
    }

    const transcript =
      typeof req.body?.transcript === 'string' ? req.body.transcript.trim().slice(0, 2500) : '';
    if (!transcript) {
      res.status(400).json({ error: 'Please capture or enter conversation text first.' });
      return;
    }
    const language =
      typeof req.body?.language === 'string' && req.body.language.trim()
        ? req.body.language.trim().slice(0, 40)
        : 'English';

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Summarize this consented conversation briefly in ${language} and propose 3 natural, polite reply options the user can speak:\n\n${transcript}`,
        system_instruction:
          'You are a helpful conversation assistant for blind and visually impaired people. Summarize clearly in 1-2 sentences and provide 3 concise, practical spoken replies.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: { type: 'string' },
              suggestedReplies: {
                type: 'array',
                items: { type: 'string' },
              },
            },
            required: ['summary', 'suggestedReplies'],
          },
        },
      });

      const data = parseJsonSafe(interaction.output_text, {
        summary: interaction.output_text?.trim() || 'Summary ready.',
        suggestedReplies: [] as string[],
      });

      res.json({
        summary: String(data.summary || ''),
        suggestedReplies: Array.isArray(data.suggestedReplies)
          ? data.suggestedReplies.slice(0, 4).map(String)
          : [],
        source: 'live-ai',
      });
    } catch (err) {
      console.error('Conversation assistant error:', err);
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 5. POST /api/navigation/route — Google Maps Routes API proxy (when server key is configured)
  app.post('/api/navigation/route', async (req, res) => {
    const origin = req.body?.origin;
    const destination = req.body?.destination;
    const travelMode = mapServerTravelMode(req.body?.travelMode);

    if (!origin || !destination) {
      res.status(400).json({ error: 'Both origin and destination are required.' });
      return;
    }

    const serverKey = process.env.GOOGLE_MAPS_API_KEY?.trim();
    if (!serverKey) {
      // Browser SDK Route.computeRoutes() handles referrer-restricted VITE_GOOGLE_MAPS_API_KEY cleanly.
      res.json({
        useClientSdk: true,
        message: 'Routing uses the interactive Google Maps JavaScript Routes library.',
      });
      return;
    }

    const toWaypoint = (val: unknown) => {
      if (
        typeof val === 'object' &&
        val !== null &&
        'lat' in val &&
        'lng' in val &&
        typeof (val as { lat: unknown }).lat === 'number' &&
        typeof (val as { lng: unknown }).lng === 'number'
      ) {
        return {
          location: {
            latLng: {
              latitude: (val as { lat: number }).lat,
              longitude: (val as { lng: number }).lng,
            },
          },
        };
      }
      if (typeof val === 'string' && val.trim()) {
        return { address: val.trim().slice(0, 200) };
      }
      return null;
    };

    const originWp = toWaypoint(origin);
    const destWp = toWaypoint(destination);
    if (!originWp || !destWp) {
      res.status(400).json({ error: 'Invalid origin or destination format.' });
      return;
    }

    try {
      const apiRes = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': serverKey,
          'X-Goog-FieldMask':
            'routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline,routes.legs.steps.navigationInstruction,routes.legs.steps.distanceMeters,routes.legs.steps.staticDuration',
        },
        body: JSON.stringify({
          origin: originWp,
          destination: destWp,
          travelMode,
          computeAlternativeRoutes: false,
        }),
      });

      const payload = (await apiRes.json()) as {
        error?: { status?: string; message?: string };
        routes?: Array<{
          distanceMeters?: number;
          duration?: string;
          legs?: Array<{
            steps?: Array<{
              distanceMeters?: number;
              staticDuration?: string;
              navigationInstruction?: { instructions?: string; maneuver?: string };
            }>;
          }>;
        }>;
      };

      if (!apiRes.ok) {
        res.status(apiRes.status).json({
          error: payload.error?.message || 'Unable to compute route from Routes API.',
          status: payload.error?.status || apiRes.status,
          useClientSdk: apiRes.status === 403,
        });
        return;
      }

      const route = payload.routes?.[0];
      if (!route) {
        res.status(404).json({ error: 'No route was found for that destination.' });
        return;
      }

      const steps =
        route.legs?.flatMap((leg) =>
          (leg.steps ?? []).map((step) => ({
            instruction: step.navigationInstruction?.instructions || 'Continue ahead',
            maneuver: step.navigationInstruction?.maneuver || 'STRAIGHT',
            distanceMeters: step.distanceMeters ?? 0,
            durationSeconds: parseInt(String(step.staticDuration || '0').replace('s', ''), 10) || 0,
          }))
        ) ?? [];

      res.json({
        useClientSdk: false,
        distanceMeters: route.distanceMeters ?? 0,
        durationSeconds: parseInt(String(route.duration || '0').replace('s', ''), 10) || 0,
        steps,
      });
    } catch (err) {
      console.error('Routes proxy error:', err);
      res.status(502).json({
        error: 'Unable to reach routing service right now.',
        useClientSdk: true,
      });
    }
  });

  // Return 404 JSON for unknown API routes
  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  // Mount Vite in dev, or serve static build in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const srcAssetsPath = path.resolve(__dirname, 'dist/src/assets');
    if (fs.existsSync(srcAssetsPath)) {
      app.use('/src/assets', express.static(srcAssetsPath));
    }
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DRISHTI AI server running on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
