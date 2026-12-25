/// <reference types="google.maps" />
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Compass,
  Loader2,
  LocateFixed,
  Mic,
  MicOff,
  Navigation,
  Search,
  Volume2,
  Hospital,
  Pill,
  Bus,
  Coffee,
} from 'lucide-react';
import { AppHeader } from '../AppHeader';
import { useAccessibility } from '../../context/AccessibilityContext';
import { DEMO_ROUTE_STEPS, DEMO_ROUTE_TITLE } from '../../data/demoData';
import type { RouteStepItem } from '../../types/drishti';
import {
  createSpeechRecognition,
  formatDistance,
  formatDuration,
  isSpeechRecognitionSupported,
  langLabelToBcp47,
  type SpeechRecognitionLike,
} from '../../utils/speech';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() || '';
const DEFAULT_CENTER = { lat: 37.7749, lng: -122.4194 };

type TravelModeOption = 'WALKING' | 'TRANSIT' | 'DRIVING';

interface RouteSummaryState {
  distanceMeters: number;
  durationSeconds: number;
  steps: RouteStepItem[];
  source: 'live' | 'demo';
  title: string;
}

interface NearbyPlaceItem {
  id: string;
  name: string;
  address: string;
  location: google.maps.LatLngLiteral;
  distanceMeters: number;
}

const NEARBY_CATEGORIES = [
  { id: 'hospital', label: 'Hospital', icon: Hospital, primaryType: 'hospital' },
  { id: 'pharmacy', label: 'Pharmacy', icon: Pill, primaryType: 'pharmacy' },
  { id: 'bus_station', label: 'Bus Stop', icon: Bus, primaryType: 'bus_stop' },
  { id: 'cafe', label: 'Cafe', icon: Coffee, primaryType: 'cafe' },
] as const;

function haversineMeters(a: google.maps.LatLngLiteral, b: google.maps.LatLngLiteral): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.asin(Math.sqrt(h));
}

type ComputeRoutesPromise = ReturnType<typeof google.maps.routes.Route.computeRoutes>;

function serializeEndpoint(val: google.maps.LatLngLiteral | string | null): string {
  if (!val) return '';
  if (typeof val === 'string') return val.trim();
  return `${val.lat.toFixed(5)},${val.lng.toFixed(5)}`;
}

/**
 * Renders the modern Google Maps Routes API polyline & viewport fitting inside <GoogleMap>.
 * Uses primitive request keys, inFlightRef, and lastFetchedKeyRef to prevent duplicate calls.
 */
