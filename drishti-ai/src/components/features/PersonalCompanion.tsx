import { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  FileText,
  Sparkles,
  Trash2,
  UserCheck,
  Volume2,
} from 'lucide-react';
import { AppHeader } from '../AppHeader';
import { useAccessibility } from '../../context/AccessibilityContext';
import type { CompanionProfile } from '../../types/drishti';
import {
  DEFAULT_COMPANION_PROFILE,
  deleteCompanionProfile,
  loadCompanionProfile,
  saveCompanionProfile,
} from '../../utils/storage';

const LANGUAGES = ['English', 'Telugu', 'Hindi', 'Tamil', 'Spanish', 'French', 'German', 'Arabic', 'Japanese', 'Portuguese'];

export function PersonalCompanion() {
  const { prefs, updatePrefs, speak, confirmActionSpoken, navigate, cue } = useAccessibility();

  const [profile, setProfile] = useState<CompanionProfile>(loadCompanionProfile);
  const [savedNotice, setSavedNotice] = useState('');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: CompanionProfile = {
      ...profile,
      displayName: profile.displayName.trim(),
      savedNotes: profile.savedNotes.trim(),
      approved: true,
    };
    setProfile(updated);
    saveCompanionProfile(updated);
    setSavedNotice('Your approved preferences are saved locally on this device.');
    cue('success');
    const greet = updated.displayName ? `Thanks ${updated.displayName}. ` : '';
    confirmActionSpoken(
      `${greet}Your personal AI companion preferences are saved with ${updated.detailLevel} descriptions in ${prefs.preferredLang}.`
    );
  };

  const handleDelete = () => {
    deleteCompanionProfile();
    setProfile(DEFAULT_COMPANION_PROFILE);
    setSavedNotice('Saved personal companion profile deleted from this device.');
    cue('click');
    confirmActionSpoken('All personal companion profile preferences have been deleted.');
  };

  const suggestions = [
    {
      title: `Read a document in ${prefs.preferredLang}`,
      body: 'Matches your preferred spoken language.',
      icon: FileText,
      action: () => navigate('read'),
    },
    {
      title:
        profile.detailLevel === 'concise'
          ? 'Quick Live Camera Scan'
          : 'Detailed Spatial Room Walkthrough',
      body: `Tailored to your ${profile.detailLevel} description preference.`,
      icon: Eye,
      action: () => navigate('vision'),
    },
    {
      title: 'Speak in Telugu, Hindi, or English',
      body: 'Open Live Language Translator for instant spoken output.',
      icon: Sparkles,
      action: () => navigate('translator'),
    },
  ];

  return (
    <div className="min-h-screen bg-[var(--drishti-bg)] text-[var(--drishti-text)] pb-16">
      <AppHeader title="Personal AI Companion" />

      <main id="main-content" tabIndex={-1} className="mx-auto max-w-5xl px-4 sm:px-6 py-8 outline-none space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[var(--drishti-cyan-text)]">
              Saved Privately on This Device
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight">
              {profile.displayName
                ? `Welcome back, ${profile.displayName}.`
                : 'Personalize how DRISHTI AI assists you.'}
            </h1>
          </div>
          <button
            type="button"
            onClick={() =>
              speak(
                `${profile.displayName ? `Hello ${profile.displayName}. ` : ''}Your current language is ${prefs.preferredLang}, speech speed is ${prefs.speechRate.toFixed(1)} times, description style is ${profile.detailLevel}, and Touch-to-Explain is ${prefs.touchToExplain ? 'on' : 'off'}.`,
                { force: true }
              )
            }
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-4 text-xs font-semibold hover:bg-[var(--drishti-surface-alt)]"
          >
            <Volume2 className="h-4 w-4 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
            <span>Read My Preferences</span>
          </button>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSave}
            className="lg:col-span-7 rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] p-6 space-y-5"
          >
            <div className="flex items-center gap-2 text-lg font-bold">
              <UserCheck className="h-5 w-5 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
              <h2>Approved Preferences</h2>
            </div>

            <div>
              <label htmlFor="comp-name" className="block text-sm font-semibold">
                Preferred Name (optional)
              </label>
              <input
                id="comp-name"
                type="text"
                value={profile.displayName}
                onChange={(e) => setProfile({ ...profile, displayName: e.target.value })}
                placeholder="e.g., Arjun or Meera"
                className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] px-4 text-sm"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="comp-lang" className="block text-sm font-semibold">
                  Preferred Language
                </label>
                <select
                  id="comp-lang"
                  value={prefs.preferredLang}
                  onChange={(e) => updatePrefs({ preferredLang: e.target.value })}
                  className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] px-3.5 text-sm"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="comp-detail" className="block text-sm font-semibold">
                  Description Detail
                </label>
                <select
                  id="comp-detail"
                  value={profile.detailLevel}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      detailLevel: e.target.value === 'concise' ? 'concise' : 'detailed',
                    })
                  }
                  className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] px-3.5 text-sm"
                >
                  <option value="detailed">Detailed Spatial Walkthrough</option>
                  <option value="concise">Short &amp; Concise</option>
                </select>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-sm font-semibold">
                <label htmlFor="comp-rate">Preferred Voice Speed</label>
                <span className="tabular-nums text-[var(--drishti-cyan-text)]">
                  {prefs.speechRate.toFixed(1)}x
                </span>
              </div>
              <input
                id="comp-rate"
                type="range"
                min={0.7}
                max={1.6}
                step={0.1}
                value={prefs.speechRate}
                onChange={(e) => updatePrefs({ speechRate: Number(e.target.value) })}
                className="mt-2 h-3 w-full cursor-pointer accent-[#0b6e8a]"
              />
            </div>

            <div>
              <label htmlFor="comp-tone" className="block text-sm font-semibold">
                Assistant Speaking Tone
              </label>
              <select
                id="comp-tone"
                value={profile.tone}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    tone:
                      e.target.value === 'direct' || e.target.value === 'encouraging'
                        ? e.target.value
                        : 'warm',
                  })
                }
                className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] px-3.5 text-sm"
              >
                <option value="warm">Calm &amp; Warm</option>
                <option value="direct">Direct &amp; Minimal</option>
                <option value="encouraging">Encouraging Guide</option>
              </select>
            </div>

            <div>
              <label htmlFor="comp-notes" className="block text-sm font-semibold">
                Personal Notes (e.g., preferred cue directions)
              </label>
              <textarea
                id="comp-notes"
                rows={3}
                value={profile.savedNotes}
                onChange={(e) => setProfile({ ...profile, savedNotes: e.target.value })}
                placeholder="e.g., Prefer clock-face directions and allergen reminders."
                className="mt-1.5 w-full rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] p-3.5 text-sm"
              />
            </div>

            {savedNotice && (
              <p className="flex items-center gap-2 text-xs font-semibold text-[var(--drishti-cyan-text)]">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{savedNotice}</span>
              </p>
            )}

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="submit"
                className="min-h-[48px] rounded-xl bg-[var(--drishti-navy)] px-6 text-sm font-semibold text-white hover:bg-[var(--drishti-navy-soft)]"
              >
                Approve &amp; Save Preferences
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[var(--drishti-orange-border)] px-4 text-sm font-semibold text-[var(--drishti-orange)] hover:bg-[var(--drishti-orange-bg)]"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Delete Profile</span>
              </button>
            </div>
          </form>

          <section className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] p-6 space-y-3">
              <h2 className="text-lg font-bold">Personalized Suggestions</h2>
              <p className="text-xs text-[var(--drishti-text-muted)]">
                Based on your approved settings on this device.
              </p>
              <div className="space-y-2.5 pt-2">
                {suggestions.map((s) => {
                  const Icon = s.icon;
                  return (
                    <button
                      key={s.title}
                      type="button"
                      onClick={s.action}
                      className="flex w-full items-start gap-3 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] p-4 text-left hover:border-[#0b6e8a] hover:bg-[var(--drishti-surface-alt)] transition-colors"
                    >
                      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
                      <div>
                        <p className="text-sm font-bold">{s.title}</p>
                        <p className="text-xs text-[var(--drishti-text-muted)]">{s.body}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface-alt)] p-5 text-xs leading-relaxed text-[var(--drishti-text-muted)]">
              <strong className="text-[var(--drishti-text)]">Privacy Control:</strong> All companion
              settings stay strictly inside your browser storage. Nothing is uploaded until you use
              a live AI tool, and you can delete your profile anytime.
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
