import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  Loader2,
  MessageCircle,
  RefreshCw,
  SwitchCamera,
  Upload,
  Volume2,
  Eye,
  History,
  Radio,
} from 'lucide-react';
import { AppHeader } from '../AppHeader';
import { useAccessibility } from '../../context/AccessibilityContext';
import { DEMO_SCENARIOS } from '../../data/demoData';
import type { DemoSampleScenario, VisionResult } from '../../types/drishti';
import {
  captureVideoFrame,
  compressImageFile,
  dataUrlToRawBase64,
  urlToBase64Image,
} from '../../utils/image';
import { createSmallThumbnail } from '../../utils/storage';

const VISION_SAMPLES = DEMO_SCENARIOS.filter((s) => s.category !== 'ocr');

function wordOverlapRatio(a: string, b: string): number {
  const wordsA = new Set(a.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter((w) => w.length > 2));
  const wordsB = new Set(b.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter((w) => w.length > 2));
  if (wordsA.size === 0 || wordsB.size === 0) return 0;
  let shared = 0;
  wordsA.forEach((w) => {
    if (wordsB.has(w)) shared += 1;
  });
  return shared / Math.max(wordsA.size, wordsB.size);
}

export function AiVision() {
  const {
    prefs,
    speak,
    confirmActionSpoken,
    cue,
    capturedScene,
    setCapturedScene,
    navigate,
    pendingVisionAction,
    consumePendingVisionAction,
    addSavedHistoryItem,
    setHistoryOpen,
    savedHistory,
  } = useAccessibility();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string>(capturedScene?.dataUrl || '');
  const [previewMime, setPreviewMime] = useState<string>(capturedScene?.mimeType || 'image/jpeg');
  const [previewLabel, setPreviewLabel] = useState<string>(capturedScene?.label || '');
  const [selectedDemo, setSelectedDemo] = useState<DemoSampleScenario | null>(
    capturedScene?.demoScenarioId
      ? DEMO_SCENARIOS.find((s) => s.id === capturedScene.demoScenarioId) || null
      : null
  );
  const [result, setResult] = useState<VisionResult | null>(capturedScene?.description || null);
  const [analyzing, setAnalyzing] = useState(false);
  const [apiError, setApiError] = useState('');
  const [autoScan, setAutoScan] = useState(false);
  const [autoScanCount, setAutoScanCount] = useState(0);
  const autoScanInFlightRef = useRef(false);
  const lastAutoSummaryRef = useRef('');

  const stopCamera = useCallback(() => {
    setAutoScan(false);
    autoScanInFlightRef.current = false;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const startCamera = useCallback(
    async (mode: 'environment' | 'user' = facingMode) => {
      setCameraError('');
      setApiError('');
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          'Your browser does not support camera access here. Upload a photo or choose a sample scene below.'
        );
        return;
      }

      stopCamera();
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCameraActive(true);
        cue('start');
        speak('Camera is active. Point forward and press Capture or Describe Surroundings.', {
          force: true,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('denied') || msg.toLowerCase().includes('notallowed')) {
          setCameraError(
            'Camera permission was denied. Allow camera access in your browser settings, upload an image, or use the sample scenes below.'
          );
        } else {
          setCameraError(
            'No camera stream could be started on this device. Upload an image or explore Demo Mode sample scenes.'
          );
        }
        cue('error');
      }
    },
    [cue, facingMode, speak, stopCamera]
  );

  const handleCapture = useCallback(() => {
    if (!videoRef.current || !cameraActive) return;
    try {
      const frame = captureVideoFrame(videoRef.current);
      setPreviewUrl(frame.dataUrl);
      setPreviewMime(frame.mimeType);
      setPreviewLabel('Camera Snapshot');
      setSelectedDemo(null);
      setResult(null);
      setApiError('');
      setCapturedScene({
        id: `cam-${Date.now()}`,
        dataUrl: frame.dataUrl,
        mimeType: frame.mimeType,
        label: 'Camera Snapshot',
        isDemo: false,
      });
      cue('success');
      speak('Photo captured. Press Describe Surroundings to hear what is in front of you.', {
        force: true,
      });
      return frame;
    } catch {
      setCameraError('Could not capture a frame from the camera. Please try again.');
      return null;
    }
  }, [cameraActive, cue, setCapturedScene, speak]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setApiError('');
    setCameraError('');
    stopCamera();

    try {
      const compressed = await compressImageFile(file);
      setPreviewUrl(compressed.dataUrl);
      setPreviewMime(compressed.mimeType);
      setPreviewLabel(file.name);
      setSelectedDemo(null);
      setResult(null);
      setCapturedScene({
        id: `upload-${Date.now()}`,
        dataUrl: compressed.dataUrl,
        mimeType: compressed.mimeType,
        label: file.name,
        isDemo: false,
      });
      cue('success');
      speak('Image loaded. Press Describe Surroundings to analyze it.', { force: true });
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Unable to load the selected image.');
    } finally {
      e.target.value = '';
    }
  };

  const selectSampleScenario = (scenario: DemoSampleScenario) => {
    stopCamera();
    setApiError('');
    setCameraError('');
    setSelectedDemo(scenario);
    setPreviewUrl(scenario.imageUrl);
    setPreviewMime('image/jpeg');
    setPreviewLabel(scenario.title);
    setResult(null);
    setCapturedScene({
      id: scenario.id,
      dataUrl: scenario.imageUrl,
      mimeType: 'image/jpeg',
      label: scenario.title,
      isDemo: true,
      demoScenarioId: scenario.id,
    });
    cue('click');
    speak(`Selected sample scene: ${scenario.title}. Press Describe Surroundings to analyze.`, {
      force: true,
    });
  };

  const analyzeScene = useCallback(
    async (mode: 'auto' | 'live' | 'demo' = 'auto') => {
      setApiError('');

      let activeDataUrl = previewUrl;
      let activeMime = previewMime;
      let activeLabel = previewLabel;
      let activeDemo = selectedDemo;

      // Capture directly if camera is live and no snapshot yet
      if (cameraActive && !activeDataUrl) {
        const frame = handleCapture();
        if (!frame) return;
        activeDataUrl = frame.dataUrl;
        activeMime = frame.mimeType;
        activeLabel = 'Camera Snapshot';
        activeDemo = null;
      }

      if (!activeDataUrl) {
        setApiError('Start the camera, upload a photo, or choose a sample scene first.');
        speak('Please capture a photo, upload an image, or pick a sample scene first.', {
          force: true,
        });
        return;
      }

      const useSampleResponse =
        mode === 'demo' || (mode === 'auto' && prefs.demoMode && activeDemo !== null);

      setAnalyzing(true);
      if (useSampleResponse && activeDemo) {
        await new Promise((resolve) => window.setTimeout(resolve, 650));
        const sampleResult: VisionResult = {
          ...activeDemo.visionResult,
          source: 'demo',
          timestamp: Date.now(),
        };
        setResult(sampleResult);
        setCapturedScene({
          id: activeDemo.id,
          dataUrl: activeDemo.imageUrl,
          mimeType: 'image/jpeg',
          label: activeDemo.title,
          isDemo: true,
          demoScenarioId: activeDemo.id,
          description: sampleResult,
        });
        addSavedHistoryItem({
          type: 'vision',
          title: activeDemo.title,
          summary: sampleResult.summary,
          detailedDescription: sampleResult.detailedDescription,
          objects: sampleResult.objects,
          hazards: sampleResult.hazards,
          source: 'demo',
          thumbnailUrl: activeDemo.imageUrl,
        });
        setAnalyzing(false);
        cue('success');
        speak(`Sample demo description: ${sampleResult.summary}`, { force: true });
        return;
      }

      try {
        let base64 = '';
        let mimeType = activeMime || 'image/jpeg';
        if (activeDataUrl.startsWith('data:')) {
          base64 = dataUrlToRawBase64(activeDataUrl);
        } else {
          const encoded = await urlToBase64Image(activeDataUrl);
          base64 = encoded.base64;
          mimeType = encoded.mimeType;
        }

        const res = await fetch('/api/vision/describe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: base64,
            mimeType,
            detailLevel: 'detailed',
            language: prefs.preferredLang,
          }),
        });

        const data = (await res.json()) as VisionResult & { error?: string };
        if (!res.ok) {
          throw new Error(data.error || 'Could not describe surroundings.');
        }

        setResult(data);
        setCapturedScene({
          id: activeDemo?.id || `vision-${Date.now()}`,
          dataUrl: activeDataUrl,
          mimeType,
          label: activeLabel || 'Captured Scene',
          isDemo: Boolean(activeDemo),
          demoScenarioId: activeDemo?.id,
          description: data,
        });
        const thumb = await createSmallThumbnail(activeDataUrl);
        addSavedHistoryItem({
          type: 'vision',
          title: activeLabel || 'Captured Scene',
          summary: data.summary,
          detailedDescription: data.detailedDescription,
          objects: data.objects,
          hazards: data.hazards,
          source: 'live-ai',
          thumbnailUrl: thumb,
        });
        cue('success');
        speak(data.detailedDescription || data.summary, { force: true });
      } catch (err) {
        cue('error');
        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to analyze this image right now. Try again or use Demo Mode.';
        setApiError(msg);
        speak(msg, { force: true });
      } finally {
        setAnalyzing(false);
      }
    },
    [
      addSavedHistoryItem,
      cameraActive,
      cue,
      handleCapture,
      prefs.demoMode,
      prefs.preferredLang,
      previewLabel,
      previewMime,
      previewUrl,
      selectedDemo,
      setCapturedScene,
      speak,
    ]
  );

  // Live continuous camera scanning mode (every 7s, non-overlapping, duplicate-suppressed)
  useEffect(() => {
    if (!autoScan || !cameraActive) return;

    const runTick = async () => {
      if (autoScanInFlightRef.current || !videoRef.current) return;
      autoScanInFlightRef.current = true;
      try {
        const frame = captureVideoFrame(videoRef.current);
        const base64 = dataUrlToRawBase64(frame.dataUrl);
        const res = await fetch('/api/vision/describe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: base64,
            mimeType: frame.mimeType,
            detailLevel: 'concise',
            language: prefs.preferredLang,
          }),
        });
        const data = (await res.json()) as VisionResult & { error?: string };
        if (!res.ok) {
          throw new Error(data.error || 'Auto-scan request failed.');
        }

        const nextSummary = data.summary || '';
        const similar =
          lastAutoSummaryRef.current &&
          wordOverlapRatio(lastAutoSummaryRef.current, nextSummary) > 0.72;

        setResult(data);
        setAutoScanCount((c) => c + 1);
        setCapturedScene({
          id: `live-scan-${Date.now()}`,
          dataUrl: frame.dataUrl,
          mimeType: frame.mimeType,
          label: 'Live Continuous Scan',
          isDemo: false,
          description: data,
        });

        if (!similar && nextSummary) {
          lastAutoSummaryRef.current = nextSummary;
          const hazardLead =
            data.hazards && data.hazards.length > 0 ? `Caution: ${data.hazards[0]}. ` : '';
          speak(`${hazardLead}${nextSummary}`, {
            force: true,
            priority: data.hazards && data.hazards.length > 0 ? 'critical' : 'normal',
          });
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Auto-scan paused due to an error.';
        setApiError(msg);
        setAutoScan(false);
        speak(msg, { force: true });
      } finally {
        autoScanInFlightRef.current = false;
      }
    };

    void runTick();
    const timer = window.setInterval(() => {
      void runTick();
    }, 7000);

    return () => window.clearInterval(timer);
  }, [autoScan, cameraActive, prefs.preferredLang, setCapturedScene, speak]);

  // Trigger description automatically if requested by global voice assistant
  useEffect(() => {
    if (pendingVisionAction) {
      consumePendingVisionAction();
      if (previewUrl) {
        void analyzeScene('auto');
      } else if (prefs.demoMode) {
        const room = VISION_SAMPLES[0];
        selectSampleScenario(room);
        window.setTimeout(() => {
          setResult({ ...room.visionResult, source: 'demo', timestamp: Date.now() });
          speak(`Sample demo description: ${room.visionResult.summary}`, { force: true });
        }, 450);
      } else {
        void startCamera();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingVisionAction]);

  return (
    <div className="min-h-screen bg-[var(--drishti-bg)] text-[var(--drishti-text)] pb-24">
      <AppHeader title="AI Vision" />

      <main id="main-content" tabIndex={-1} className="mx-auto max-w-6xl px-4 sm:px-6 py-8 outline-none">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left: Camera / Image Viewport */}
          <div className="lg:col-span-7 space-y-5">
            <div className="overflow-hidden rounded-2xl border border-[var(--drishti-border)] bg-[#101B35]">
              <div className="relative aspect-[4/3] w-full flex items-center justify-center">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  aria-label="Live camera preview"
                  className={`h-full w-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
                />

                {!cameraActive && previewUrl && (
                  <img
                    src={previewUrl}
                    alt={selectedDemo?.alt || previewLabel || 'Captured scene preview'}
                    className="h-full w-full object-cover"
                  />
                )}

                {!cameraActive && !previewUrl && (
                  <div className="flex flex-col items-center justify-center px-6 text-center text-white">
                    <Eye className="h-12 w-12 text-[#38D9F5]" aria-hidden="true" />
                    <p className="mt-4 text-lg font-semibold">Camera ready to start</p>
                    <p className="mt-1.5 max-w-sm text-sm text-slate-300">
                      Start your camera, upload a photo, or select a sample scene below to hear a
                      spatial description.
                    </p>
                  </div>
                )}

                {!cameraActive && selectedDemo && (
                  <div className="absolute left-3 top-3 rounded-lg bg-[#101B35]/90 px-3 py-1.5 text-xs font-semibold text-[#38D9F5] border border-white/15">
                    Sample Demo Scene · {selectedDemo.shortLabel}
                  </div>
                )}

                {cameraActive && autoScan && (
                  <div className="absolute left-3 top-3 flex items-center gap-2 rounded-lg bg-[#101B35]/92 px-3 py-1.5 text-xs font-semibold text-[#38D9F5] border border-[#38D9F5]/40">
                    <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Auto-Scan Active · Every 7s ({autoScanCount})</span>
                  </div>
                )}
              </div>
            </div>

            {/* Primary Camera Controls */}
            <div className="grid gap-3 sm:grid-cols-2">
              {!cameraActive ? (
                <button
                  type="button"
                  data-explain-name="Start Camera"
                  data-explain="Turns on your device camera so you can capture photos or run continuous live scanning."
                  onClick={() => {
                    confirmActionSpoken('Starting camera preview.');
                    void startCamera(facingMode);
                  }}
                  className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-xl bg-[var(--drishti-navy)] px-5 text-base font-semibold text-white hover:bg-[var(--drishti-navy-soft)] transition-colors"
                >
                  <Camera className="h-5 w-5" aria-hidden="true" />
                  <span>Start Camera</span>
                </button>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    data-explain-name="Capture Frame"
                    data-explain="Takes a still snapshot from your live camera preview."
                    onClick={handleCapture}
                    className="col-span-2 inline-flex min-h-[54px] items-center justify-center gap-2 rounded-xl bg-[#0b6e8a] px-4 text-base font-semibold text-white hover:opacity-95"
                  >
                    <Camera className="h-5 w-5" aria-hidden="true" />
                    <span>Capture</span>
                  </button>
                  <button
                    type="button"
                    data-explain-name="Switch Camera"
                    data-explain="Toggles between rear and front camera lenses."
                    onClick={() => {
                      const next = facingMode === 'environment' ? 'user' : 'environment';
                      setFacingMode(next);
                      void startCamera(next);
                    }}
                    aria-label="Switch front or rear camera"
                    className="inline-flex min-h-[54px] items-center justify-center rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)]"
                  >
                    <SwitchCamera className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              )}

              <button
                type="button"
                data-explain-name="Describe Surroundings"
                data-explain="Analyzes your photo or sample scene and speaks objects, spatial positions, and cautions aloud."
                onClick={() => void analyzeScene('auto')}
                disabled={analyzing}
                className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-xl border-2 border-[var(--drishti-navy)] high-contrast:border-[#38D9F5] bg-[var(--drishti-surface)] px-5 text-base font-bold text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)] disabled:opacity-60 transition-colors"
              >
                {analyzing ? (
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                ) : (
                  <Eye className="h-5 w-5 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
                )}
                <span>{analyzing ? 'Analyzing Scene…' : 'Describe Surroundings'}</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-3">
              {cameraActive && (
                <button
                  type="button"
                  data-explain-name={autoScan ? 'Stop Live Auto-Scan' : 'Start Live Auto-Scan'}
                  data-explain="Continuously checks the camera view every 7 seconds and announces new changes or hazards."
                  onClick={() => {
                    const next = !autoScan;
                    setAutoScan(next);
                    lastAutoSummaryRef.current = '';
                    confirmActionSpoken(
                      next
                        ? 'Live continuous scanning started. New changes and cautions will be spoken every 7 seconds.'
                        : 'Live continuous scanning stopped.'
                    );
                  }}
                  className={`inline-flex min-h-[46px] items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors ${
                    autoScan
                      ? 'border-[var(--drishti-orange-border)] bg-[var(--drishti-orange-bg)] text-[var(--drishti-orange)]'
                      : 'border-[var(--drishti-navy)] bg-[var(--drishti-surface)] text-[var(--drishti-cyan-text)] hover:bg-[var(--drishti-surface-alt)]'
                  }`}
                >
                  <Radio className="h-4 w-4" aria-hidden="true" />
                  <span>{autoScan ? 'Stop Auto-Scan' : 'Live Auto-Scan'}</span>
                </button>
              )}

              <button
                type="button"
                data-explain-name="Upload Image"
                data-explain="Pick a photo from your device to hear a full spatial description."
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-4 text-sm font-semibold text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)]"
              >
                <Upload className="h-4 w-4 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
                <span>Upload Image</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleUpload}
                className="sr-only"
                aria-label="Upload a photo to describe"
              />

              <button
                type="button"
                data-explain-name="Saved History"
                data-explain="Opens your previously scanned scenes and documents saved privately on this device."
                onClick={() => setHistoryOpen(true)}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-4 text-sm font-semibold text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)]"
              >
                <History className="h-4 w-4 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
                <span>History ({savedHistory.length})</span>
              </button>

              {cameraActive && (
                <button
                  type="button"
                  data-explain-name="Stop Camera"
                  data-explain="Turns off your camera stream and pauses continuous scanning."
                  onClick={() => {
                    confirmActionSpoken('Camera stopped.');
                    stopCamera();
                  }}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-4 text-sm font-semibold text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)]"
                >
                  <CameraOff className="h-4 w-4" aria-hidden="true" />
                  <span>Stop Camera</span>
                </button>
              )}
              {result && (
                <button
                  type="button"
                  data-explain-name="Listen Again"
                  data-explain="Replays the current scene description aloud."
                  onClick={() => speak(result.detailedDescription || result.summary, { force: true })}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-4 text-sm font-semibold text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)]"
                >
                  <Volume2 className="h-4 w-4 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
                  <span>Listen Again</span>
                </button>
              )}
            </div>

            {cameraError && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-[var(--drishti-orange-border)] bg-[var(--drishti-orange-bg)] p-4 text-sm text-[var(--drishti-orange)]"
              >
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{cameraError}</span>
              </div>
            )}

            {/* Demo Sample Scene Picker */}
            <section aria-labelledby="vision-samples-heading" className="pt-2">
              <div className="flex items-center justify-between gap-2">
                <h2 id="vision-samples-heading" className="text-base font-bold text-[var(--drishti-text)]">
                  Sample Demo Scenes
                </h2>
                <span className="text-xs text-[var(--drishti-text-muted)]">
                  Works without a camera
                </span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-3">
                {VISION_SAMPLES.map((sample) => {
                  const selected = selectedDemo?.id === sample.id;
                  return (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => selectSampleScenario(sample)}
                      className={`overflow-hidden rounded-xl border text-left transition-colors ${
                        selected
                          ? 'border-2 border-[var(--drishti-navy)] high-contrast:border-[#38D9F5] bg-[var(--drishti-surface-alt)]'
                          : 'border-[var(--drishti-border)] bg-[var(--drishti-surface)] hover:bg-[var(--drishti-surface-alt)]'
                      }`}
                    >
                      <img
                        src={sample.imageUrl}
                        alt={sample.alt}
                        className="aspect-[4/3] w-full object-cover"
                      />
                      <span className="block truncate px-2.5 py-2 text-xs font-semibold text-[var(--drishti-text)]">
                        {sample.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right: Spoken Description Output */}
          <div className="lg:col-span-5">
            <section
              aria-labelledby="vision-output-heading"
              aria-live="polite"
              className="rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] p-6"
            >
              <div className="flex items-center justify-between gap-3 border-b border-[var(--drishti-border)] pb-4">
                <h2 id="vision-output-heading" className="text-xl font-bold text-[var(--drishti-text)]">
                  Scene Description
                </h2>
                {result && (
                  <span className="text-xs font-semibold text-[var(--drishti-cyan-text)]">
                    {result.source === 'demo' ? 'Sample Demo Response' : 'Live AI Vision'}
                  </span>
                )}
              </div>

              {apiError && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2.5 rounded-xl border border-[var(--drishti-orange-border)] bg-[var(--drishti-orange-bg)] p-4 text-sm text-[var(--drishti-orange)]"
                >
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <div>
                    <p>{apiError}</p>
                    {selectedDemo && (
                      <button
                        type="button"
                        onClick={() => void analyzeScene('demo')}
                        className="mt-2 font-bold underline underline-offset-4"
                      >
                        View labelled Sample Demo Response instead
                      </button>
                    )}
                  </div>
                </div>
              )}

              {!result && !analyzing && (
                <div className="py-10 text-center">
                  <p className="text-base font-medium text-[var(--drishti-text)]">
                    No scene analyzed yet
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--drishti-text-muted)]">
                    Capture a camera photo or select a sample scene, then tap{' '}
                    <strong>Describe Surroundings</strong>.
                  </p>
                </div>
              )}

              {analyzing && (
                <div className="flex flex-col items-center gap-3 py-12 text-center">
                  <Loader2 className="h-8 w-8 animate-spin text-[var(--drishti-cyan-text)]" aria-hidden="true" />
                  <p className="text-sm font-medium text-[var(--drishti-text)]">
                    Scanning objects, layout, and spatial directions…
                  </p>
                </div>
              )}

              {result && !analyzing && (
                <div className="mt-5 space-y-5">
                  <div>
                    <p className="text-xs font-semibold text-[var(--drishti-text-muted)]">
                      Summary
                    </p>
                    <p className="mt-1.5 text-lg font-semibold leading-snug text-[var(--drishti-text)]">
                      {result.summary}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-[var(--drishti-text-muted)]">
                      Spatial Walkthrough
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--drishti-text-muted)]">
                      {result.detailedDescription}
                    </p>
                  </div>

                  {result.spatialLayout && (
                    <div className="rounded-xl bg-[var(--drishti-surface-alt)] p-4">
                      <p className="text-xs font-semibold text-[var(--drishti-text)]">
                        Directional Map
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-[var(--drishti-text-muted)]">
                        {result.spatialLayout}
                      </p>
                    </div>
                  )}

                  {result.objects.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-[var(--drishti-text-muted)]">
                        Visible Objects
                      </p>
                      <p className="mt-1.5 text-sm text-[var(--drishti-text)]">
                        {result.objects.join(' · ')}
                      </p>
                    </div>
                  )}

                  {result.hazards.length > 0 && (
                    <div className="rounded-xl border border-[var(--drishti-orange-border)] bg-[var(--drishti-orange-bg)] p-4">
                      <div className="flex items-center gap-2 text-sm font-bold text-[var(--drishti-orange)]">
                        <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Caution Notes</span>
                      </div>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[var(--drishti-orange)]">
                        {result.hazards.map((h, i) => (
                          <li key={i}>{h}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-3 border-t border-[var(--drishti-border)] pt-4">
                    <button
                      type="button"
                      onClick={() => speak(result.detailedDescription || result.summary, { force: true })}
                      className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--drishti-navy)] px-4 text-sm font-semibold text-white hover:bg-[var(--drishti-navy-soft)] whitespace-nowrap"
                    >
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                      <span>Listen Again</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('ask')}
                      className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-4 text-sm font-semibold text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)] whitespace-nowrap"
                    >
                      <MessageCircle className="h-4 w-4 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
                      <span>Ask Follow-Up</span>
                    </button>
                  </div>

                  {selectedDemo && result.source === 'demo' && (
                    <button
                      type="button"
                      onClick={() => void analyzeScene('live')}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--drishti-border)] text-xs font-semibold text-[var(--drishti-cyan-text)] hover:bg-[var(--drishti-surface-alt)]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Analyze this photo with Live AI instead</span>
                    </button>
                  )}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
