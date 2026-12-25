import { useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Camera,
  ChevronRight,
  Compass,
  Volume2,
} from 'lucide-react';
import { AppHeader } from '../AppHeader';
import { useAccessibility } from '../../context/AccessibilityContext';
import { CameraToolBase } from './CameraToolBase';

interface IndoorLocation {
  id: string;
  name: string;
  floor: string;
  nearbyLandmarks: string;
  stepsFromLobby: string[];
}

const INDOOR_LOCATIONS: IndoorLocation[] = [
  {
    id: 'reception',
    name: 'Reception Desk',
    floor: 'Ground Floor',
    nearbyLandmarks: 'Tactile floor strip straight ahead, automatic glass doors behind you.',
    stepsFromLobby: [
      'Walk straight ahead along the central tactile path for about 8 meters.',
      'The Reception Desk is directly in front of you at waist height.',
    ],
  },
  {
    id: 'lifts',
    name: 'Main Lifts (A & B)',
    floor: 'Ground Floor',
    nearbyLandmarks: 'Braille directory board on the left wall, seating area to your right.',
    stepsFromLobby: [
      'Pass Reception Desk keeping it on your left.',
      'Turn right and walk 6 meters along the corridor.',
      'Lift A is on your left and Lift B is on your right. Tactile call buttons sit at hip height on the center pillar.',
    ],
  },
  {
    id: 'restrooms',
    name: 'Accessible Restroom',
    floor: 'Ground Floor',
    nearbyLandmarks: 'Drinking fountain next to the entrance, quiet corridor.',
    stepsFromLobby: [
      'From the Reception Desk, turn left toward the West Corridor.',
      'Walk forward about 10 meters past Room 101.',
      'The Accessible Restroom door is on your right with a raised Braille plate beside the handle.',
    ],
  },
  {
    id: 'room-102',
    name: 'Conference Room 102',
    floor: 'Ground Floor',
    nearbyLandmarks: 'Digital room schedule display outside, double wooden doors.',
    stepsFromLobby: [
      'Head left from Reception Desk down the West Corridor.',
      'Continue 14 meters past the restrooms.',
      'Room 102 double doors are on your left.',
    ],
  },
  {
    id: 'auditorium',
    name: 'Main Auditorium',
    floor: 'First Floor',
    nearbyLandmarks: 'Lift lobby chime, wide double entrance doors.',
    stepsFromLobby: [
      'Take Lift A or Lift B to Floor 1.',
      'Exit the lift and turn left onto the main landing.',
      'Walk straight 5 meters; the Main Auditorium entrance is directly ahead.',
    ],
  },
  {
    id: 'help-desk',
    name: 'Pharmacy / First Aid Desk',
    floor: 'Ground Floor',
    nearbyLandmarks: 'Near the East Wing exit ramp.',
    stepsFromLobby: [
      'From Reception Desk, turn right and walk 12 meters past the lifts.',
      'The First Aid and Pharmacy Desk is on the right corner before the exit ramp.',
    ],
  },
];

