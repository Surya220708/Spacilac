import { useState } from 'react';
import { CalendarPlus, MapPin, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { KpiCard } from '../../components/UiPrimitives';
import type { TourPlan } from '../../types';

const DEC_DAYS = Array.from({ length: 31 }, (_, i) => {
  const day = i + 1;
  const beat =
    day === 25 || day === 26
      ? 'Holiday'
      : day === 21 || day === 22
        ? 'Beat 04 · Khanapara / Six Mile'
        : day === 23 || day === 24
          ? 'Beat 05 · Zoo Road (Pending)'
          : day % 7 === 6
            ? 'Weekly Off'
            : day <= 5
              ? 'Beat 01 · G.S. Road'
              : day <= 12
                ? 'Beat 02 · Dispur & GMCH'
                : day <= 19
                  ? 'Beat 01 · G.S. Road'
                  : 'Beat 06 · Jalukbari';
  const status =
    day === 25 || day === 26 || day % 7 === 6
      ? 'holiday'
      : day === 21
        ? 'active'
        : day === 23 || day === 24
          ? 'pending'
          : 'approved';
  return { day, beat, status };
});

export function MrTourPlanPage() {
  const { requestTourDeviation } = useApp();
  const [selectedDay, setSelectedDay] = useState(21);
  const [modalOpen, setModalOpen] = useState(false);
  const [beat, setBeat] = useState('Unplanned · Dispur Polyclinic');
  const [travelClass, setTravelClass] = useState<TourPlan['travelClass']>('HQ Allowance');
  const [distanceKm, setDistanceKm] = useState(14);
  const [notes, setNotes] = useState('');

  const dayObj = DEC_DAYS.find((d) => d.day === selectedDay) || DEC_DAYS[20];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!beat.trim()) return;
    await requestTourDeviation({
      beat: beat.trim(),
      dateRange: `Dec ${selectedDay}, 2026`,
      travelClass,
      distanceKm,
      notes: notes.trim() || 'Requested from MR Beat Calendar.',
    });
    setNotes('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#0F172A]">My Monthly Tour Plan & Beat Schedule</h2>
          <p className="text-xs text-slate-500 mt-0.5">December 2026 personal calendar, approved routes, and deviation requests</p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="px-3.5 py-2 text-xs font-medium text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg flex items-center gap-1.5"
        >
          <CalendarPlus className="w-3.5 h-3.5" />
          Request Deviation
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard label="Planned Working Days" value="26 Days" subtext="22 completed · 92% compliance" accent="teal" />
        <KpiCard label="Scheduled Doctor Calls" value="145 Visits" subtext="142 completed · 3 remaining today" accent="emerald" />
        <KpiCard label="Planned Chemist Audits" value="24 Audits" subtext="100% on track" accent="emerald" />
        <KpiCard label="Estimated Travel Allowance" value="₹6,450" subtext="HQ & Ex-HQ auto-calculated" accent="teal" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="text-sm font-semibold text-[#0F172A]">December 2026 Personal Beat Calendar</h3>
            <div className="flex items-center gap-3 text-[11px] text-slate-500">
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-emerald-500" /> Approved</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-[#0D9488]" /> Active Today</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-amber-500" /> Pending</span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <div key={d} className="text-[11px] font-medium text-slate-500 text-center pb-1">
                {d}
              </div>
            ))}
            {DEC_DAYS.map((cell) => {
              const selected = cell.day === selectedDay;
              const style =
                cell.status === 'active'
                  ? 'bg-[#0D9488] text-white border-[#0D9488]'
                  : cell.status === 'pending'
                    ? 'bg-amber-50 text-amber-900 border-amber-200'
                    : cell.status === 'holiday'
                      ? 'bg-slate-50 text-slate-400 border-slate-200'
                      : 'bg-emerald-50/70 text-emerald-950 border-emerald-200';
              return (
                <button
                  key={cell.day}
                  type="button"
                  onClick={() => setSelectedDay(cell.day)}
                  className={`min-h-[68px] p-2 rounded-lg border text-left transition-all ${style} ${
                    selected ? 'ring-2 ring-[#0F172A]' : 'hover:opacity-90'
                  }`}
                >
                  <span className="text-xs font-mono tabular-nums font-semibold">{cell.day}</span>
                  <span className="block text-[10px] mt-1 leading-tight line-clamp-2">{cell.beat}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="pb-3 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-[#0F172A]">Day Summary · Dec {dayObj.day}, 2026</h3>
            <p className="text-xs text-slate-500 mt-0.5">{dayObj.beat}</p>
          </div>
          <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-slate-200 flex items-center gap-3">
            <MapPin className="w-5 h-5 text-[#0D9488] shrink-0" />
            <div className="text-xs">
              <p className="font-semibold text-slate-900">18.4 km tracked route</p>
              <p className="text-slate-500">HQ Daily Allowance · ₹350</p>
            </div>
          </div>
          <div className="text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-500">Status</span>
              <span className="font-medium text-slate-900 capitalize">{dayObj.status}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">RM Approval Note</span>
              <span className="text-slate-700">Anurag Das (Nov 29)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Planned Specialists</span>
              <span className="font-mono tabular-nums text-slate-900">6 visits</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="w-full py-2 text-xs font-medium text-[#0F766E] bg-teal-50 hover:bg-teal-100 rounded-lg"
          >
            Request Deviation for Dec {dayObj.day}
          </button>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-[#0F172A]">Request Route Deviation</h3>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="Close modal" className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="dev-beat" className="block text-xs font-medium text-slate-700 mb-1">Proposed Beat / Clinic</label>
                <input
                  id="dev-beat"
                  required
                  value={beat}
                  onChange={(e) => setBeat(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="dev-class" className="block text-xs font-medium text-slate-700 mb-1">Travel Class</label>
                  <select
                    id="dev-class"
                    value={travelClass}
                    onChange={(e) => setTravelClass(e.target.value as TourPlan['travelClass'])}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  >
                    <option>HQ Allowance</option>
                    <option>Ex-HQ Allowance</option>
                    <option>Outstation Allowance</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="dev-km" className="block text-xs font-medium text-slate-700 mb-1">Distance (km)</label>
                  <input
                    id="dev-km"
                    type="number"
                    min={1}
                    max={1000}
                    value={distanceKm}
                    onChange={(e) => setDistanceKm(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="dev-notes" className="block text-xs font-medium text-slate-700 mb-1">Reason for Deviation</label>
                <textarea
                  id="dev-notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Describe why this change is required..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 text-xs font-medium text-white bg-[#0D9488] rounded-lg hover:bg-[#0F766E]">
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