function RouteLayer({
  origin,
  destination,
  travelMode,
  onResult,
  onError,
  onLoading,
}: {
  origin: google.maps.LatLngLiteral | null;
  destination: google.maps.LatLngLiteral | string | null;
  travelMode: TravelModeOption;
  onResult: (summary: RouteSummaryState) => void;
  onError: (message: string) => void;
  onLoading: (loading: boolean) => void;
}) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ key: string; promise: ComputeRoutesPromise } | null>(null);

  const originRef = useRef(origin);
  const destinationRef = useRef(destination);
  const onResultRef = useRef(onResult);
  const onErrorRef = useRef(onError);
  const onLoadingRef = useRef(onLoading);

  useEffect(() => {
    originRef.current = origin;
    destinationRef.current = destination;
    onResultRef.current = onResult;
    onErrorRef.current = onError;
    onLoadingRef.current = onLoading;
  });

  const originKey = serializeEndpoint(origin);
  const destinationKey = serializeEndpoint(destination);

  useEffect(() => {
    if (!originKey || !destinationKey) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;
      inFlightRef.current = null;
      onLoadingRef.current(false);
      return;
    }

    if (!routesLib || !map) {
      return;
    }

    const requestKey = `${originKey}->${destinationKey}:${travelMode}`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    let activePromise: ComputeRoutesPromise;

    if (inFlightRef.current?.key === requestKey) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;

      const request: google.maps.routes.ComputeRoutesRequest = {
        origin: originRef.current!,
        destination: destinationRef.current!,
        travelMode: travelMode as google.maps.TravelModeString,
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport', 'legs'],
      };

      activePromise = routesLib.Route.computeRoutes(request);
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    onLoadingRef.current(true);
    onErrorRef.current('');

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        onLoadingRef.current(false);

        if (!routes || routes.length === 0) {
          onErrorRef.current('No route was found to that destination. Try a closer landmark or address.');
          return;
        }

        const primaryRoute = routes[0];
        const newPolylines = primaryRoute.createPolylines();
        newPolylines.forEach((polyline: google.maps.Polyline) => {
          polyline.setOptions({
            strokeColor: '#0b6e8a',
            strokeWeight: 6,
            strokeOpacity: 0.92,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, 60);
        }

        const parsedSteps: RouteStepItem[] = [];
        const rawLegs = (primaryRoute as unknown as { legs?: Array<{ steps?: Array<Record<string, unknown>> }> }).legs || [];
        for (const leg of rawLegs) {
          for (const step of leg.steps || []) {
            const inst = String(
              (step.instructions as string) ||
                (step.navigationInstruction as { instructions?: string } | undefined)?.instructions ||
                'Continue forward'
            )
              .replace(/<[^>]+>/g, ' ')
              .replace(/\s+/g, ' ')
              .trim();
            const dist = Number(step.distanceMeters ?? 0);
            const durMs = Number(step.staticDurationMillis ?? 0);
            const maneuver = String(
              step.maneuver ||
                (step.navigationInstruction as { maneuver?: string } | undefined)?.maneuver ||
                ''
            );
            parsedSteps.push({
              instruction: inst || 'Continue along path',
              distanceMeters: dist,
              durationSeconds: durMs ? Math.round(durMs / 1000) : Math.max(10, Math.round(dist / 1.3)),
              maneuver,
            });
          }
        }

        onResultRef.current({
          distanceMeters: primaryRoute.distanceMeters ?? 0,
          durationSeconds: Math.round((primaryRoute.durationMillis ?? 0) / 1000),
          steps:
            parsedSteps.length > 0
              ? parsedSteps
              : [
                  {
                    instruction: `Follow the highlighted ${travelMode.toLowerCase()} route toward your destination.`,
                    distanceMeters: primaryRoute.distanceMeters ?? 0,
                    durationSeconds: Math.round((primaryRoute.durationMillis ?? 0) / 1000),
                  },
                ],
          source: 'live',
          title:
            typeof destinationRef.current === 'string'
              ? destinationRef.current
              : 'Selected Destination',
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        onLoadingRef.current(false);

        const rawMsg = err instanceof Error ? err.message : String(err);
        if (rawMsg.includes('RESOURCE_EXHAUSTED') || rawMsg.includes('429') || rawMsg.includes('OVER_QUERY_LIMIT')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          onErrorRef.current('Google Maps Platform quota reached. Try again later or use Demo Walkthrough.');
        } else {
          onErrorRef.current(
            'Unable to compute live route right now. Check destination spelling or try the labelled Demo Walkthrough.'
          );
        }
        console.error('Route.computeRoutes failed:', err);
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originKey, destinationKey, travelMode]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
}

/**
 * Places (New) Autocomplete input using AutocompleteSuggestion + AutocompleteSessionToken.
 */
function PlacesSearchField({
  value,
  onChange,
  onPlaceChosen,
  userLocation,
  onVoiceToggle,
  listening,
  onSubmit,
}: {
  value: string;
  onChange: (val: string) => void;
  onPlaceChosen: (label: string, coords: google.maps.LatLngLiteral | null) => void;
  userLocation: google.maps.LatLngLiteral | null;
  onVoiceToggle: () => void;
  listening: boolean;
  onSubmit: () => void;
}) {
  const placesLib = useMapsLibrary('places');
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const lastKeyRef = useRef<string | null>(null);
  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [open, setOpen] = useState(false);

  const originLat = userLocation?.lat ?? null;
  const originLng = userLocation?.lng ?? null;

  useEffect(() => {
    if (!placesLib) return;
    const trimmed = value.trim();
    if (trimmed.length < 3) {
      setSuggestions([]);
      setOpen(false);
      lastKeyRef.current = null;
      return;
    }

    const reqKey = `${trimmed}|${originLat ?? ''},${originLng ?? ''}`;
    if (lastKeyRef.current === reqKey) return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      lastKeyRef.current = reqKey;

      const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
      if (!sessionTokenRef.current) {
        sessionTokenRef.current = new AutocompleteSessionToken();
      }

      const request: google.maps.places.AutocompleteRequest = {
        input: trimmed,
        sessionToken: sessionTokenRef.current,
        ...(originLat != null && originLng != null
          ? { locationBias: { center: { lat: originLat, lng: originLng }, radius: 10000 } }
          : {}),
      };

      AutocompleteSuggestion.fetchAutocompleteSuggestions(request)
        .then((res) => {
          if (cancelled) return;
          setSuggestions(res.suggestions.slice(0, 5));
          setOpen(res.suggestions.length > 0);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          const msg = err instanceof Error ? err.message : String(err);
          if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
          setSuggestions([]);
          setOpen(false);
        });
    }, 320);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [placesLib, value, originLat, originLng]);

  const handleSelect = async (suggestion: google.maps.places.AutocompleteSuggestion) => {
    const pred = suggestion.placePrediction;
    if (!pred) return;
    const text = pred.text.text;
    setOpen(false);
    setSuggestions([]);
    onChange(text);
    try {
      const place = pred.toPlace();
      await place.fetchFields({ fields: ['location', 'displayName', 'formattedAddress'] });
      sessionTokenRef.current = null;
      const loc = place.location;
      onPlaceChosen(
        place.displayName || text,
        loc ? { lat: loc.lat(), lng: loc.lng() } : null
      );
    } catch {
      sessionTokenRef.current = null;
      onPlaceChosen(text, null);
    }
  };

  return (
    <div className="relative">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setOpen(false);
          onSubmit();
        }}
        className="flex gap-2"
      >
        <button
          type="button"
          onClick={onVoiceToggle}
          aria-label={listening ? 'Stop voice destination input' : 'Speak destination'}
          className={`flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-xl border transition-colors ${
            listening
              ? 'border-[#0b6e8a] bg-[#0b6e8a] text-white'
              : 'border-[var(--drishti-border)] bg-[var(--drishti-surface-alt)] text-[var(--drishti-text)]'
          }`}
        >
          {listening ? <MicOff className="h-5 w-5" aria-hidden="true" /> : <Mic className="h-5 w-5" aria-hidden="true" />}
        </button>

        <div className="relative flex-1">
          <label htmlFor="nav-destination-input" className="sr-only">
            Enter destination address or place
          </label>
          <input
            id="nav-destination-input"
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={listening ? 'Listening for destination…' : 'Search hospital, library, address…'}
            autoComplete="off"
            className="min-h-[48px] w-full rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] px-4 text-sm text-[var(--drishti-text)] placeholder:text-[var(--drishti-text-muted)]"
          />
        </div>

        <button
          type="submit"
          aria-label="Find route"
          className="flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-xl bg-[var(--drishti-navy)] px-4 text-white hover:bg-[var(--drishti-navy-soft)]"
        >
          <Search className="h-5 w-5" aria-hidden="true" />
        </button>
      </form>

      {open && suggestions.length > 0 && (
        <ul
          role="listbox"
          aria-label="Destination suggestions"
          className="absolute z-20 mt-2 w-full overflow-hidden rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] shadow-xl"
        >
          {suggestions.map((sug) => {
            const pred = sug.placePrediction;
            if (!pred) return null;
            return (
              <li key={pred.placeId || pred.text.text}>
                <button
                  type="button"
                  role="option"
                  aria-selected={false}
                  onClick={() => void handleSelect(sug)}
                  className="w-full min-h-[46px] border-b border-[var(--drishti-border)] last:border-0 px-4 py-2.5 text-left text-sm text-[var(--drishti-text)] hover:bg-[var(--drishti-surface-alt)]"
                >
                  {pred.text.text}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/**
 * Places (New) Nearby Search helper using Place.searchNearby inside <APIProvider>.
 */
function NearbyPlacesHelper({
  originCoords,
  categoryType,
  requestNonce,
  onResults,
  onLoading,
  onError,
}: {
  originCoords: google.maps.LatLngLiteral | null;
  categoryType: string | null;
  requestNonce: number;
  onResults: (items: NearbyPlaceItem[], categoryType: string) => void;
  onLoading: (loading: boolean) => void;
  onError: (msg: string) => void;
}) {
  const placesLib = useMapsLibrary('places');
  const lastNonceRef = useRef<number>(0);

  useEffect(() => {
    if (!categoryType || !requestNonce || requestNonce === lastNonceRef.current) return;
    if (!originCoords || !placesLib) return;

    lastNonceRef.current = requestNonce;
    let cancelled = false;
    onLoading(true);
    onError('');

    const req = {
      fields: ['id', 'displayName', 'location', 'formattedAddress'],
      locationRestriction: { center: originCoords, radius: 3000 },
      includedPrimaryTypes: [categoryType],
      maxResultCount: 5,
    };

    (
      placesLib.Place as unknown as {
        searchNearby: (r: typeof req) => Promise<{
          places?: Array<{
            id?: string;
            displayName?: string;
            formattedAddress?: string;
            location?: google.maps.LatLng;
          }>;
        }>;
      }
    )
      .searchNearby(req)
      .then((res) => {
        if (cancelled) return;
        const mapped: NearbyPlaceItem[] = (res.places || [])
          .filter((p) => p.location && p.displayName)
          .map((p, i) => {
            const loc = { lat: p.location!.lat(), lng: p.location!.lng() };
            return {
              id: p.id || `${categoryType}-${i}`,
              name: String(p.displayName || 'Nearby Place'),
              address: String(p.formattedAddress || ''),
              location: loc,
              distanceMeters: haversineMeters(originCoords, loc),
            };
          })
          .sort((a, b) => a.distanceMeters - b.distanceMeters);
        onLoading(false);
        onResults(mapped, categoryType);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        onLoading(false);
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          onError('Google Maps Platform quota reached. Try again later or use Demo Walkthrough.');
        } else {
          onError('Could not search nearby places right now. Try entering a place name above.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [categoryType, onError, onLoading, onResults, originCoords, placesLib, requestNonce]);

  return null;
}

export function SmartNavigation() {
  const { prefs, speak, confirmActionSpoken, cue, pendingNavQuery, setPendingNavQuery } =
    useAccessibility();

  const [query, setQuery] = useState('');
  const [originCoords, setOriginCoords] = useState<google.maps.LatLngLiteral | null>(null);
  const [gpsStatus, setGpsStatus] = useState<string>('');
  const [locating, setLocating] = useState(false);
  const [destinationTarget, setDestinationTarget] = useState<google.maps.LatLngLiteral | string | null>(null);
  const [destMarkerCoords, setDestMarkerCoords] = useState<google.maps.LatLngLiteral | null>(null);
  const [travelMode, setTravelMode] = useState<TravelModeOption>('WALKING');
  const [routeSummary, setRouteSummary] = useState<RouteSummaryState | null>(null);
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [routing, setRouting] = useState(false);
  const [error, setError] = useState('');
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const [nearbyCategory, setNearbyCategory] = useState<string | null>(null);
  const [nearbyLabel, setNearbyLabel] = useState('');
  const [nearbyNonce, setNearbyNonce] = useState(0);
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [nearbyPlaces, setNearbyPlaces] = useState<NearbyPlaceItem[]>([]);

  // Pick up pending destination from Global Voice Assistant ("Navigate to nearest hospital")
  useEffect(() => {
    if (pendingNavQuery) {
      setQuery(pendingNavQuery);
      setPendingNavQuery('');
      speak(`Destination set to ${pendingNavQuery}. Press Use My Location to compute a route from your GPS position.`, {
        force: true,
      });
    }
  }, [pendingNavQuery, setPendingNavQuery, speak]);

  const requestGpsLocation = useCallback(() => {
    setError('');
    if (!navigator.geolocation) {
      setGpsStatus('Geolocation is not supported in this browser.');
      return;
    }
    setLocating(true);
    setGpsStatus('Requesting your current location…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setOriginCoords(coords);
        setLocating(false);
        setGpsStatus(`Location acquired (±${Math.round(pos.coords.accuracy)} m).`);
        cue('success');
        speak('Current location found. Enter or speak a destination to get directions.', {
          force: true,
        });
      },
      (err) => {
        setLocating(false);
        const msg =
          err.code === err.PERMISSION_DENIED
            ? 'Location permission denied. Enable location access in browser settings or try the Sample Demo Walkthrough.'
            : 'Could not determine your GPS position right now.';
        setGpsStatus(msg);
        cue('error');
        speak(msg, { force: true });
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, [cue, speak]);

  const startDemoWalkthrough = () => {
    setError('');
    setRouteSummary({
      distanceMeters: DEMO_ROUTE_STEPS.reduce((acc, s) => acc + s.distanceMeters, 0),
      durationSeconds: DEMO_ROUTE_STEPS.reduce((acc, s) => acc + s.durationSeconds, 0),
      steps: DEMO_ROUTE_STEPS,
      source: 'demo',
      title: DEMO_ROUTE_TITLE,
    });
    setCurrentStepIdx(0);
    cue('success');
    speak(
      `Sample demo walkthrough started. Step 1 of ${DEMO_ROUTE_STEPS.length}: ${DEMO_ROUTE_STEPS[0].instruction}`,
      { force: true }
    );
  };

  const handleComputeSubmit = () => {
    const trimmed = query.trim();
    if (!trimmed) {
      setError('Please enter or speak a destination first.');
      return;
    }
    if (!originCoords) {
      setError('Tap "Use My Location" first so we can calculate directions from where you are.');
      speak('Please tap Use My Location first so I know your starting point.', { force: true });
      return;
    }
    setError('');
    setDestMarkerCoords(null);
    setDestinationTarget(trimmed);
  };

  const handleVoiceDestination = () => {
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }
    if (!isSpeechRecognitionSupported()) {
      setError('Voice input is not supported in this browser. Type your destination instead.');
      return;
    }
    const rec = createSpeechRecognition(langLabelToBcp47(prefs.preferredLang));
    if (!rec) return;
    recognitionRef.current = rec;
    let finalText = '';
    rec.onstart = () => {
      setListening(true);
      cue('start');
    };
    rec.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i += 1) {
        const piece = e.results[i][0]?.transcript || '';
        if (e.results[i].isFinal) finalText += piece;
        else interim += piece;
      }
      setQuery((finalText || interim).trim());
    };
    rec.onerror = () => {
      setListening(false);
    };
    rec.onend = () => {
      setListening(false);
      recognitionRef.current = null;
      if (finalText.trim()) {
        setQuery(finalText.trim());
        if (originCoords) {
          setDestinationTarget(finalText.trim());
        } else {
          speak(`Destination set to ${finalText.trim()}. Tap Use My Location to start routing.`, {
            force: true,
          });
        }
      }
    };
    rec.start();
  };

  const handleNearbyTrigger = (primaryType: string, label: string) => {
    setError('');
    setNearbyLabel(label);
    if (!MAPS_API_KEY) {
      setError('Live nearby search requires Google Maps setup. Try the Sample Spoken Walking Walkthrough below.');
      speak('Live nearby search is unavailable right now. You can try the sample walking walkthrough.', {
        force: true,
      });
      return;
    }
    if (!originCoords) {
      setError(`Tap "Use My Location" first to find the nearest ${label.toLowerCase()} around you.`);
      speak(`Please tap Use My Location first so I can find the nearest ${label.toLowerCase()}.`, {
        force: true,
      });
      return;
    }
    setNearbyCategory(primaryType);
    setNearbyNonce((n) => n + 1);
    confirmActionSpoken(`Searching for nearby ${label.toLowerCase()} locations.`);
  };

  const handleNearbyResults = useCallback(
    (items: NearbyPlaceItem[]) => {
      setNearbyPlaces(items);
      if (items.length === 0) {
        speak(`No nearby ${nearbyLabel.toLowerCase()} found within 3 kilometers.`, { force: true });
        return;
      }
      cue('success');
      speak(
        `Found ${items.length} nearby. Closest is ${items[0].name}, about ${formatDistance(
          items[0].distanceMeters
        )} away. Tap Route Here to start walking directions.`,
        { force: true }
      );
    },
    [cue, nearbyLabel, speak]
  );

  const handleRouteResult = useCallback(
    (summary: RouteSummaryState) => {
      setRouteSummary(summary);
      setCurrentStepIdx(0);
      cue('success');
      speak(
        `Route ready: ${formatDistance(summary.distanceMeters)}, about ${formatDuration(
          summary.durationSeconds
        )}. First step: ${summary.steps[0]?.instruction || ''}`,
        { force: true }
      );
    },
    [cue, speak]
  );

  const announceStep = (idx: number) => {
    if (!routeSummary) return;
    const step = routeSummary.steps[idx];
    if (!step) return;
    setCurrentStepIdx(idx);
    const note = step.landmarkNote ? ` ${step.landmarkNote}` : '';
    speak(
      `Step ${idx + 1} of ${routeSummary.steps.length}: ${step.instruction} In ${formatDistance(
        step.distanceMeters
      )}.${note}`,
      { force: true }
    );
  };

  const activeStep = routeSummary?.steps[currentStepIdx];

  return (
    <div className="min-h-screen bg-[var(--drishti-bg)] text-[var(--drishti-text)] pb-24">
      <AppHeader title="Smart Navigation" />

      <main id="main-content" tabIndex={-1} className="mx-auto max-w-6xl px-4 sm:px-6 py-8 outline-none space-y-6">
        {/* Prominent Mobility Aid Safety Notice */}
        <div
          role="note"
          className="flex items-start gap-3 rounded-2xl border border-[var(--drishti-orange-border)] bg-[var(--drishti-orange-bg)] p-4 text-sm text-[var(--drishti-orange)]"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <p className="leading-relaxed">
            <strong className="font-bold">Mobility Safety Notice:</strong> Smart Navigation
            supplements traditional mobility aids such as a white cane or guide dog. It cannot
            guarantee obstacle avoidance, detect moving traffic, or replace safe independent
            navigation practices. Do not use for emergency routing.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left: Controls & Spoken Turn Guidance */}
          <div className="lg:col-span-5 space-y-5">
            <section className="rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-[var(--drishti-text)]">Plan Route</h2>
                <button
                  type="button"
                  onClick={requestGpsLocation}
                  disabled={locating}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[var(--drishti-navy)] px-3.5 text-xs font-semibold text-white hover:bg-[var(--drishti-navy-soft)] disabled:opacity-60"
                >
                  {locating ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <LocateFixed className="h-4 w-4 text-[#38D9F5]" aria-hidden="true" />
                  )}
                  <span>{originCoords ? 'Refresh GPS' : 'Use My Location'}</span>
                </button>
              </div>

              {gpsStatus && (
                <p className="text-xs font-medium text-[var(--drishti-cyan-text)]">{gpsStatus}</p>
              )}

              {MAPS_API_KEY ? (
                <APIProvider apiKey={MAPS_API_KEY} language="en" region="US">
                  <PlacesSearchField
                    value={query}
                    onChange={setQuery}
                    userLocation={originCoords}
                    listening={listening}
                    onVoiceToggle={handleVoiceDestination}
                    onSubmit={handleComputeSubmit}
                    onPlaceChosen={(label, coords) => {
                      setQuery(label);
                      if (!originCoords) {
                        setError('Tap "Use My Location" first to set your starting point.');
                        return;
                      }
                      setError('');
                      setDestMarkerCoords(coords);
                      setDestinationTarget(coords || label);
                    }}
                  />
                  <NearbyPlacesHelper
                    originCoords={originCoords}
                    categoryType={nearbyCategory}
                    requestNonce={nearbyNonce}
                    onResults={handleNearbyResults}
                    onLoading={setNearbyLoading}
                    onError={setError}
                  />
                </APIProvider>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    startDemoWalkthrough();
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Enter destination (Demo Mode available)"
                    aria-label="Destination"
                    className="min-h-[48px] flex-1 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] px-4 text-sm text-[var(--drishti-text)]"
                  />
                  <button
                    type="submit"
                    className="min-h-[48px] rounded-xl bg-[var(--drishti-navy)] px-4 text-sm font-semibold text-white"
                  >
                    Demo
                  </button>
                </form>
              )}

              {/* Travel Mode Segmented Control */}
              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[var(--drishti-surface-alt)] p-1" role="radiogroup" aria-label="Travel mode">
                {(['WALKING', 'TRANSIT', 'DRIVING'] as TravelModeOption[]).map((mode) => {
                  const active = travelMode === mode;
                  const label = mode === 'WALKING' ? 'Walk' : mode === 'TRANSIT' ? 'Transit' : 'Drive';
                  return (
                    <button
                      key={mode}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setTravelMode(mode)}
                      className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[var(--drishti-surface)] text-[var(--drishti-text)] shadow-sm'
                          : 'text-[var(--drishti-text-muted)] hover:text-[var(--drishti-text)]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {/* One-Tap Nearby Places Search */}
              <div className="space-y-2 pt-1">
                <p className="text-xs font-semibold text-[var(--drishti-text-muted)]">
                  One-Tap Nearby Search
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2">
                  {NEARBY_CATEGORIES.map((cat) => {
                    const Icon = cat.icon;
                    const active = nearbyCategory === cat.primaryType && nearbyLoading;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        data-explain-name={`Find Nearest ${cat.label}`}
                        data-explain={`Searches within 3 kilometers of your GPS position for the nearest ${cat.label.toLowerCase()}.`}
                        onClick={() => handleNearbyTrigger(cat.primaryType, cat.label)}
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] px-3 text-xs font-semibold text-[var(--drishti-text)] hover:border-[#0b6e8a] hover:bg-[var(--drishti-surface-alt)] transition-colors whitespace-nowrap"
                      >
                        {active ? (
                          <Loader2 className="h-4 w-4 animate-spin text-[var(--drishti-cyan-text)]" aria-hidden="true" />
                        ) : (
                          <Icon className="h-4 w-4 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
                        )}
                        <span>{cat.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {nearbyPlaces.length > 0 && (
                <div className="rounded-xl border border-[var(--drishti-border)] bg-[var(--drishti-bg)] p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-[var(--drishti-text)]">
                      Nearby {nearbyLabel}s
                    </p>
                    <button
                      type="button"
                      onClick={() => setNearbyPlaces([])}
                      className="text-[11px] font-semibold text-[var(--drishti-text-muted)] hover:underline"
                    >
                      Clear
                    </button>
                  </div>
                  <ul className="space-y-2">
                    {nearbyPlaces.map((place) => (
                      <li
                        key={place.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-[var(--drishti-border)] bg-[var(--drishti-surface)] px-3 py-2"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[var(--drishti-text)]">
                            {place.name}
                          </p>
                          <p className="text-[11px] tabular-nums text-[var(--drishti-text-muted)]">
                            {formatDistance(place.distanceMeters)} away
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setQuery(place.name);
                            setDestMarkerCoords(place.location);
                            setDestinationTarget(place.location);
                            confirmActionSpoken(`Starting route to ${place.name}.`);
                          }}
                          className="shrink-0 min-h-[36px] rounded-lg bg-[var(--drishti-navy)] px-3 text-[11px] font-semibold text-white hover:bg-[var(--drishti-navy-soft)] whitespace-nowrap"
                        >
                          Route Here
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <button
                type="button"
                data-explain-name="Sample Walking Walkthrough"
                data-explain="Plays an illustrative turn-by-turn spoken walking route without needing GPS."
                onClick={startDemoWalkthrough}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--drishti-border)] text-xs font-semibold text-[var(--drishti-cyan-text)] hover:bg-[var(--drishti-surface-alt)]"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>Play Sample Spoken Walking Walkthrough (Demo)</span>
              </button>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-[var(--drishti-orange-border)] bg-[var(--drishti-orange-bg)] p-3 text-xs font-medium text-[var(--drishti-orange)]"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              {routing && (
                <div className="flex items-center gap-2 text-xs font-medium text-[var(--drishti-cyan-text)]">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Calculating route…</span>
                </div>
              )}
            </section>

            {/* Spoken Turn-by-Turn Panel */}
            {routeSummary && (
              <section
                aria-labelledby="route-steps-heading"
                aria-live="polite"
                className="rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)] p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3 border-b border-[var(--drishti-border)] pb-3">
                  <div>
                    <p className="text-xs font-semibold text-[var(--drishti-cyan-text)]">
                      {routeSummary.source === 'demo'
                        ? 'Sample Demo Route (Illustrative)'
                        : 'Google Maps Route'}
                    </p>
                    <h2 id="route-steps-heading" className="mt-0.5 text-base font-bold text-[var(--drishti-text)]">
                      {routeSummary.title}
                    </h2>
                  </div>
                  <div className="text-right text-xs font-semibold tabular-nums text-[var(--drishti-text-muted)] shrink-0">
                    <div>{formatDistance(routeSummary.distanceMeters)}</div>
                    <div>{formatDuration(routeSummary.durationSeconds)}</div>
                  </div>
                </div>

                {activeStep && (
                  <div className="rounded-xl bg-[#101B35] p-4 text-white">
                    <p className="text-xs font-semibold text-[#38D9F5] tabular-nums">
                      Step {currentStepIdx + 1} of {routeSummary.steps.length} ·{' '}
                      {formatDistance(activeStep.distanceMeters)}
                    </p>
                    <p className="mt-1.5 text-base font-semibold leading-snug">
                      {activeStep.instruction}
                    </p>
                    {activeStep.landmarkNote && (
                      <p className="mt-2 text-xs text-slate-300">{activeStep.landmarkNote}</p>
                    )}

                    <div className="mt-4 flex items-center gap-2">
                      <button
                        type="button"
                        disabled={currentStepIdx === 0}
                        onClick={() => announceStep(Math.max(0, currentStepIdx - 1))}
                        aria-label="Previous turn instruction"
                        className="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-white/10 px-3 text-white hover:bg-white/20 disabled:opacity-40"
                      >
                        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => announceStep(currentStepIdx)}
                        className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#38D9F5] px-3 text-xs font-bold text-[#101B35]"
                      >
                        <Volume2 className="h-4 w-4" aria-hidden="true" />
                        <span>Speak Step</span>
                      </button>
                      <button
                        type="button"
                        disabled={currentStepIdx >= routeSummary.steps.length - 1}
                        onClick={() =>
                          announceStep(Math.min(routeSummary.steps.length - 1, currentStepIdx + 1))
                        }
                        aria-label="Next turn instruction"
                        className="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-white/10 px-3 text-white hover:bg-white/20 disabled:opacity-40"
                      >
                        <ChevronRight className="h-5 w-5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}

                <ol className="max-h-56 overflow-y-auto space-y-2 pr-1 thin-scroll">
                  {routeSummary.steps.map((step, idx) => (
                    <li key={`${idx}-${step.instruction.slice(0, 12)}`}>
                      <button
                        type="button"
                        onClick={() => announceStep(idx)}
                        className={`flex w-full items-start justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors ${
                          idx === currentStepIdx
                            ? 'border-[var(--drishti-navy)] bg-[var(--drishti-surface-alt)] font-semibold text-[var(--drishti-text)]'
                            : 'border-[var(--drishti-border)] text-[var(--drishti-text-muted)] hover:bg-[var(--drishti-surface-alt)]'
                        }`}
                      >
                        <span className="leading-snug">
                          {idx + 1}. {step.instruction}
                        </span>
                        <span className="tabular-nums shrink-0">{formatDistance(step.distanceMeters)}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </div>

          {/* Right: Interactive Google Map */}
          <div className="lg:col-span-7">
            <div className="h-[440px] lg:h-[620px] w-full overflow-hidden rounded-2xl border border-[var(--drishti-border)] bg-[var(--drishti-surface)]">
              {MAPS_API_KEY ? (
                <APIProvider apiKey={MAPS_API_KEY} language="en" region="US">
                  <GoogleMap
                    mapId="DEMO_MAP_ID"
                    defaultCenter={originCoords || DEFAULT_CENTER}
                    defaultZoom={13}
                    gestureHandling="greedy"
                    disableDefaultUI={false}
                    streetViewControl={false}
                    mapTypeControl={false}
                    internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                    style={{ width: '100%', height: '100%' }}
                  >
                    {originCoords && (
                      <AdvancedMarker position={originCoords} title="Your location">
                        <Pin background="#101B35" glyphColor="#38D9F5" borderColor="#38D9F5" />
                      </AdvancedMarker>
                    )}
                    {nearbyPlaces.map((place) => (
                      <AdvancedMarker
                        key={place.id}
                        position={place.location}
                        title={place.name}
                        onClick={() => {
                          setQuery(place.name);
                          setDestMarkerCoords(place.location);
                          setDestinationTarget(place.location);
                          confirmActionSpoken(`Routing to ${place.name}.`);
                        }}
                      >
                        <Pin background="#c2410c" glyphColor="#FFFFFF" borderColor="#FFFFFF" />
                      </AdvancedMarker>
                    ))}
                    {destMarkerCoords && (
                      <AdvancedMarker position={destMarkerCoords} title="Destination">
                        <Pin background="#0b6e8a" glyphColor="#FFFFFF" borderColor="#FFFFFF" />
                      </AdvancedMarker>
                    )}
                    <RouteLayer
                      origin={originCoords}
                      destination={destinationTarget}
                      travelMode={travelMode}
                      onResult={handleRouteResult}
                      onError={setError}
                      onLoading={setRouting}
                    />
                  </GoogleMap>
                </APIProvider>
              ) : (
                <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                  <Navigation className="h-12 w-12 text-[var(--drishti-cyan-text)]" aria-hidden="true" />
                  <h3 className="mt-4 text-lg font-bold text-[var(--drishti-text)]">
                    Google Maps Setup Required
                  </h3>
                  <p className="mt-2 max-w-md text-sm text-[var(--drishti-text-muted)]">
                    Live maps are not enabled yet. You can still use the Sample Spoken Walking
                    Walkthrough on the left to hear turn-by-turn guidance.
                  </p>
                </div>
              )}
            </div>
            <p className="mt-2.5 text-xs text-[var(--drishti-text-muted)]">
              Location data is requested only when you tap “Use My Location”. Maps and routes are
              powered by Google Maps Platform.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
