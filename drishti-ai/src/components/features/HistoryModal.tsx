import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  FileText,
  History,
  MessageCircle,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';
import { formatRelativeTime } from '../../utils/storage';

export function HistoryModal() {
  const {
    historyOpen,
    setHistoryOpen,
    savedHistory,
    deleteSavedHistoryItem,
    clearSavedHistory,
    speak,
    confirmActionSpoken,
    setCapturedScene,
    navigate,
    cue,
  } = useAccessibility();

  const [filter, setFilter] = useState<'all' | 'vision' | 'ocr'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (historyOpen) {
      window.setTimeout(() => closeBtnRef.current?.focus(), 40);
    }
  }, [historyOpen]);

  if (!historyOpen) return null;

  const filtered = savedHistory.filter((item) =>
    filter === 'all' ? true : item.type === filter
  );

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      cue('click');
      speak('Copied to clipboard.', { force: true, priority: 'normal' });
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      speak('Could not copy text on this device.', { force: true, priority: 'normal' });
    }
  };

  const handleOpenInAsk = (item: (typeof savedHistory)[number]) => {
    if (!item.thumbnailUrl) return;
    setCapturedScene({
      id: item.id,
      dataUrl: item.thumbnailUrl,
      mimeType: 'image/jpeg',
      label: item.title,
      isDemo: item.source === 'demo',
      description: {
        summary: item.summary,
        detailedDescription: item.detailedDescription || item.summary,
        objects: item.objects || [],
        spatialLayout: '',
        hazards: item.hazards || [],
        source: item.source,
        timestamp: item.timestamp,
      },
    });
    setHistoryOpen(false);
    navigate('ask');
  };

  return (
    <div
      data-explore-bypass="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) setHistoryOpen(false);
      }}
    >
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--drishti-border)] p-5 sm:p-6">
          <div>
            <div className="flex items-center gap-2 text-[var(--drishti-cyan-text)]">
              <History className="h-5 w-5" aria-hidden="true" />
              <span className="text-xs font-semibold">Saved On This Device</span>
            </div>
            <h2 id="history-modal-title" className="mt-1 text-xl font-bold text-[var(--drishti-text)]">
              Recent Scenes &amp; Scanned Documents
            </h2>
            <p className="mt-1 text-xs text-[var(--drishti-text-muted)]">
              Stored privately in your browser with no login needed.
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={() => setHistoryOpen(false)}
            aria-label="Close saved history"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--drishti-border)] text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Filter & Clear row */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--drishti-border)] bg-[var(--drishti-surface-alt)] px-5 py-3">
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Filter saved items">
            {(['all', 'vision', 'ocr'] as const).map((tab) => {
              const active = filter === tab;
              const label =
                tab === 'all'
                  ? `All (${savedHistory.length})`
                  : tab === 'vision'
                  ? 'Scenes'
                  : 'Documents';
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab)}
                  className={`min-h-[38px] rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[var(--drishti-navy)] text-white'
                      : 'text-[var(--drishti-text-muted)] hover:bg-[var(--drishti-surface)] hover:text-[var(--drishti-text)]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {savedHistory.length > 0 && (
            <button
              type="button"
              onClick={() => {
                confirmActionSpoken('Cleared all saved scenes and documents from this device.');
                clearSavedHistory();
                cue('click');
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-[var(--drishti-orange)] hover:bg-[var(--drishti-orange-bg)]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear All</span>
            </button>
          )}
        </div>

        {/* History List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3 thin-scroll">
          {filtered.length === 0 ? (
            <div className="py-12 text-center">
              <History className="mx-auto h-10 w-10 text-[var(--drishti-text-muted)] opacity-50" aria-hidden="true" />
              <p className="mt-3 text-base font-semibold text-[var(--drishti-text)]">
                No saved items yet
              </p>
              <p className="mt-1 text-sm text-[var(--drishti-text-muted)]">
                Scenes you describe in AI Vision and documents you read in Read Anything will appear
                here automatically.
              </p>
            </div>
          ) : (
            filtered.map((item) => {
              const readableText = item.extractedText || item.detailedDescription || item.summary;
              return (
                <article
                  key={item.id}
                  className="rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] p-4"
                >
                  <div className="flex items-start gap-3.5">
                    {item.thumbnailUrl ? (
                      <img
                        src={item.thumbnailUrl}
                        alt={item.title}
                        className="h-16 w-20 shrink-0 rounded-lg object-cover border border-[var(--drishti-border)]"
                      />
                    ) : (
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-[var(--drishti-navy)] text-[#38D9F5]">
                        {item.type === 'vision' ? (
                          <Eye className="h-6 w-6" aria-hidden="true" />
                        ) : (
                          <FileText className="h-6 w-6" aria-hidden="true" />
                        )}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[var(--drishti-cyan-text)]">
                          {item.type === 'vision' ? 'AI Vision Scene' : 'Scanned Document'} ·{' '}
                          {item.source === 'demo' ? 'Sample Demo' : 'Live Scan'}
                        </span>
                        <span className="tabular-nums text-[var(--drishti-text-muted)]">
                          {formatRelativeTime(item.timestamp)}
                        </span>
                      </div>
                      <h3 className="mt-0.5 truncate text-sm font-bold text-[var(--drishti-text)]">
                        {item.title}
                      </h3>
                      <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-[var(--drishti-text-muted)]">
                        {item.summary}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--drishti-border)] pt-3">
                    <button
                      type="button"
                      onClick={() => speak(readableText, { force: true, lang: item.language })}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[var(--drishti-navy)] px-3.5 text-xs font-semibold text-white hover:bg-[var(--drishti-navy-soft)]"
                    >
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Read Aloud</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleCopy(item.id, readableText)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-3 text-xs font-semibold text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)]"
                    >
                      {copiedId === item.id ? (
                        <Check className="h-3.5 w-3.5 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{copiedId === item.id ? 'Copied' : 'Copy'}</span>
                    </button>

                    {item.type === 'vision' && item.thumbnailUrl && (
                      <button
                        type="button"
                        onClick={() => handleOpenInAsk(item)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-3 text-xs font-semibold text-[var(--drishti-cyan-text)] hover:bg-[var(--drishti-surface-alt)]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Ask About</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        deleteSavedHistoryItem(item.id);
                        confirmActionSpoken(`Deleted ${item.title} from saved history.`);
                        cue('click');
                      }}
                      aria-label={`Delete ${item.title}`}
                      className="ml-auto inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-[var(--drishti-border)] text-[var(--drishti-text-muted)] hover:text-[var(--drishti-orange)] hover:bg-[var(--drishti-orange-bg)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
