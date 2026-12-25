import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  History,
  Loader2,
  Mic,
  MicOff,
  ScanBarcode,
  Sparkles,
  Upload,
  Volume2,
} from 'lucide-react';
import { AppHeader } from '../AppHeader';
import { useAccessibility } from '../../context/AccessibilityContext';
import type { ToolAnalysisMode } from '../../types/drishti';
import {
  captureVideoFrame,
  compressImageFile,
  dataUrlToRawBase64,
} from '../../utils/image';
import {
  createSpeechRecognition,
  isSpeechRecognitionSupported,
  langLabelToBcp47,
  type SpeechRecognitionLike,
} from '../../utils/speech';
import { createSmallThumbnail } from '../../utils/storage';

export interface ToolAnalysisResult {
  headline: string;
  spokenSummary: string;
  details: string[];
  confidence: 'high' | 'medium' | 'low';
  found?: boolean;
  uncertaintyNote?: string;
  warnings: string[];
  source: 'live-ai' | 'demo';
  timestamp: number;
}

interface CameraToolBaseProps {
  mode: ToolAnalysisMode;
  title: string;
  subtitle: string;
  actionLabel: string;
  safetyBanner?: string;
  queryLabel?: string;
  queryPlaceholder?: string;
  defaultQuery?: string;
  quickQueries?: string[];
  allowSecondImage?: boolean;
  secondImageLabel?: string;
  enableBarcodeScan?: boolean;
  saveToHistoryType?: 'vision' | 'ocr';
  demoSample: {
    label: string;
    result: Omit<ToolAnalysisResult, 'source' | 'timestamp'>;
  };
}

