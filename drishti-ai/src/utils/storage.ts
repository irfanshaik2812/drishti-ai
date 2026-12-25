import type { CompanionProfile, EmergencyContact, SavedHistoryItem } from '../types/drishti';

const HISTORY_STORAGE_KEY = 'drishti_ai_history_v1';
const EMERGENCY_CONTACT_KEY = 'drishti_ai_emergency_contact_v1';
const COMPANION_PROFILE_KEY = 'drishti_ai_companion_v1';
const MAX_HISTORY_ITEMS = 30;

export const DEFAULT_COMPANION_PROFILE: CompanionProfile = {
  displayName: '',
  detailLevel: 'detailed',
  tone: 'warm',
  savedNotes: '',
  approved: false,
};

export function loadCompanionProfile(): CompanionProfile {
  if (typeof window === 'undefined') return DEFAULT_COMPANION_PROFILE;
  try {
    const raw = window.localStorage.getItem(COMPANION_PROFILE_KEY);
    if (!raw) return DEFAULT_COMPANION_PROFILE;
    const p = JSON.parse(raw) as Partial<CompanionProfile>;
    return {
      displayName: typeof p.displayName === 'string' ? p.displayName.slice(0, 60) : '',
      detailLevel: p.detailLevel === 'concise' ? 'concise' : 'detailed',
      tone: p.tone === 'direct' || p.tone === 'encouraging' ? p.tone : 'warm',
      savedNotes: typeof p.savedNotes === 'string' ? p.savedNotes.slice(0, 300) : '',
      approved: Boolean(p.approved),
    };
  } catch {
    return DEFAULT_COMPANION_PROFILE;
  }
}

export function saveCompanionProfile(profile: CompanionProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(COMPANION_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage quota errors
  }
}

export function deleteCompanionProfile(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(COMPANION_PROFILE_KEY);
  } catch {
    // ignore
  }
}

export const DEFAULT_EMERGENCY_CONTACT: EmergencyContact = {
  name: '',
  phone: '',
  relationship: '',
  defaultMessage: 'Hi, I am using DRISHTI AI and wanted to share my current location with you.',
};

export function loadSavedHistory(): SavedHistoryItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is SavedHistoryItem =>
          typeof item === 'object' &&
          item !== null &&
          typeof item.id === 'string' &&
          (item.type === 'vision' || item.type === 'ocr') &&
          typeof item.title === 'string' &&
          typeof item.summary === 'string'
      )
      .slice(0, MAX_HISTORY_ITEMS);
  } catch {
    return [];
  }
}

export function saveHistoryList(items: SavedHistoryItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      HISTORY_STORAGE_KEY,
      JSON.stringify(items.slice(0, MAX_HISTORY_ITEMS))
    );
  } catch {
    // If quota is exceeded due to thumbnails, strip large data URLs and retry once
    try {
      const stripped = items.slice(0, MAX_HISTORY_ITEMS).map((it) => ({
        ...it,
        thumbnailUrl:
          it.thumbnailUrl && it.thumbnailUrl.startsWith('data:') ? undefined : it.thumbnailUrl,
      }));
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(stripped));
    } catch {
      // Ignore persistent storage errors
    }
  }
}

export function loadEmergencyContact(): EmergencyContact {
  if (typeof window === 'undefined') return DEFAULT_EMERGENCY_CONTACT;
  try {
    const raw = window.localStorage.getItem(EMERGENCY_CONTACT_KEY);
    if (!raw) return DEFAULT_EMERGENCY_CONTACT;
    const parsed = JSON.parse(raw) as Partial<EmergencyContact>;
    return {
      name: typeof parsed.name === 'string' ? parsed.name.slice(0, 80) : '',
      phone: typeof parsed.phone === 'string' ? parsed.phone.slice(0, 30) : '',
      relationship: typeof parsed.relationship === 'string' ? parsed.relationship.slice(0, 40) : '',
      defaultMessage:
        typeof parsed.defaultMessage === 'string' && parsed.defaultMessage.trim()
          ? parsed.defaultMessage.slice(0, 260)
          : DEFAULT_EMERGENCY_CONTACT.defaultMessage,
    };
  } catch {
    return DEFAULT_EMERGENCY_CONTACT;
  }
}

export function saveEmergencyContact(contact: EmergencyContact): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(EMERGENCY_CONTACT_KEY, JSON.stringify(contact));
  } catch {
    // Ignore storage quota errors
  }
}

export function createSmallThumbnail(dataUrl: string, maxDim = 240): Promise<string | undefined> {
  if (!dataUrl) return Promise.resolve(undefined);
  if (!dataUrl.startsWith('data:')) return Promise.resolve(dataUrl);

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(undefined);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.58));
      } catch {
        resolve(undefined);
      }
    };
    img.onerror = () => resolve(undefined);
    img.src = dataUrl;
  });
}

export function sanitizePhoneHref(rawPhone: string): string {
  return rawPhone.replace(/[^\d+]/g, '');
}

export function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.round((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' });
}
