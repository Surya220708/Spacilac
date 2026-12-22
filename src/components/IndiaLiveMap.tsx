import { useEffect, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  useMap,
} from '@vis.gl/react-google-maps';
import type { Doctor, FieldRep, IndiaZone, RcpaAudit } from '../types';
import {
  BatteryCharging,
  Building2,
  MapPin,
  Navigation,
  Pause,
  Play,
  ShieldCheck,
  Stethoscope,
  Users,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface SelectedPin {
  kind: 'rep' | 'doctor' | 'chemist';
  id: string;
  title: string;
  subtitle: string;
  lat: number;
  lng: number;
  meta: string[];
  progress?: number;
  battery?: number;
  statusLabel: string;
}

interface IndiaLiveMapProps {
  reps: FieldRep[];
  doctors: Doctor[];
  audits: RcpaAudit[];
  focusCoords?: { lat: number; lng: number; zoom: number } | null;
  selectedRepId?: string | null;
  externalZone?: string | null;
  onZoneChange?: (zoneLabel: string) => void;
  onSelectRep?: (repId: string) => void;
  liveSimActive?: boolean;
  onToggleLiveSim?: () => void;
  routeTrails?: Record<string, Array<{ lat: number; lng: number }>>;
  heightClass?: string;
}

const INDIA_CENTER = { lat: 21.8, lng: 82.8 };
const NE_CENTER = { lat: 26.155, lng: 91.78 };

export const MAP_ZONES: Array<{
  label: string;
  value: 'All India' | IndiaZone;
  center: { lat: number; lng: number };
  zoom: number;
}> = [
  { label: 'All India', value: 'All India', center: INDIA_CENTER, zoom: 4 },
  { label: 'Guwahati HQ', value: 'Northeast', center: { lat: 26.152, lng: 91.778 }, zoom: 12 },
  { label: 'Northeast', value: 'Northeast', center: { lat: 26.2, lng: 93.1 }, zoom: 7 },
  { label: 'West', value: 'West', center: { lat: 20.8, lng: 73.1 }, zoom: 6 },
  { label: 'North', value: 'North', center: { lat: 27.6, lng: 76.5 }, zoom: 6 },
  { label: 'South', value: 'South', center: { lat: 14.6, lng: 78.5 }, zoom: 6 },
  { label: 'East', value: 'East', center: { lat: 22.8, lng: 88.2 }, zoom: 6 },
];

function MapCameraController({ target }: { target: { lat: number; lng: number; zoom: number } | null }) {
  const map = useMap();
  const targetLat = target?.lat;
  const targetLng = target?.lng;
  const targetZoom = target?.zoom;

  useEffect(() => {
    if (!map || targetLat == null || targetLng == null || targetZoom == null) return;
    map.panTo({ lat: targetLat, lng: targetLng });
    map.setZoom(targetZoom);
  }, [map, targetLat, targetLng, targetZoom]);

  return null;
}

interface GooglePolylineInstance {
  setMap: (map: unknown | null) => void;
}

interface GoogleMapsGlobal {
  maps?: {
    Polyline?: new (opts: {
      path: Array<{ lat: number; lng: number }>;
      geodesic: boolean;
      strokeColor: string;
      strokeOpacity: number;
      strokeWeight: number;
      map: unknown;
    }) => GooglePolylineInstance;
  };
}

function RouteTrailsLayer({
  trails,
  selectedRepId,
}: {
  trails?: Record<string, Array<{ lat: number; lng: number }>>;
  selectedRepId?: string | null;
}) {
  const map = useMap();

  useEffect(() => {
    const gm = (window as unknown as { google?: GoogleMapsGlobal }).google;
    const PolylineCtor = gm?.maps?.Polyline;
    if (!map || !trails || !PolylineCtor) return;

    const lines: GooglePolylineInstance[] = [];
    Object.entries(trails).forEach(([repId, path]) => {
      if (path.length < 2) return;
      const isFocused = repId === selectedRepId;
      const line = new PolylineCtor({
        path,
        geodesic: true,
        strokeColor: isFocused ? '#0D9488' : '#14B8A6',
        strokeOpacity: isFocused ? 0.9 : 0.45,
        strokeWeight: isFocused ? 3.5 : 2,
        map,
      });
      lines.push(line);
    });

    return () => {
      lines.forEach((l) => l.setMap(null));
    };
  }, [map, trails, selectedRepId]);

  return null;
}

function getRepColor(status: FieldRep['status']): string {
  switch (status) {
    case 'In Call':
      return '#0D9488';
    case 'On Field':
      return '#10B981';
    case 'In Transit':
      return '#F59E0B';
    case 'Break':
      return '#64748B';
    default:
      return '#94A3B8';
  }
}

export function IndiaLiveMap({
  reps,
  doctors,
  audits,
  focusCoords,
  selectedRepId,
  externalZone,
  onZoneChange,
  onSelectRep,
  liveSimActive,
  onToggleLiveSim,
  routeTrails,
  heightClass = 'h-[520px]',
}: IndiaLiveMapProps) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
  const { theme } = useTheme();
  const [activeZone, setActiveZone] = useState<string>('All India');
  const [showReps, setShowReps] = useState(true);
  const [showDoctors, setShowDoctors] = useState(true);
  const [showChemists, setShowChemists] = useState(true);
  const [cameraTarget, setCameraTarget] = useState<{ lat: number; lng: number; zoom: number } | null>(null);
  const [selectedPin, setSelectedPin] = useState<SelectedPin | null>(null);

  useEffect(() => {
    if (externalZone) {
      const z = MAP_ZONES.find((item) => item.label === externalZone);
      if (z) {
        setActiveZone(z.label);
        setCameraTarget({ lat: z.center.lat, lng: z.center.lng, zoom: z.zoom });
      }
    }
  }, [externalZone]);

  useEffect(() => {
    if (focusCoords) {
      setCameraTarget(focusCoords);
    }
  }, [focusCoords]);

  useEffect(() => {
    if (!selectedRepId) return;
    const found = reps.find((r) => r.id === selectedRepId);
    if (!found) return;
    setSelectedPin({
      kind: 'rep',
      id: found.id,
      title: `${found.name} (${found.role})`,
      subtitle: `${found.hq} · ${found.beat}`,
      lat: found.lat,
      lng: found.lng,
      meta: [
        `Calls: ${found.callsCompleted}/${found.callsTarget}`,
        `Dwell: ${found.dwellMin} min`,
        `Last: ${found.lastCallDoctor} (${found.lastCallTime})`,
      ],
      progress: Math.round((found.callsCompleted / Math.max(1, found.callsTarget)) * 100),
      battery: found.battery,
      statusLabel: found.status,
    });
    setCameraTarget({ lat: found.lat, lng: found.lng, zoom: 12 });
  }, [selectedRepId, reps]);

  const filteredReps = activeZone === 'All India'
    ? reps
    : activeZone === 'Guwahati HQ'
      ? reps.filter((r) => r.hq === 'Guwahati HQ')
      : reps.filter((r) => r.zone === activeZone);

  if (!apiKey) {
    return (
      <div className={`${heightClass} w-full bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl flex items-center justify-center p-6 text-center`}>
        <div>
          <MapPin className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-900 dark:text-white">Google Maps API key unavailable</p>
          <p className="text-xs text-slate-500 mt-1">Configure VITE_GOOGLE_MAPS_API_KEY to display the live India field map.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col">
      {/* Toolbar */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#111827]">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg max-w-full">
          {MAP_ZONES.map((z) => (
            <button
              key={z.label}
              type="button"
              onClick={() => {
                setActiveZone(z.label);
                onZoneChange?.(z.label);
                setCameraTarget({ lat: z.center.lat, lng: z.center.lng, zoom: z.zoom });
              }}
              className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                activeZone === z.label
                  ? 'bg-white dark:bg-slate-950 text-[#0F172A] dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {z.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onToggleLiveSim && (
            <button
              type="button"
              onClick={onToggleLiveSim}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                liveSimActive
                  ? 'bg-[#0F172A] dark:bg-[#0D9488] text-white border-[#0F172A] dark:border-[#0D9488]'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              {liveSimActive ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {liveSimActive ? 'Pause Stream' : 'Simulate Live'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowReps((v) => !v)}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              showReps
                ? 'bg-[#0D9488]/10 text-[#0F766E] dark:text-[#2DD4BF] border-[#0D9488]/30'
                : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Reps ({filteredReps.length})
          </button>
          <button
            type="button"
            onClick={() => setShowDoctors((v) => !v)}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              showDoctors
                ? 'bg-sky-50 dark:bg-sky-900/30 text-sky-800 dark:text-sky-300 border-sky-200 dark:border-sky-800'
                : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
            }`}
          >
            <Stethoscope className="w-3.5 h-3.5" />
            Doctors ({doctors.length})
          </button>
          <button
            type="button"
            onClick={() => setShowChemists((v) => !v)}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              showChemists
                ? 'bg-amber-50 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            Chemists ({audits.length})
          </button>
        </div>
      </div>

      {/* Live Google Map */}
      <div className={`${heightClass} w-full relative`} data-testid="india-live-map">
        <APIProvider apiKey={apiKey} language="en" region="IN">
          <GoogleMap
            key={theme}
            mapId="DEMO_MAP_ID"
            colorScheme={theme === 'dark' ? 'DARK' : 'LIGHT'}
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            defaultCenter={INDIA_CENTER}
            defaultZoom={4}
            gestureHandling="greedy"
            streetViewControl={false}
            mapTypeControl={true}
            className="w-full h-full"
          >
            <MapCameraController target={cameraTarget} />
            <RouteTrailsLayer trails={routeTrails} selectedRepId={selectedRepId} />

            {showReps &&
              filteredReps.map((rep) => {
                const bg = getRepColor(rep.status);
                const isSelected = selectedPin?.id === rep.id && selectedPin.kind === 'rep';
                return (
                  <AdvancedMarker
                    key={rep.id}
                    position={{ lat: rep.lat, lng: rep.lng }}
                    title={`${rep.name} — ${rep.hq} (${rep.status})`}
                    zIndex={isSelected ? 30 : 20}
                    onClick={() => {
                      onSelectRep?.(rep.id);
                      setSelectedPin({
                        kind: 'rep',
                        id: rep.id,
                        title: `${rep.name} (${rep.role})`,
                        subtitle: `${rep.hq} · ${rep.beat}`,
                        lat: rep.lat,
                        lng: rep.lng,
                        meta: [
                          `Calls: ${rep.callsCompleted}/${rep.callsTarget}`,
                          `Dwell: ${rep.dwellMin} min`,
                          `Last: ${rep.lastCallDoctor} (${rep.lastCallTime})`,
                        ],
                        progress: Math.round((rep.callsCompleted / Math.max(1, rep.callsTarget)) * 100),
                        battery: rep.battery,
                        statusLabel: rep.status,
                      });
                    }}
                  >
                    <div
                      className={`flex items-center gap-1 px-2 py-1 rounded-full text-white text-[11px] font-semibold shadow-md border-2 border-white transition-transform ${
                        isSelected ? 'scale-110 ring-2 ring-[#0F172A]' : 'hover:scale-105'
                      }`}
                      style={{ backgroundColor: bg }}
                    >
                      <Navigation className="w-2.5 h-2.5 shrink-0" />
                      <span className="whitespace-nowrap">{rep.name.split(' ')[0]}</span>
                    </div>
                  </AdvancedMarker>
                );
              })}

            {showDoctors &&
              doctors.map((docItem) => {
                const isHighRisk = docItem.riskLevel === 'High';
                const color = isHighRisk ? '#EF4444' : '#0284C7';
                return (
                  <AdvancedMarker
                    key={docItem.id}
                    position={{ lat: docItem.lat, lng: docItem.lng }}
                    title={`${docItem.name} — ${docItem.clinic}`}
                    zIndex={isHighRisk ? 18 : 10}
                    onClick={() =>
                      setSelectedPin({
                        kind: 'doctor',
                        id: docItem.id,
                        title: docItem.name,
                        subtitle: `${docItem.specialty} · ${docItem.clinic}, ${docItem.city}`,
                        lat: docItem.lat,
                        lng: docItem.lng,
                        meta: [
                          `Tier: ${docItem.category}`,
                          `Focus: ${docItem.focusBrand}`,
                          `UCPMP Quota: ${docItem.annualPacksDispensed}/${docItem.annualQuota}`,
                          `Days Idle: ${docItem.daysIdle}d`,
                        ],
                        progress: Math.round((docItem.annualPacksDispensed / Math.max(1, docItem.annualQuota)) * 100),
                        statusLabel: isHighRisk ? 'Churn Alert' : docItem.category,
                      })
                    }
                  >
                    <div
                      className="w-6 h-6 rounded-full flex items-center justify-center text-white shadow border-2 border-white hover:scale-110 transition-transform"
                      style={{ backgroundColor: color }}
                    >
                      <Stethoscope className="w-3 h-3" />
                    </div>
                  </AdvancedMarker>
                );
              })}

            {showChemists &&
              audits.map((audit) => (
                <AdvancedMarker
                  key={audit.id}
                  position={{ lat: audit.lat, lng: audit.lng }}
                  title={`${audit.chemistName} (${audit.spacilacShare}% share)`}
                  zIndex={8}
                  onClick={() =>
                    setSelectedPin({
                      kind: 'chemist',
                      id: audit.id,
                      title: audit.chemistName,
                      subtitle: `${audit.city} · ${audit.beat}`,
                      lat: audit.lat,
                      lng: audit.lng,
                      meta: [
                        `Spacilac Rx Share: ${audit.spacilacShare}%`,
                        `Top Competitor: ${audit.topCompetitor} (${audit.competitorShare}%)`,
                        `Invoice: #${audit.invoiceNo} (₹${audit.invoiceTotal.toLocaleString('en-IN')})`,
                        `Stockist Match: ${audit.stockistMatchPct}%`,
                      ],
                      progress: audit.stockistMatchPct,
                      statusLabel: audit.verificationMethod,
                    })
                  }
                >
                  <div className="w-5 h-5 rounded-md flex items-center justify-center bg-amber-500 text-white shadow border border-white hover:scale-110 transition-transform">
                    <Building2 className="w-2.5 h-2.5" />
                  </div>
                </AdvancedMarker>
              ))}

            {selectedPin && (
              <InfoWindow
                position={{ lat: selectedPin.lat, lng: selectedPin.lng }}
                onCloseClick={() => setSelectedPin(null)}
                pixelOffset={[0, -24]}
              >
                <div className="min-w-[230px] max-w-[280px] p-1 font-sans">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900 leading-tight">{selectedPin.title}</p>
                    <span className="text-[11px] font-semibold text-[#0F766E] whitespace-nowrap shrink-0">
                      {selectedPin.statusLabel}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{selectedPin.subtitle}</p>
                  {selectedPin.progress !== undefined && (
                    <div className="mt-2">
                      <div className="flex justify-between text-[11px] text-slate-600 mb-1">
                        <span>{selectedPin.kind === 'doctor' ? 'Annual UCPMP Quota' : selectedPin.kind === 'chemist' ? 'Stockist Match' : 'Daily Call Progress'}</span>
                        <span className="tabular-nums font-semibold">{selectedPin.progress}%</span>
                      </div>
                      <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, selectedPin.progress)}%`,
                            backgroundColor: selectedPin.kind === 'doctor' && selectedPin.progress >= 100 ? '#EF4444' : '#0D9488',
                          }}
                        />
                      </div>
                    </div>
                  )}
                  <div className="mt-2 pt-2 border-t border-slate-100 space-y-1">
                    {selectedPin.meta.map((line) => (
                      <p key={line} className="text-xs text-slate-700 tabular-nums">
                        {line}
                      </p>
                    ))}
                    {selectedPin.battery !== undefined && (
                      <p className="text-xs text-slate-600 tabular-nums">Device Battery: {selectedPin.battery}%</p>
                    )}
                  </div>
                </div>
              </InfoWindow>
            )}
          </GoogleMap>
        </APIProvider>
      </div>

      {/* Unobstructed Legend & GPS Integrity Bar below map */}
      <div className="px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0D1322] flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#0D9488]" /> In Call
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" /> On Field
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" /> Transit
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444]" /> Churn Risk
          </span>
          <button
            type="button"
            onClick={() => {
              setActiveZone('Guwahati HQ');
              onZoneChange?.('Guwahati HQ');
              setCameraTarget({ lat: NE_CENTER.lat, lng: NE_CENTER.lng, zoom: 12 });
            }}
            className="text-[#0D9488] dark:text-[#2DD4BF] font-medium hover:underline ml-1 whitespace-nowrap"
          >
            Zoom Guwahati
          </button>
        </div>

        <div className="flex items-center gap-2">
          <ShieldCheck className="w-3.5 h-3.5 text-[#10B981]" />
          <span>Mock-GPS Protection Active</span>
          <span aria-hidden="true">·</span>
          <BatteryCharging className="w-3.5 h-3.5 text-slate-500" />
          <span className="tabular-nums font-medium">{reps.filter((r) => r.gpsVerified).length}/{reps.length} verified</span>
        </div>
      </div>
    </div>
  );
}
