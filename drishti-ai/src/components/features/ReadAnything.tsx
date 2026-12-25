import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  Check,
  Copy,
  FileText,
  History,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Square,
  Upload,
  Volume2,
} from 'lucide-react';
import { AppHeader } from '../AppHeader';
import { useAccessibility } from '../../context/AccessibilityContext';
import { DEMO_SCENARIOS } from '../../data/demoData';
import type { OcrResult } from '../../types/drishti';
import {
  captureVideoFrame,
  compressImageFile,
  dataUrlToRawBase64,
  urlToBase64Image,
} from '../../utils/image';
import { createSmallThumbnail } from '../../utils/storage';

const LANGUAGES = [
  'English',
  'Spanish',
  'French',
  'German',
  'Hindi',
  'Tamil',
  'Arabic',
  'Japanese',
  'Portuguese',
];

const OCR_SAMPLE = DEMO_SCENARIOS.find((s) => s.id === 'demo-ocr')!;

export function ReadAnything() {
  const {
    prefs,
    updatePrefs,
    speak,
    stopSpeaking,
    pauseSpeaking,
    resumeSpeaking,
    isSpeaking,
    isPaused,
    cue,
    confirmActionSpoken,
    addSavedHistoryItem,
    setHistoryOpen,
    savedHistory,
  } = useAccessibility();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [imageUrl, setImageUrl] = useState<string>(prefs.demoMode ? OCR_SAMPLE.imageUrl : '');
  const [mimeType, setMimeType] = useState('image/jpeg');
  const [isSample, setIsSample] = useState(prefs.demoMode);
  const [targetLang, setTargetLang] = useState(prefs.preferredLang);
  const [ocrResult, setOcrResult] = useState<OcrResult | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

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
      setError('Camera is not supported in this browser. Upload an image or try the sample card.');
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
      speak('Camera ready. Center the printed text and press Capture Document.', { force: true });
    } catch {
      setError(
        'Camera permission was denied or unavailable. Upload a document image or use the sample pharmacy card.'
      );
      cue('error');
    }
  };

  const captureDocument = () => {
    if (!videoRef.current || !cameraActive) return;
    try {
      const frame = captureVideoFrame(videoRef.current);
      setImageUrl(frame.dataUrl);
      setMimeType(frame.mimeType);
      setIsSample(false);
      setOcrResult(null);
      setError('');
      stopCamera();
      cue('success');
      speak('Document captured. Press Extract and Read Aloud.', { force: true });
    } catch {
      setError('Could not capture document image. Please try again.');
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    stopCamera();
    setError('');
    try {
      const compressed = await compressImageFile(file, 1440, 0.88);
      setImageUrl(compressed.dataUrl);
      setMimeType(compressed.mimeType);
      setIsSample(false);
      setOcrResult(null);
      cue('success');
      speak('Document uploaded. Press Extract and Read Aloud.', { force: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read that image file.');
    } finally {
      e.target.value = '';
    }
  };

  const loadSampleCard = () => {
    stopCamera();
    setError('');
    setImageUrl(OCR_SAMPLE.imageUrl);
    setMimeType('image/jpeg');
    setIsSample(true);
    setOcrResult(null);
    cue('click');
    speak('Loaded sample pharmacy label card. Press Extract and Read Aloud.', { force: true });
  };

  const extractText = async (mode: 'auto' | 'demo' | 'live' = 'auto') => {
    setError('');
    if (!imageUrl) {
      setError('Please capture a document, upload an image, or load the sample card first.');
      speak('Please capture, upload, or select a document first.', { force: true });
      return;
    }

    const useDemo = mode === 'demo' || (mode === 'auto' && prefs.demoMode && isSample);
    setExtracting(true);

    if (useDemo && OCR_SAMPLE.ocrResult) {
      await new Promise((resolve) => window.setTimeout(resolve, 600));
      const resData: OcrResult = {
        ...OCR_SAMPLE.ocrResult,
        targetLanguage: targetLang,
        source: 'demo',
        timestamp: Date.now(),
      };
      setOcrResult(resData);
      addSavedHistoryItem({
        type: 'ocr',
        title: OCR_SAMPLE.title,
        summary: resData.spokenSummary,
        extractedText: resData.extractedText,
        language: 'English',
        source: 'demo',
        thumbnailUrl: OCR_SAMPLE.imageUrl,
      });
      setExtracting(false);
      cue('success');
      speak(`Sample demo document reading: ${resData.spokenSummary}`, {
        force: true,
        lang: 'English',
      });
      return;
    }

    try {
      let base64 = '';
      let activeMime = mimeType;
      if (imageUrl.startsWith('data:')) {
        base64 = dataUrlToRawBase64(imageUrl);
      } else {
        const encoded = await urlToBase64Image(imageUrl);
        base64 = encoded.base64;
        activeMime = encoded.mimeType;
      }

      const res = await fetch('/api/ocr/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType: activeMime,
          targetLanguage: targetLang,
        }),
      });
      const data = (await res.json()) as OcrResult & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Could not extract text from this image.');
      }
      setOcrResult(data);
      const thumb = await createSmallThumbnail(imageUrl);
      addSavedHistoryItem({
        type: 'ocr',
        title: isSample ? OCR_SAMPLE.title : 'Scanned Document',
        summary: data.spokenSummary || data.extractedText.slice(0, 140),
        extractedText: data.extractedText,
        language: targetLang,
        source: 'live-ai',
        thumbnailUrl: thumb,
      });
      cue('success');
      speak(data.spokenSummary || data.extractedText, { force: true, lang: targetLang });
    } catch (err) {
      cue('error');
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to extract text right now. Try again or preview the sample card.';
      setError(msg);
      speak(msg, { force: true });
    } finally {
      setExtracting(false);
    }
  };

  const handleCopy = async () => {
    if (!ocrResult?.extractedText) return;
    try {
      await navigator.clipboard.writeText(ocrResult.extractedText);
      setCopied(true);
      cue('click');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Could not copy text in this browser.');
    }
  };

  return (
    <div className="min-h-screen bg-[var(--drishti-bg)] text-[var(--drishti-text)] pb-24">
      <AppHeader title="Read Anything" />

      <main id="main-content" tabIndex={-1} className="mx-auto max-w-6xl px-4 sm:px-6 py-8 outline-none">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left: Document Input */}
          <div className="lg:col-span-6 space-y-5">
            <div className="overflow-hidden rounded-2xl border border-[var(--drishti-border)] bg-[#101B35]">
              <div className="relative aspect-[4/3] w-full flex items-center justify-center">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  aria-label="Document camera preview"
                  className={`h-full w-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
                />
                {!cameraActive && imageUrl && (
                  <img
                    src={imageUrl}
                    alt={isSample ? OCR_SAMPLE.alt : 'Uploaded document preview'}
                    className="h-full w-full object-contain bg-[#101B35]"
                  />
                )}
                {!cameraActive && !imageUrl && (
                  <div className="flex flex-col items-center justify-center px-6 text-center text-white">
                    <FileText className="h-12 w-12 text-[#38D9F5]" aria-hidden="true" />
                    <p className="mt-4 text-lg font-semibold">Ready to read printed text</p>
                    <p className="mt-1.5 max-w-sm text-sm text-slate-300">
                      Capture a medicine label, letter, or menu—or try the sample pharmacy card.
                    </p>
                  </div>
                )}
                {!cameraActive && isSample && imageUrl && (
                  <div className="absolute left-3 top-3 rounded-lg bg-[#101B35]/90 px-3 py-1.5 text-xs font-semibold text-[#38D9F5] border border-white/15">
                    Sample Demo Document
                  </div>
                )}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {!cameraActive ? (
                <button
                  type="button"
                  onClick={() => void startCamera()}
                  className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[var(--drishti-navy)] px-4 text-sm font-semibold text-white hover:bg-[var(--drishti-navy-soft)]"
                >
                  <Camera className="h-5 w-5" aria-hidden="true" />
                  <span>Capture with Camera</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={captureDocument}
                  className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#0b6e8a] px-4 text-sm font-semibold text-white"
                >
                  <Camera className="h-5 w-5" aria-hidden="true" />
                  <span>Capture Document</span>
                </button>
              )}

              <button
                type="button"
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
                onChange={handleUpload}
                className="sr-only"
                aria-label="Upload document image"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                data-explain-name="Load Sample Medicine Card"
                data-explain="Loads a sample pharmacy instruction label so you can test reading aloud without a camera."
                onClick={loadSampleCard}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-4 text-xs font-semibold text-[var(--drishti-cyan-text)] hover:bg-[var(--drishti-surface-alt)]"
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                <span>Load Sample Medicine Card</span>
              </button>
              <button
                type="button"
                data-explain-name="Saved History"
                data-explain="Opens your previously scanned documents and scenes stored on this device."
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
                    confirmActionSpoken('Document camera closed.');
                    stopCamera();
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--drishti-border)] px-4 text-xs font-semibold text-[var(--drishti-text)]"
                >
                  <CameraOff className="h-4 w-4" aria-hidden="true" />
                  <span>Close Camera</span>
                </button>
              )}
            </div>

            {/* Language + Extract */}
            <div className="rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] p-5 space-y-4">
              <div>
                <label
                  htmlFor="ocr-lang"
                  className="block text-sm font-semibold text-[var(--drishti-text)]"
                >
                  Read Aloud Language
                </label>
                <select
                  id="ocr-lang"
                  value={targetLang}
                  onChange={(e) => setTargetLang(e.target.value)}
                  className="mt-2 min-h-[48px] w-full rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] px-4 text-sm text-[var(--drishti-text)]"
                >
                  {LANGUAGES.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => void extractText('auto')}
                disabled={extracting}
                className="inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--drishti-navy)] px-5 text-base font-semibold text-white hover:bg-[var(--drishti-navy-soft)] disabled:opacity-60"
              >
                {extracting ? (
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-5 w-5 text-[#38D9F5]" aria-hidden="true" />
                )}
                <span>{extracting ? 'Extracting Text…' : 'Extract & Read Aloud'}</span>
              </button>
            </div>
          </div>

          {/* Right: Extracted Text & Playback Bar */}
          <div className="lg:col-span-6">
            <section
              aria-labelledby="ocr-output-heading"
              aria-live="polite"
              className="rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] p-6"
            >
              <div className="flex items-center justify-between gap-3 border-b border-[var(--drishti-border)] pb-4">
                <h2 id="ocr-output-heading" className="text-xl font-bold text-[var(--drishti-text)]">
                  Extracted Text
                </h2>
                {ocrResult && (
                  <span className="text-xs font-semibold text-[var(--drishti-cyan-text)]">
                    {ocrResult.source === 'demo' ? 'Sample Demo Output' : ocrResult.detectedLanguage}
                  </span>
                )}
              </div>

              {error && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2.5 rounded-xl border border-[var(--drishti-orange-border)] bg-[var(--drishti-orange-bg)] p-4 text-sm text-[var(--drishti-orange)]"
                >
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <div>
                    <p>{error}</p>
                    {isSample && (
                      <button
                        type="button"
                        onClick={() => void extractText('demo')}
                        className="mt-2 font-bold underline underline-offset-4"
                      >
                        Preview labelled Sample Demo Reading
                      </button>
                    )}
                  </div>
                </div>
              )}

              {!ocrResult && !extracting && (
                <div className="py-12 text-center">
                  <p className="text-base font-medium text-[var(--drishti-text)]">
                    No document read yet
                  </p>
                  <p className="mt-2 text-sm text-[var(--drishti-text-muted)]">
                    Capture or upload any printed page, then press{' '}
                    <strong>Extract &amp; Read Aloud</strong>.
                  </p>
                </div>
              )}

              {extracting && (
                <div className="flex flex-col items-center gap-3 py-12 text-center">
                  <Loader2 className="h-8 w-8 animate-spin text-[var(--drishti-cyan-text)]" aria-hidden="true" />
                  <p className="text-sm font-medium text-[var(--drishti-text)]">
                    Reading text accurately from the image…
                  </p>
                </div>
              )}

              {ocrResult && !extracting && (
                <div className="mt-5 space-y-5">
                  {/* Playback Controls */}
                  <div className="flex flex-wrap items-center gap-2 rounded-xl bg-[var(--drishti-surface-alt)] p-3">
                    {!isSpeaking ? (
                      <button
                        type="button"
                        onClick={() =>
                          speak(ocrResult.spokenSummary || ocrResult.extractedText, {
                            force: true,
                            lang: ocrResult.targetLanguage,
                          })
                        }
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--drishti-navy)] px-4 text-sm font-semibold text-white"
                      >
                        <Play className="h-4 w-4" aria-hidden="true" />
                        <span>Read Aloud</span>
                      </button>
                    ) : isPaused ? (
                      <button
                        type="button"
                        onClick={resumeSpeaking}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--drishti-navy)] px-4 text-sm font-semibold text-white"
                      >
                        <Play className="h-4 w-4" aria-hidden="true" />
                        <span>Resume</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={pauseSpeaking}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--drishti-navy)] px-4 text-sm font-semibold text-white"
                      >
                        <Pause className="h-4 w-4" aria-hidden="true" />
                        <span>Pause</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        speak(ocrResult.spokenSummary || ocrResult.extractedText, {
                          force: true,
                          lang: ocrResult.targetLanguage,
                        })
                      }
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-3.5 text-sm font-semibold text-[var(--drishti-text)]"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      <span>Replay</span>
                    </button>

                    <button
                      type="button"
                      onClick={stopSpeaking}
                      aria-label="Stop speech"
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-3.5 text-sm font-semibold text-[var(--drishti-text)]"
                    >
                      <Square className="h-4 w-4" aria-hidden="true" />
                      <span>Stop</span>
                    </button>

                    <div className="ml-auto flex items-center gap-2 text-xs font-semibold text-[var(--drishti-text-muted)]">
                      <label htmlFor="ocr-rate">Speed</label>
                      <select
                        id="ocr-rate"
                        value={prefs.speechRate}
                        onChange={(e) => updatePrefs({ speechRate: Number(e.target.value) })}
                        className="min-h-[38px] rounded-lg border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-2 text-xs text-[var(--drishti-text)] tabular-nums"
                      >
                        <option value={0.8}>0.8x</option>
                        <option value={1}>1.0x</option>
                        <option value={1.2}>1.2x</option>
                        <option value={1.4}>1.4x</option>
                      </select>
                    </div>
                  </div>

                  {/* Transcribed text */}
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[var(--drishti-text-muted)]">
                        Recognized Print
                      </p>
                      <button
                        type="button"
                        onClick={() => void handleCopy()}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-[var(--drishti-cyan-text)] hover:bg-[var(--drishti-surface-alt)]"
                      >
                        {copied ? (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{copied ? 'Copied' : 'Copy Text'}</span>
                      </button>
                    </div>
                    <pre className="mt-2 whitespace-pre-wrap rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] p-4 font-sans text-base leading-relaxed text-[var(--drishti-text)]">
                      {ocrResult.extractedText}
                    </pre>
                  </div>

                  {ocrResult.spokenSummary && ocrResult.targetLanguage !== ocrResult.detectedLanguage && (
                    <div>
                      <p className="text-xs font-semibold text-[var(--drishti-text-muted)]">
                        Spoken Reading ({ocrResult.targetLanguage})
                      </p>
                      <p className="mt-1.5 rounded-xl bg-[var(--drishti-surface-alt)] p-4 text-sm leading-relaxed text-[var(--drishti-text)]">
                        {ocrResult.spokenSummary}
                      </p>
                    </div>
                  )}

                  {isSample && ocrResult.source === 'demo' && (
                    <button
                      type="button"
                      onClick={() => void extractText('live')}
                      className="min-h-[44px] w-full rounded-xl border border-[var(--drishti-border)] text-xs font-semibold text-[var(--drishti-cyan-text)] hover:bg-[var(--drishti-surface-alt)]"
                    >
                      Run Live AI OCR on this sample card instead
                    </button>
                  )}

                  <p className="text-xs text-[var(--drishti-text-muted)]">
                    Always double-check critical medication dosages or legal details with a trusted
                    person or pharmacist.
                  </p>
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
