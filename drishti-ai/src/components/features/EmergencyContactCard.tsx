import { useState } from 'react';
import {
  Check,
  Copy,
  Loader2,
  MapPin,
  MessageSquare,
  Phone,
  Share2,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';
import { sanitizePhoneHref } from '../../utils/storage';

export function EmergencyContactCard() {
  const {
    emergencyContact,
    updateEmergencyContact,
    clearEmergencyContact,
    confirmActionSpoken,
    speak,
    cue,
  } = useAccessibility();

  const [editing, setEditing] = useState(!emergencyContact.phone);
  const [name, setName] = useState(emergencyContact.name);
  const [phone, setPhone] = useState(emergencyContact.phone);
  const [relationship, setRelationship] = useState(emergencyContact.relationship);
  const [defaultMessage, setDefaultMessage] = useState(emergencyContact.defaultMessage);
  const [locating, setLocating] = useState(false);
  const [shareStatus, setShareStatus] = useState('');
  const [lastShareText, setLastShareText] = useState('');
  const [copied, setCopied] = useState(false);

  const hasContact = Boolean(emergencyContact.name.trim() && emergencyContact.phone.trim());
  const cleanPhone = sanitizePhoneHref(emergencyContact.phone);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      speak('Please enter both a contact name and phone number.', { force: true });
      return;
    }
    updateEmergencyContact({
      name: name.trim().slice(0, 80),
      phone: phone.trim().slice(0, 30),
      relationship: relationship.trim().slice(0, 40),
      defaultMessage:
        defaultMessage.trim().slice(0, 260) ||
        'Hi, I am using DRISHTI AI and wanted to share my current location with you.',
    });
    setEditing(false);
    cue('success');
    confirmActionSpoken(`Saved ${name.trim()} as your trusted emergency contact on this device.`);
  };

  const handleShareLocation = () => {
    setShareStatus('');
    if (!navigator.geolocation) {
      setShareStatus('Location services are not available in this browser.');
      speak('Location services are not available in this browser.', { force: true });
      return;
    }
    setLocating(true);
    speak('Getting your current GPS location to share.', { force: true, priority: 'normal' });
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        const mapsUrl = `https://maps.google.com/?q=${lat},${lng}`;
        const msg = `${emergencyContact.defaultMessage} Location: ${mapsUrl}`;
        setLastShareText(msg);
        setLocating(false);
        cue('success');

        if (navigator.share) {
          try {
            await navigator.share({
              title: 'My Current Location — DRISHTI AI',
              text: msg,
            });
            setShareStatus('Location shared successfully.');
            speak('Location shared.', { force: true });
            return;
          } catch {
            // User cancelled native share sheet; keep copy/SMS options visible
          }
        }

        try {
          await navigator.clipboard.writeText(msg);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 2500);
          setShareStatus('Location link copied and ready to send by text message.');
          speak('Location link ready and copied to clipboard. Tap Text Contact to send.', {
            force: true,
          });
        } catch {
          setShareStatus('Location ready. Use Text Contact or Copy Message below.');
          speak('Location ready. Use Text Contact below to send your coordinates.', {
            force: true,
          });
        }
      },
      () => {
        setLocating(false);
        setShareStatus('Could not access GPS location. Please allow location permission and try again.');
        cue('error');
        speak('Could not access your GPS location. Please allow permission in browser settings.', {
          force: true,
        });
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleCopyShare = async () => {
    if (!lastShareText) return;
    try {
      await navigator.clipboard.writeText(lastShareText);
      setCopied(true);
      cue('click');
      speak('Location message copied.', { force: true });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setShareStatus('Could not copy automatically.');
    }
  };

  const smsHref = cleanPhone
    ? `sms:${cleanPhone}?body=${encodeURIComponent(
        lastShareText || emergencyContact.defaultMessage
      )}`
    : '';

  return (
    <section
      id="emergency-contact-section"
      aria-labelledby="emergency-contact-heading"
      className="rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-[var(--drishti-orange)]">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            <span className="text-xs font-semibold">Saved Locally · No Login Needed</span>
          </div>
          <h2 id="emergency-contact-heading" className="mt-1 text-xl font-bold text-[var(--drishti-text)]">
            Trusted Emergency Contact &amp; Location Share
          </h2>
          <p className="mt-1 text-xs text-[var(--drishti-text-muted)]">
            Call or share your live GPS coordinates in one tap with someone you trust.
          </p>
        </div>
        {hasContact && !editing && (
          <button
            type="button"
            onClick={() => {
              setName(emergencyContact.name);
              setPhone(emergencyContact.phone);
              setRelationship(emergencyContact.relationship);
              setDefaultMessage(emergencyContact.defaultMessage);
              setEditing(true);
            }}
            data-explain-name="Edit Emergency Contact"
            data-explain="Update your trusted contact's name, phone number, or default message."
            className="min-h-[40px] rounded-xl border border-[var(--drishti-border)] px-3.5 text-xs font-semibold text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)]"
          >
            Edit Contact
          </button>
        )}
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="mt-5 grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="ec-name" className="block text-xs font-semibold text-[var(--drishti-text)]">
              Contact Name
            </label>
            <input
              id="ec-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Priya Sharma"
              required
              className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] px-3.5 text-sm text-[var(--drishti-text)]"
            />
          </div>
          <div>
            <label htmlFor="ec-phone" className="block text-xs font-semibold text-[var(--drishti-text)]">
              Phone Number
            </label>
            <input
              id="ec-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 555 234 5678"
              required
              className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] px-3.5 text-sm text-[var(--drishti-text)]"
            />
          </div>
          <div>
            <label htmlFor="ec-rel" className="block text-xs font-semibold text-[var(--drishti-text)]">
              Relationship (optional)
            </label>
            <input
              id="ec-rel"
              type="text"
              value={relationship}
              onChange={(e) => setRelationship(e.target.value)}
              placeholder="e.g., Sister, Caregiver, Friend"
              className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] px-3.5 text-sm text-[var(--drishti-text)]"
            />
          </div>
          <div>
            <label htmlFor="ec-msg" className="block text-xs font-semibold text-[var(--drishti-text)]">
              Default Message
            </label>
            <input
              id="ec-msg"
              type="text"
              value={defaultMessage}
              onChange={(e) => setDefaultMessage(e.target.value)}
              className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] px-3.5 text-sm text-[var(--drishti-text)]"
            />
          </div>
          <div className="sm:col-span-2 flex flex-wrap gap-2.5 pt-1">
            <button
              type="submit"
              className="min-h-[46px] rounded-xl bg-[var(--drishti-navy)] px-5 text-sm font-semibold text-white hover:bg-[var(--drishti-navy-soft)]"
            >
              Save Trusted Contact
            </button>
            {hasContact && (
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="min-h-[46px] rounded-xl border border-[var(--drishti-border)] px-4 text-sm font-semibold text-[var(--drishti-text)]"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      ) : (
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--drishti-surface-alt)] p-4">
            <div>
              <p className="text-base font-bold text-[var(--drishti-text)]">
                {emergencyContact.name}
                {emergencyContact.relationship ? (
                  <span className="ml-2 text-xs font-normal text-[var(--drishti-text-muted)]">
                    · {emergencyContact.relationship}
                  </span>
                ) : null}
              </p>
              <p className="text-sm tabular-nums text-[var(--drishti-cyan-text)] font-medium">
                {emergencyContact.phone}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                clearEmergencyContact();
                setName('');
                setPhone('');
                setRelationship('');
                setEditing(true);
                confirmActionSpoken('Removed saved emergency contact from this device.');
              }}
              aria-label="Remove emergency contact"
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[var(--drishti-border)] text-[var(--drishti-text-muted)] hover:text-[var(--drishti-orange)]"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <a
              href={`tel:${cleanPhone}`}
              onClick={() => confirmActionSpoken(`Opening dialer to call ${emergencyContact.name}.`)}
              data-explain-name={`Call ${emergencyContact.name}`}
              data-explain="Opens your phone dialer to call your trusted emergency contact."
              className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-xl bg-[var(--drishti-navy)] px-4 text-sm font-semibold text-white hover:bg-[var(--drishti-navy-soft)] whitespace-nowrap"
            >
              <Phone className="h-4 w-4 text-[#38D9F5]" aria-hidden="true" />
              <span>Call Contact</span>
            </a>

            <button
              type="button"
              disabled={locating}
              onClick={handleShareLocation}
              data-explain-name="Share My Live Location"
              data-explain="Reads your current GPS position and prepares a Google Maps location link to share."
              className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-xl border-2 border-[var(--drishti-navy)] high-contrast:border-[#38D9F5] bg-[var(--drishti-surface)] px-4 text-sm font-bold text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)] disabled:opacity-60 whitespace-nowrap"
            >
              {locating ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <MapPin className="h-4 w-4 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
              )}
              <span>{locating ? 'Locating…' : 'Share Location'}</span>
            </button>

            <a
              href={smsHref}
              onClick={() => confirmActionSpoken(`Opening text message to ${emergencyContact.name}.`)}
              data-explain-name={`Text ${emergencyContact.name}`}
              data-explain="Opens your SMS app with your message and location link pre-filled."
              className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-4 text-sm font-semibold text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)] whitespace-nowrap"
            >
              <MessageSquare className="h-4 w-4 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
              <span>Text Contact</span>
            </a>
          </div>

          {shareStatus && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] px-4 py-3 text-xs text-[var(--drishti-text)]">
              <span className="flex items-center gap-2">
                <Share2 className="h-4 w-4 shrink-0 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
                <span>{shareStatus}</span>
              </span>
              {lastShareText && (
                <button
                  type="button"
                  onClick={() => void handleCopyShare()}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2.5 font-semibold text-[var(--drishti-cyan-text)] hover:bg-[var(--drishti-surface-alt)]"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy Link'}</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