export function IndoorNavigation() {
  const { speak, confirmActionSpoken, cue } = useAccessibility();
  const [tab, setTab] = useState<'map' | 'scan'>('map');
  const [currentLocId, setCurrentLocId] = useState('reception');
  const [destinationId, setDestinationId] = useState('lifts');
  const [stepIdx, setStepIdx] = useState(0);

  if (tab === 'scan') {
    return (
      <div>
        <div className="bg-[var(--drishti-surface)] border-b border-[var(--drishti-border)] px-4 py-2 flex justify-center">
          <button
            type="button"
            onClick={() => setTab('map')}
            className="min-h-[40px] rounded-xl border border-[var(--drishti-border)] px-4 text-xs font-semibold text-[var(--drishti-cyan-text)] hover:bg-[var(--drishti-surface-alt)]"
          >
            Back to Indoor Floor Guide
          </button>
        </div>
        <CameraToolBase
          mode="indoor"
          title="Indoor Sign & Landmark Scan"
          subtitle="Point at room plates, lift buttons, or corridor signs."
          actionLabel="Identify Indoor Landmark"
          demoSample={{
            label: 'Preview Sample Sign Reading',
            result: {
              headline: 'Lift Lobby & Restrooms Sign',
              spokenSummary:
                'Directly ahead is a wall directory sign. Lifts A and B are to your right, Accessible Restrooms are 10 meters to your left, and the exit is behind you.',
              details: [
                'Right arrow: Lifts A & B (Floors 1–4)',
                'Left arrow: Accessible Restroom · 10 m',
                'Straight ahead: Conference Room 102',
              ],
              confidence: 'high',
              found: true,
              uncertaintyNote: '',
              warnings: [],
            },
          }}
        />
      </div>
    );
  }

  const currentLoc = INDOOR_LOCATIONS.find((l) => l.id === currentLocId) || INDOOR_LOCATIONS[0];
  const destLoc = INDOOR_LOCATIONS.find((l) => l.id === destinationId) || INDOOR_LOCATIONS[1];

  const directions: string[] =
    currentLoc.id === destLoc.id
      ? [`You are already at ${destLoc.name} on the ${destLoc.floor}.`]
      : [
          `Starting from ${currentLoc.name} (${currentLoc.floor}). Nearby: ${currentLoc.nearbyLandmarks}`,
          ...(currentLoc.id !== 'reception'
            ? [`Return carefully toward the central Reception Desk on the Ground Floor.`]
            : []),
          ...destLoc.stepsFromLobby,
          `Destination reached: ${destLoc.name} (${destLoc.floor}).`,
        ];

  const safeIdx = Math.min(stepIdx, directions.length - 1);

  const speakDirections = () => {
    setStepIdx(0);
    cue('success');
    speak(directions.join(' '), { force: true });
  };

  return (
    <div className="min-h-screen bg-[var(--drishti-bg)] text-[var(--drishti-text)] pb-16">
      <AppHeader title="Indoor Navigation" />

      <main id="main-content" tabIndex={-1} className="mx-auto max-w-6xl px-4 sm:px-6 py-8 outline-none space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[var(--drishti-cyan-text)]">
              Sample Mapped Building · Ground &amp; First Floor
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight">
              Find rooms, lifts, reception, and restrooms.
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setTab('scan')}
            data-explain-name="Scan Indoor Sign with Camera"
            data-explain="Opens your camera to read room numbers, elevator panels, and directional indoor signs."
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[var(--drishti-navy)] px-5 text-sm font-semibold text-white hover:bg-[var(--drishti-navy-soft)] whitespace-nowrap"
          >
            <Camera className="h-4 w-4 text-[#38D9F5]" aria-hidden="true" />
            <span>Scan Indoor Sign</span>
          </button>
        </div>

        <div
          role="note"
          className="flex items-start gap-3 rounded-2xl border border-[var(--drishti-orange-border)] bg-[var(--drishti-orange-bg)] p-4 text-xs sm:text-sm text-[var(--drishti-orange)]"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <p className="leading-relaxed">
            <strong>Indoor Map Notice:</strong> Browser apps cannot read indoor Bluetooth beacons or
            ultra-wideband tags directly. This directory uses a sample mapped building floor plan
            alongside live camera sign scanning—always rely on your white cane or guide dog while
            walking.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <section className="lg:col-span-5 rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] p-6 space-y-5">
            <div>
              <label htmlFor="indoor-from" className="block text-sm font-bold">
                Current Area
              </label>
              <select
                id="indoor-from"
                value={currentLocId}
                onChange={(e) => {
                  setCurrentLocId(e.target.value);
                  setStepIdx(0);
                }}
                className="mt-2 min-h-[48px] w-full rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] px-4 text-sm"
              >
                {INDOOR_LOCATIONS.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name} · {loc.floor}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="indoor-to" className="block text-sm font-bold">
                Where Do You Want to Go?
              </label>
              <select
                id="indoor-to"
                value={destinationId}
                onChange={(e) => {
                  setDestinationId(e.target.value);
                  setStepIdx(0);
                }}
                className="mt-2 min-h-[48px] w-full rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] px-4 text-sm"
              >
                {INDOOR_LOCATIONS.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name} · {loc.floor}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={speakDirections}
              data-explain-name="Speak Full Indoor Directions"
              data-explain="Reads step-by-step walking directions and nearby landmarks between your selected indoor areas."
              className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--drishti-navy)] px-5 text-sm font-semibold text-white hover:bg-[var(--drishti-navy-soft)]"
            >
              <Volume2 className="h-5 w-5 text-[#38D9F5]" aria-hidden="true" />
              <span>Speak Indoor Directions</span>
            </button>

            <div className="rounded-xl bg-[var(--drishti-surface-alt)] p-4 text-xs leading-relaxed">
              <p className="font-bold text-[var(--drishti-text)] flex items-center gap-1.5">
                <Compass className="h-4 w-4 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
                <span>Nearby Landmarks at {currentLoc.name}</span>
              </p>
              <p className="mt-1.5 text-[var(--drishti-text-muted)]">{currentLoc.nearbyLandmarks}</p>
            </div>
          </section>

          <section className="lg:col-span-7 rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] p-6 space-y-5">
            <div className="flex items-center justify-between gap-2 border-b border-[var(--drishti-border)] pb-4">
              <div className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
                <h2 className="text-xl font-bold">
                  {currentLoc.name} → {destLoc.name}
                </h2>
              </div>
              <span className="text-xs font-semibold text-[var(--drishti-cyan-text)]">
                Step {safeIdx + 1} of {directions.length}
              </span>
            </div>

            <div className="rounded-xl bg-[#101B35] p-5 text-white">
              <p className="text-xs font-semibold text-[#38D9F5]">Active Instruction</p>
              <p className="mt-2 text-base font-semibold leading-relaxed">{directions[safeIdx]}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={safeIdx === 0}
                  onClick={() => {
                    const prev = Math.max(0, safeIdx - 1);
                    setStepIdx(prev);
                    speak(directions[prev], { force: true });
                  }}
                  className="min-h-[42px] rounded-lg border border-white/25 px-4 text-xs font-semibold text-white disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => speak(directions[safeIdx], { force: true })}
                  className="min-h-[42px] rounded-lg bg-[#38D9F5] px-4 text-xs font-bold text-[#101B35]"
                >
                  Repeat Step
                </button>
                <button
                  type="button"
                  disabled={safeIdx >= directions.length - 1}
                  onClick={() => {
                    const next = Math.min(directions.length - 1, safeIdx + 1);
                    setStepIdx(next);
                    speak(directions[next], { force: true });
                  }}
                  className="inline-flex min-h-[42px] items-center gap-1 rounded-lg bg-white px-4 text-xs font-bold text-[#101B35] disabled:opacity-40"
                >
                  <span>Next Step</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <ol className="space-y-2">
              {directions.map((step, i) => (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => {
                      setStepIdx(i);
                      confirmActionSpoken(step);
                    }}
                    className={`w-full rounded-xl border px-4 py-3 text-left text-sm transition-colors ${
                      i === safeIdx
                        ? 'border-[var(--drishti-navy)] bg-[var(--drishti-surface-alt)] font-semibold'
                        : 'border-[var(--drishti-border)] text-[var(--drishti-text-muted)] hover:bg-[var(--drishti-surface-alt)]'
                    }`}
                  >
                    {i + 1}. {step}
                  </button>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </main>
    </div>
  );
}
