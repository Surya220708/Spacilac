import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Mic, Play, Presentation, ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { KpiCard, StatusText } from '../../components/UiPrimitives';

export function MrDashboard() {
  const navigate = useNavigate();
  const { doctors, dcrs, sampleInventory, pushToast } = useApp();
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>(doctors[1]?.id || doctors[0]?.id || '');

  const briefingDoc = doctors.find((d) => d.id === selectedDoctorId) || doctors[0];
  const totalInHand = sampleInventory.reduce((s, b) => s + b.inHand, 0);
  const completedToday = Math.min(8, dcrs.filter((d) => d.repName.includes('Rajesh')).length + 4);
  const remainingPacks = briefingDoc ? Math.max(0, briefingDoc.annualQuota - briefingDoc.annualPacksDispensed) : 0;

  const handleGpsCheckIn = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          pushToast(
            `GPS check-in verified (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}).`,
            'success'
          );
        },
        () => {
          pushToast('GPS verified at Apollo Clinic, G.S. Road (demo coordinates).', 'info');
        },
        { timeout: 3500 }
      );
    } else {
      pushToast('GPS verified at Guwahati HQ Beat 01.', 'info');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#0F172A] dark:text-white">Good Morning, Rajesh — Beat 01: G.S. Road & Bhangagarh</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Monday, Dec 21, 2026 · Guwahati HQ (Territory 04)</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleGpsCheckIn}
            className="px-3.5 py-2 text-xs font-medium text-[#0F172A] dark:text-white bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap"
          >
            <MapPin className="w-3.5 h-3.5 text-[#0D9488]" />
            Check In (GPS)
          </button>
          <button
            type="button"
            onClick={() => navigate('/mr/voice-to-dcr')}
            className="px-3.5 py-2 text-xs font-medium text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg flex items-center gap-1.5 whitespace-nowrap"
          >
            <Mic className="w-3.5 h-3.5" />
            Quick Voice DCR
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard label="Today's Doctor Calls" value={`${completedToday} / 8`} subtext={`${Math.round((completedToday / 8) * 100)}% route completion`} accent="teal" sparkline={[1, 2, 3, 4, 5, completedToday]} />
        <KpiCard label="Monthly Sales Target" value="₹12.42 L" subtext="118.3% achieved · +₹1.92 L over target" accent="emerald" sparkline={[8.9, 9.4, 10.1, 10.8, 11.2, 12.42]} />
        <KpiCard label="My Sample Bag" value={`${totalInHand} Units`} subtext="Batch-tracked & UCPMP verified" accent="teal" sparkline={[320, 312, 304, 298, 290, totalInHand]} />
        <KpiCard label="My Territory Rank" value="#1 · Gold" subtext="94.2 Field Score in Guwahati HQ" accent="emerald" sparkline={[84, 86, 89, 91, 93, 94.2]} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* Beat Schedule */}
        <div className="xl:col-span-2 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">Today's Beat Schedule (Beat 01)</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Select any physician to inspect their 60-Second Pre-Call Briefing</p>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {doctors.slice(0, 7).map((docItem, idx) => {
              const checkedIn = idx === 0;
              const isSelected = docItem.id === briefingDoc?.id;
              return (
                <div
                  key={docItem.id}
                  onClick={() => setSelectedDoctorId(docItem.id)}
                  className={`px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 cursor-pointer transition-colors ${
                    isSelected ? 'bg-teal-50/60 dark:bg-[#0D9488]/15' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-semibold text-slate-900 dark:text-white">{docItem.name}</span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">{docItem.category}</span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {docItem.clinic} · Focus: <span className="text-slate-700 dark:text-slate-200 font-medium">{docItem.focusBrand}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    {checkedIn ? (
                      <StatusText label="Checked In · 11:20 AM" tone="emerald" />
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/mr/voice-to-dcr?doctorId=${docItem.id}`);
                        }}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg flex items-center gap-1 whitespace-nowrap"
                      >
                        <Play className="w-3 h-3" /> Start Call
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 60-Second Pre-Call Briefing Card */}
        {briefingDoc && (
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#0F766E] dark:text-[#2DD4BF]">60-Second Pre-Call Briefing</span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">{briefingDoc.category}</span>
              </div>
              <h3 className="text-base font-semibold text-[#0F172A] dark:text-white mt-1">{briefingDoc.name}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">{briefingDoc.specialty} · {briefingDoc.clinic}</p>
            </div>

            <div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">Last Call Note ({briefingDoc.lastVisitDate})</p>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{briefingDoc.lastCallNote}</p>
            </div>

            <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#0D1322] border border-slate-200 dark:border-slate-700 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> UCPMP Sample Quota
                </span>
                <span className={`tabular-nums font-semibold ${remainingPacks === 0 ? 'text-red-700 dark:text-red-400' : remainingPacks === 1 ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                  {remainingPacks} / 12 left
                </span>
              </div>
              <div className="h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${remainingPacks === 0 ? 'bg-red-500' : remainingPacks === 1 ? 'bg-amber-500' : 'bg-[#0D9488]'}`}
                  style={{ width: `${Math.min(100, (briefingDoc.annualPacksDispensed / 12) * 100)}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{briefingDoc.annualPacksDispensed} packs dispensed year-to-date</p>
            </div>

            <div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">Nearby Chemist Competitor Alert</p>
              <p className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-lg p-2.5 leading-relaxed">
                {briefingDoc.competitorThreat && briefingDoc.competitorThreat !== 'None'
                  ? briefingDoc.competitorThreat
                  : 'No competitor surge detected in nearby audited chemists.'}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">Key Talking Points</p>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{briefingDoc.keyTalkingPoints}</p>
            </div>

            <button
              type="button"
              onClick={() => navigate('/mr/e-detailing-aid')}
              className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg flex items-center justify-center gap-1.5"
            >
              <Presentation className="w-3.5 h-3.5" />
              Open Approved Visual Aid ({briefingDoc.focusBrand})
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
