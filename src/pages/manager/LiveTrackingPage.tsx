import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { IndiaLiveMap } from '../../components/IndiaLiveMap';
import { KpiCard, StatusText } from '../../components/UiPrimitives';
import type { FieldRep, RepStatus } from '../../types';

export function LiveTrackingPage() {
  const [params] = useSearchParams();
  const { reps, doctors, rcpaAudits, updateRepStatus, globalSearch } = useApp();
  const [selectedRepId, setSelectedRepId] = useState<string | null>(params.get('repId'));
  const [rosterSearch, setRosterSearch] = useState('');
  const [hqFilter, setHqFilter] = useState('All India');
  const [liveSimActive, setLiveSimActive] = useState(false);
  const [simPositions, setSimPositions] = useState<Record<string, { lat: number; lng: number }>>({});
  const [routeTrails, setRouteTrails] = useState<Record<string, Array<{ lat: number; lng: number }>>>({});

  useEffect(() => {
    const qRep = params.get('repId');
    if (qRep) setSelectedRepId(qRep);
  }, [params]);

  // Smooth local GPS stream simulation with polyline breadcrumbs (does not spam Firestore writes)
  useEffect(() => {
    if (!liveSimActive) return;
    const timer = window.setInterval(() => {
      setSimPositions((prev) => {
        const next: Record<string, { lat: number; lng: number }> = { ...prev };
        setRouteTrails((prevTrails) => {
          const updatedTrails = { ...prevTrails };
          reps.forEach((rep, idx) => {
            const current = next[rep.id] || { lat: rep.lat, lng: rep.lng };
            const driftLat = Math.sin(Date.now() / 3000 + idx) * 0.008;
            const driftLng = Math.cos(Date.now() / 3000 + idx * 1.3) * 0.008;
            const moved = {
              lat: Number(Math.max(8, Math.min(35, current.lat + driftLat)).toFixed(4)),
              lng: Number(Math.max(69, Math.min(96, current.lng + driftLng)).toFixed(4)),
            };
            next[rep.id] = moved;
            const existing = updatedTrails[rep.id] || [{ lat: rep.lat, lng: rep.lng }];
            updatedTrails[rep.id] = [...existing.slice(-14), moved];
          });
          return updatedTrails;
        });
        return next;
      });
    }, 1800);
    return () => window.clearInterval(timer);
  }, [liveSimActive, reps]);

  const liveReps: FieldRep[] = reps.map((r) => {
    const sim = simPositions[r.id];
    return sim ? { ...r, lat: sim.lat, lng: sim.lng } : r;
  });

  const hqs = ['All India', ...Array.from(new Set(liveReps.map((r) => r.hq)))];
  const combinedQuery = (rosterSearch || globalSearch).trim().toLowerCase();

  const filteredReps = liveReps.filter((r) => {
    if (hqFilter !== 'All India' && r.hq !== hqFilter) return false;
    if (
      combinedQuery &&
      !r.name.toLowerCase().includes(combinedQuery) &&
      !r.hq.toLowerCase().includes(combinedQuery) &&
      !r.beat.toLowerCase().includes(combinedQuery)
    ) {
      return false;
    }
    return true;
  });

  const activeCount = liveReps.filter((r) => r.status !== 'On Leave').length;
  const totalCalls = liveReps.reduce((s, r) => s + r.callsCompleted, 0);
  const mockAlerts = liveReps.filter((r) => r.mockGpsAlert).length;
  const selectedRep = liveReps.find((r) => r.id === selectedRepId) || null;

  const handleSimulateLivePing = async () => {
    const target = selectedRep || liveReps[0];
    if (!target) return;
    const jitterLat = Math.max(8, Math.min(35, target.lat + (Math.random() - 0.5) * 0.04));
    const jitterLng = Math.max(69, Math.min(96, target.lng + (Math.random() - 0.5) * 0.04));
    const nextStatus: RepStatus = target.status === 'In Call' ? 'In Transit' : 'In Call';
    setRouteTrails((prev) => ({
      ...prev,
      [target.id]: [
        ...(prev[target.id] || [{ lat: target.lat, lng: target.lng }]).slice(-14),
        { lat: Number(jitterLat.toFixed(4)), lng: Number(jitterLng.toFixed(4)) },
      ],
    }));
    await updateRepStatus(target.id, nextStatus, Number(jitterLat.toFixed(4)), Number(jitterLng.toFixed(4)));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#0F172A] dark:text-white">Live Field Force Tracking & Beat Compliance</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Real-time pan-India GPS markers, route trails, clinic dwell-time verification, and mock-GPS protection
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by headquarters"
            value={hqFilter}
            onChange={(e) => setHqFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
          >
            {hqs.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleSimulateLivePing}
            className="px-3.5 py-2 text-xs font-medium text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg flex items-center gap-1.5 whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh Live Ping
          </button>
        </div>
      </div>

      {/* 4 Telemetry KPIs with sparklines */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Active On Field"
          value={`${activeCount} / ${liveReps.length} MRs`}
          subtext={`${Math.round((activeCount / Math.max(1, liveReps.length)) * 100)}% reporting live across India`}
          accent="teal"
          sparkline={[12, 14, 15, 14, 16, 15, activeCount]}
        />
        <KpiCard
          label="Beat Adherence Rate"
          value="96.2%"
          subtext="Verified against approved tour plans"
          accent="emerald"
          sparkline={[91, 92.4, 93.8, 94.1, 95.5, 95.9, 96.2]}
        />
        <KpiCard
          label="Calls Logged Today"
          value={`${totalCalls} Calls`}
          subtext="Clinic dwell time verified via GPS"
          accent="teal"
          sparkline={[12, 28, 42, 56, 67, 76, totalCalls]}
        />
        <KpiCard
          label="Mock-GPS Alerts"
          value={`${mockAlerts} Alerts`}
          subtext={mockAlerts === 0 ? 'Zero spoofing detected' : 'Immediate audit required'}
          accent={mockAlerts === 0 ? 'emerald' : 'red'}
          sparkline={[0, 1, 0, 0, 0, 0, mockAlerts]}
        />
      </div>

      {/* Split Map + Roster */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
        <div className="xl:col-span-2">
          <IndiaLiveMap
            reps={filteredReps}
            doctors={doctors}
            audits={rcpaAudits}
            selectedRepId={selectedRepId}
            onSelectRep={(id) => setSelectedRepId(id)}
            liveSimActive={liveSimActive}
            onToggleLiveSim={() => setLiveSimActive((v) => !v)}
            routeTrails={routeTrails}
            heightClass="h-[560px]"
          />
        </div>

        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col max-h-[650px]">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">Live Representative Roster</h3>
              <span className="text-xs tabular-nums text-slate-500 dark:text-slate-400">{filteredReps.length} reps</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg">
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                value={rosterSearch}
                onChange={(e) => setRosterSearch(e.target.value)}
                placeholder="Filter rep, HQ or beat..."
                aria-label="Filter representative roster"
                className="w-full bg-transparent text-xs text-slate-900 dark:text-white focus:outline-none"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 overflow-y-auto flex-1">
            {filteredReps.map((rep) => {
              const selected = rep.id === selectedRepId;
              return (
                <button
                  key={rep.id}
                  type="button"
                  onClick={() => setSelectedRepId(rep.id)}
                  className={`w-full text-left p-4 transition-colors ${
                    selected ? 'bg-teal-50/70 dark:bg-[#0D9488]/15' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-slate-900 dark:text-white">
                      {rep.name} <span className="font-normal text-slate-500 dark:text-slate-400">· {rep.hq}</span>
                    </span>
                    <StatusText
                      label={rep.status}
                      tone={
                        rep.status === 'In Call'
                          ? 'teal'
                          : rep.status === 'On Field'
                            ? 'emerald'
                            : rep.status === 'In Transit'
                              ? 'amber'
                              : 'slate'
                      }
                    />
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{rep.beat}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                    <span>Calls {rep.callsCompleted}/{rep.callsTarget}</span>
                    <span>Dwell {rep.dwellMin}m</span>
                    <span>{rep.speedKmh > 0 ? `${rep.speedKmh} km/h` : 'Stationary'}</span>
                    <span>Bat {rep.battery}%</span>
                  </div>
                </button>
              );
            })}
          </div>

          {selectedRep && (
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0D1322] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-900 dark:text-white">Update {selectedRep.name}</span>
                <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 text-[11px]">
                  <ShieldCheck className="w-3.5 h-3.5" /> GPS Verified
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(['In Call', 'On Field', 'In Transit', 'Break'] as RepStatus[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => updateRepStatus(selectedRep.id, st)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors ${
                      selectedRep.status === st
                        ? 'bg-[#0F172A] dark:bg-[#0D9488] text-white border-[#0F172A] dark:border-[#0D9488]'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