export function CameraToolBase({
  mode,
  title,
  subtitle,
  actionLabel,
  safetyBanner,
  queryLabel,
  queryPlaceholder,
  defaultQuery = '',
  quickQueries = [],
  allowSecondImage = false,
  secondImageLabel = 'Add Second Outfit Photo to Compare',
  enableBarcodeScan = false,
  saveToHistoryType = 'vision',
  demoSample,
}: CameraToolBaseProps) {
  const {
    prefs,
    speak,
    confirmActionSpoken,
    cue,
    addSavedHistoryItem,
    setHistoryOpen,
    savedHistory,
  } = useAccessibility();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const secondFileRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [previewMime, setPreviewMime] = useState('image/jpeg');
  const [secondUrl, setSecondUrl] = useState('');
  const [secondMime, setSecondMime] = useState('image/jpeg');
  const [query, setQuery] = useState(defaultQuery);
  const [barcodeValue, setBarcodeValue] = useState('');
  const [listening, setListening] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<ToolAnalysisResult | null>(null);
  const [error, setError] = useState('');

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const startCamera = async () => {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera is not supported in this browser. Upload an image instead.');
      return;
    }
    stopCamera();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
      cue('start');
      confirmActionSpoken(`Camera started for ${title}. Point forward and tap Capture.`);
    } catch {
      setError('Camera permission was denied or unavailable. Upload an image or try the labelled Demo Preview.');
      cue('error');
    }
  };

  const tryDetectBarcode = async (dataUrl: string) => {
    if (!enableBarcodeScan) return '';
    const win = window as unknown as {
      BarcodeDetector?: new (opts?: { formats: string[] }) => {
        detect: (img: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>;
      };
    };
    if (!win.BarcodeDetector) return '';
    try {
      const img = new Image();
      img.src = dataUrl;
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });
      const detector = new win.BarcodeDetector({
        formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'qr_code'],
      });
      const codes = await detector.detect(img);
      const found = codes.find((c) => c.rawValue)?.rawValue || '';
      if (found) {
        setBarcodeValue(found);
      }
      return found;
    } catch {
      return '';
    }
  };

  const handleCapture = async () => {
    if (!videoRef.current || !cameraActive) return;
    try {
      const frame = captureVideoFrame(videoRef.current);
      setPreviewUrl(frame.dataUrl);
      setPreviewMime(frame.mimeType);
      setResult(null);
      setError('');
      stopCamera();
      cue('success');
      const code = await tryDetectBarcode(frame.dataUrl);
      speak(
        code
          ? `Image captured. Barcode ${code} detected. Tap ${actionLabel} to read details.`
          : `Image captured. Tap ${actionLabel} to analyze.`,
        { force: true }
      );
    } catch {
      setError('Could not capture frame from camera. Please try again.');
    }
  };

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    isSecond = false
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const compressed = await compressImageFile(file);
      if (isSecond) {
        setSecondUrl(compressed.dataUrl);
        setSecondMime(compressed.mimeType);
        cue('success');
        speak('Second outfit image added for comparison.', { force: true });
      } else {
        stopCamera();
        setPreviewUrl(compressed.dataUrl);
        setPreviewMime(compressed.mimeType);
        setResult(null);
        const code = await tryDetectBarcode(compressed.dataUrl);
        cue('success');
        speak(
          code
            ? `Image uploaded. Barcode ${code} detected.`
            : `Image loaded. Tap ${actionLabel} to analyze.`,
          { force: true }
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read image file.');
    } finally {
      e.target.value = '';
    }
  };

  const startVoiceQuery = () => {
    if (!isSpeechRecognitionSupported()) {
      setError('Voice input is not supported in this browser. Type your request below.');
      return;
    }
    try {
      const rec = createSpeechRecognition(langLabelToBcp47(prefs.preferredLang));
      if (!rec) return;
      recognitionRef.current = rec;
      let captured = '';
      rec.onstart = () => {
        setListening(true);
        cue('start');
      };
      rec.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const piece = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) captured += piece;
          else interim += piece;
        }
        setQuery((captured || interim).trim());
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => {
        setListening(false);
        recognitionRef.current = null;
      };
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const runDemoPreview = () => {
    setError('');
    const demoRes: ToolAnalysisResult = {
      ...demoSample.result,
      source: 'demo',
      timestamp: Date.now(),
    };
    setResult(demoRes);
    addSavedHistoryItem({
      type: saveToHistoryType,
      title: `${title} (Sample Demo)`,
      summary: demoRes.spokenSummary,
      extractedText: demoRes.details.join('\n'),
      source: 'demo',
      language: prefs.preferredLang,
    });
    cue('success');
    speak(`Sample demo output for ${title}: ${demoRes.spokenSummary}`, { force: true });
  };

  const runAnalysis = async () => {
    setError('');
    if (!previewUrl) {
      if (prefs.demoMode) {
        runDemoPreview();
        return;
      }
      setError('Please capture a photo or upload an image first—or open the labelled Demo Preview.');
      speak('Please capture or upload an image first.', { force: true });
      return;
    }

    setAnalyzing(true);
    try {
      const base64 = dataUrlToRawBase64(previewUrl);
      const effectiveQuery = enableBarcodeScan
        ? [barcodeValue, query].filter(Boolean).join(' · ')
        : query;

      const res = await fetch('/api/tools/analyze-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          imageBase64: base64,
          mimeType: previewMime,
          secondImageBase64: secondUrl ? dataUrlToRawBase64(secondUrl) : undefined,
          secondMimeType: secondUrl ? secondMime : undefined,
          query: effectiveQuery,
          language: prefs.preferredLang,
        }),
      });
      const data = (await res.json()) as ToolAnalysisResult & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Could not analyze this image.');
      }

      setResult(data);
      const thumb = await createSmallThumbnail(previewUrl);
      addSavedHistoryItem({
        type: saveToHistoryType,
        title: `${title}: ${data.headline}`,
        summary: data.spokenSummary,
        extractedText: data.details.join('\n'),
        source: 'live-ai',
        thumbnailUrl: thumb,
        language: prefs.preferredLang,
      });
      cue('success');
      const warnLead = data.warnings?.length ? ` Important: ${data.warnings[0]}` : '';
      speak(`${data.spokenSummary}${warnLead}`, { force: true });
    } catch (err) {
      cue('error');
      const msg = err instanceof Error ? err.message : 'Unable to analyze right now.';
      setError(msg);
      speak(msg, { force: true });
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--drishti-bg)] text-[var(--drishti-text)] pb-16">
      <AppHeader title={title} />

      <main id="main-content" tabIndex={-1} className="mx-auto max-w-6xl px-4 sm:px-6 py-8 outline-none space-y-6">
        <div>
          <p className="text-sm font-semibold text-[var(--drishti-cyan-text)]">{title}</p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[var(--drishti-text)]">
            {subtitle}
          </h1>
        </div>

        {safetyBanner && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-[var(--drishti-orange-border)] bg-[var(--drishti-orange-bg)] p-4 text-sm text-[var(--drishti-orange)]"
          >
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <p className="leading-relaxed font-medium">{safetyBanner}</p>
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left: Camera / Upload / Query */}
          <div className="lg:col-span-6 space-y-5">
            {queryLabel && (
              <div className="rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] p-4 space-y-3">
                <label htmlFor={`${mode}-query`} className="block text-sm font-bold text-[var(--drishti-text)]">
                  {queryLabel}
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={listening ? () => recognitionRef.current?.stop() : startVoiceQuery}
                    aria-label={listening ? 'Stop voice input' : 'Speak your request'}
                    className={`flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-xl border ${
                      listening
                        ? 'border-[#0b6e8a] bg-[#0b6e8a] text-white'
                        : 'border-[var(--drishti-border)] bg-[var(--drishti-surface-alt)] text-[var(--drishti-text)]'
                    }`}
                  >
                    {listening ? <MicOff className="h-5 w-5" aria-hidden="true" /> : <Mic className="h-5 w-5" aria-hidden="true" />}
                  </button>
                  <input
                    id={`${mode}-query`}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={queryPlaceholder}
                    className="min-h-[48px] flex-1 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] px-4 text-sm text-[var(--drishti-text)]"
                  />
                </div>
                {quickQueries.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {quickQueries.map((qq) => (
                      <button
                        key={qq}
                        type="button"
                        onClick={() => setQuery(qq)}
                        className="min-h-[36px] rounded-lg border border-[var(--drishti-border)] bg-[var(--drishti-bg)] px-3 text-xs font-semibold text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)]"
                      >
                        {qq}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="overflow-hidden rounded-2xl border border-[var(--drishti-border)] bg-[#101B35]">
              <div className="relative aspect-[4/3] w-full flex items-center justify-center">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  aria-label={`${title} camera preview`}
                  className={`h-full w-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
                />
                {!cameraActive && previewUrl && (
                  <img
                    src={previewUrl}
                    alt={`Captured image for ${title}`}
                    className="h-full w-full object-contain bg-[#101B35]"
                  />
                )}
                {!cameraActive && !previewUrl && (
                  <div className="px-6 text-center text-white">
                    <Camera className="mx-auto h-11 w-11 text-[#38D9F5]" aria-hidden="true" />
                    <p className="mt-3 text-base font-semibold">Camera ready</p>
                    <p className="mt-1 text-xs text-slate-300">
                      Start your camera, upload a photo, or try the labelled demo preview below.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {barcodeValue && (
              <div className="flex items-center gap-2 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface-alt)] px-4 py-2.5 text-xs font-semibold text-[var(--drishti-cyan-text)]">
                <ScanBarcode className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Detected barcode: {barcodeValue}</span>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              {!cameraActive ? (
                <button
                  type="button"
                  data-explain-name="Start Camera"
                  data-explain={`Opens your camera to capture an image for ${title}.`}
                  onClick={() => void startCamera()}
                  className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[var(--drishti-navy)] px-4 text-sm font-semibold text-white hover:bg-[var(--drishti-navy-soft)]"
                >
                  <Camera className="h-5 w-5" aria-hidden="true" />
                  <span>Start Camera</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleCapture()}
                  className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#0b6e8a] px-4 text-sm font-semibold text-white"
                >
                  <Camera className="h-5 w-5" aria-hidden="true" />
                  <span>Capture Photo</span>
                </button>
              )}

              <button
                type="button"
                data-explain-name="Upload Image"
                data-explain={`Choose a photo from your device for ${title}.`}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-4 text-sm font-semibold text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)]"
              >
                <Upload className="h-5 w-5 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
                <span>Upload Image</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => void handleFileUpload(e, false)}
                className="sr-only"
                aria-label={`Upload photo for ${title}`}
              />
            </div>

            {allowSecondImage && (
              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] p-3.5">
                {secondUrl && (
                  <img
                    src={secondUrl}
                    alt="Second outfit for comparison"
                    className="h-14 w-14 rounded-lg object-cover border border-[var(--drishti-border)]"
                  />
                )}
                <button
                  type="button"
                  onClick={() => secondFileRef.current?.click()}
                  className="min-h-[42px] rounded-xl border border-[var(--drishti-border)] px-3.5 text-xs font-semibold text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)]"
                >
                  {secondUrl ? 'Change Comparison Photo' : secondImageLabel}
                </button>
                <input
                  ref={secondFileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => void handleFileUpload(e, true)}
                  className="sr-only"
                  aria-label="Upload second clothing photo for comparison"
                />
              </div>
            )}

            <button
              type="button"
              disabled={analyzing}
              data-explain-name={actionLabel}
              data-explain={`Analyzes your photo using AI and reads the result aloud.`}
              onClick={() => void runAnalysis()}
              className="inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl border-2 border-[var(--drishti-navy)] high-contrast:border-[#38D9F5] bg-[var(--drishti-surface)] px-5 text-base font-bold text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)] disabled:opacity-60"
            >
              {analyzing ? (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              ) : (
                <Volume2 className="h-5 w-5 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
              )}
              <span>{analyzing ? 'Analyzing…' : actionLabel}</span>
            </button>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={runDemoPreview}
                data-explain-name="Preview Sample Demo"
                data-explain={`Shows a clearly labelled example result for ${title} without needing a camera.`}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-4 text-xs font-semibold text-[var(--drishti-cyan-text)] hover:bg-[var(--drishti-surface-alt)]"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>{demoSample.label}</span>
              </button>
              <button
                type="button"
                onClick={() => setHistoryOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-4 text-xs font-semibold text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)]"
              >
                <History className="h-4 w-4 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
                <span>History ({savedHistory.length})</span>
              </button>
              {cameraActive && (
                <button
                  type="button"
                  onClick={() => {
                    confirmActionSpoken('Camera stopped.');
                    stopCamera();
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--drishti-border)] px-4 text-xs font-semibold text-[var(--drishti-text)]"
                >
                  <CameraOff className="h-4 w-4" aria-hidden="true" />
                  <span>Stop Camera</span>
                </button>
              )}
            </div>
          </div>

          {/* Right: Spoken Result Card */}
          <div className="lg:col-span-6">
            <section
              aria-live="polite"
              className="rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] p-6 space-y-5"
            >
              <div className="flex items-center justify-between gap-3 border-b border-[var(--drishti-border)] pb-4">
                <h2 className="text-xl font-bold text-[var(--drishti-text)]">Spoken Result</h2>
                {result && (
                  <span className="text-xs font-semibold text-[var(--drishti-cyan-text)]">
                    {result.source === 'demo' ? 'Sample Demo Output' : 'Live AI'} · Confidence:{' '}
                    {result.confidence}
                  </span>
                )}
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-[var(--drishti-orange-border)] bg-[var(--drishti-orange-bg)] p-4 text-sm text-[var(--drishti-orange)]"
                >
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              {!result && !analyzing && (
                <div className="py-12 text-center">
                  <p className="text-base font-medium text-[var(--drishti-text)]">No scan yet</p>
                  <p className="mt-2 text-sm text-[var(--drishti-text-muted)]">
                    Capture a photo, upload an image, or run the labelled demo preview on the left.
                  </p>
                </div>
              )}

              {analyzing && (
                <div className="flex flex-col items-center gap-3 py-12 text-center">
                  <Loader2 className="h-8 w-8 animate-spin text-[var(--drishti-cyan-text)]" aria-hidden="true" />
                  <p className="text-sm font-medium text-[var(--drishti-text)]">
                    Analyzing image carefully…
                  </p>
                </div>
              )}

              {result && !analyzing && (
                <div className="space-y-4">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
                    <div>
                      <h3 className="text-lg font-bold text-[var(--drishti-text)]">
                        {result.headline}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-[var(--drishti-text)]">
                        {result.spokenSummary}
                      </p>
                    </div>
                  </div>

                  {result.details.length > 0 && (
                    <ul className="space-y-2 rounded-xl bg-[var(--drishti-surface-alt)] p-4 text-sm text-[var(--drishti-text)] list-disc pl-8">
                      {result.details.map((d, i) => (
                        <li key={i}>{d}</li>
                      ))}
                    </ul>
                  )}

                  {result.uncertaintyNote && (
                    <div className="rounded-xl border border-[var(--drishti-orange-border)] bg-[var(--drishti-orange-bg)] p-3.5 text-xs font-medium text-[var(--drishti-orange)]">
                      <strong>Uncertainty Note:</strong> {result.uncertaintyNote}
                    </div>
                  )}

                  {result.warnings.length > 0 && (
                    <div className="rounded-xl border border-[var(--drishti-orange-border)] bg-[var(--drishti-orange-bg)] p-4 text-xs font-medium text-[var(--drishti-orange)] space-y-1">
                      <p className="font-bold">Important Safety Notice</p>
                      <ul className="list-disc pl-4 space-y-1">
                        {result.warnings.map((w, i) => (
                          <li key={i}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-3 border-t border-[var(--drishti-border)] pt-4">
                    <button
                      type="button"
                      onClick={() => speak(result.spokenSummary, { force: true })}
                      className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--drishti-navy)] px-4 text-sm font-semibold text-white hover:bg-[var(--drishti-navy-soft)]"
                    >
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                      <span>Repeat Aloud</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewUrl('');
                        setResult(null);
                        setBarcodeValue('');
                        void startCamera();
                      }}
                      className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-4 text-sm font-semibold text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)]"
                    >
                      <Camera className="h-4 w-4 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
                      <span>Capture Another</span>
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
