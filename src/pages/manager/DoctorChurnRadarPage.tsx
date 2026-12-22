import { useState } from 'react';
import { CalendarPlus, Download } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { exportRowsToCsv } from '../../utils/sfaLogic';
import { KpiCard, StatusText } from '../../components/UiPrimitives';

export function DoctorChurnRadarPage() {
  const { doctors, scheduleJointVisit, logAuditExport, globalSearch } = useApp();
  const [riskTab, setRiskTab] = useState<'High' | 'Medium' | 'All'>('High');

  const q = globalSearch.trim().toLowerCase();
  const visible = doctors.filter((d) => {
    if (riskTab !== 'All' && d.riskLevel !== riskTab) return false;
    if (q && !d.name.toLowerCase().includes(q) && !d.hq.toLowerCase().includes(q) && !d.specialty.toLowerCase().includes(q)) return false;
    return true;
  });

  const highCount = doctors.filter((d) => d.riskLevel === 'High').length;
  const medCount = doctors.filter((d) => d.riskLevel === 'Medium').length;

  const handleExport = async () => {
    exportRowsToCsv(
      'at-risk-doctors-churn-radar.csv',
      ['Doctor', 'Specialty', 'HQ', 'Assigned Rep', 'Last Visit', 'Days Idle', 'Competitor Threat', 'Risk'],
      doctors.map((d) => [d.name, d.specialty, d.hq, d.assignedRepName, d.lastVisitDate, d.daysIdle, d.competitorThreat, d.riskLevel])
    );
    await logAuditExport('At-Risk Doctors Report');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#0F172A]">Doctor Coverage & Churn Radar</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Proactive retention radar flagging unvisited Core A+/A specialists alongside local competitor Rx surges
          </p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="px-3.5 py-2 text-xs font-medium text-[#0F172A] bg-white border border-slate-200 rounded-lg hover:bg-slate-50 flex items-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" />
          Export At-Risk List
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard label="Tracked Specialists" value={`${doctors.length} Doctors`} subtext="Core A+, Core A & Non-Core universe" accent="teal" />
        <KpiCard label="Call Frequency Compliance" value="94.2%" subtext="Core A+ visited 3.1x/mo (target 3.0x)" accent="emerald" />
        <KpiCard label="High-Risk (>21 Days Idle)" value={`${highCount} Alerts`} subtext="Immediate joint visit recommended" accent="red" />
        <KpiCard label="Moderate Risk (15-21 Days)" value={`${medCount} Doctors`} subtext="Priority follow-up this beat" accent="amber" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#0F172A]">At-Risk Doctor Churn Queue</h3>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setRiskTab('High')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md ${riskTab === 'High' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
              >
                High Risk ({highCount})
              </button>
              <button
                type="button"
                onClick={() => setRiskTab('Medium')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md ${riskTab === 'Medium' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
              >
                Moderate ({medCount})
              </button>
              <button
                type="button"
                onClick={() => setRiskTab('All')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md ${riskTab === 'All' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
              >
                All ({doctors.length})
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-medium text-slate-500 bg-[#F8FAFC]">
                  <th className="py-3 px-4">Doctor</th>
                  <th className="py-3 px-4">Assigned MR</th>
                  <th className="py-3 px-4 text-right">Days Idle</th>
                  <th className="py-3 px-4">Competitor Threat</th>
                  <th className="py-3 px-4">Risk</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {visible.map((docItem) => (
                  <tr key={docItem.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="font-medium text-slate-900">{docItem.name}</span>
                      <span className="block text-[11px] text-slate-500">{docItem.specialty} · {docItem.hq}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{docItem.assignedRepName}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">{docItem.daysIdle} d</td>
                    <td className="py-3 px-4 text-slate-600 max-w-[180px] truncate">{docItem.competitorThreat}</td>
                    <td className="py-3 px-4">
                      <StatusText
                        label={docItem.riskLevel}
                        tone={docItem.riskLevel === 'High' ? 'red' : docItem.riskLevel === 'Medium' ? 'amber' : 'emerald'}
                      />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => scheduleJointVisit(docItem.id)}
                        className="px-2.5 py-1.5 text-xs font-medium text-[#0F766E] bg-teal-50 hover:bg-teal-100 rounded-md inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" /> Joint Visit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Tier Compliance Cards */}
        <div className="space-y-4">
          {[
            { tier: 'Core A+ Specialists', target: '3.0x / mo', actual: '3.1x / mo', pct: 97.2, status: 'Target Met', tone: 'emerald' as const },
            { tier: 'Core A Doctors', target: '2.0x / mo', actual: '1.9x / mo', pct: 93.8, status: 'On Track', tone: 'teal' as const },
            { tier: 'Non-Core / Core B', target: '1.0x / mo', actual: '1.1x / mo', pct: 91.5, status: 'On Track', tone: 'teal' as const },
          ].map((row) => (
            <div key={row.tier} className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#0F172A]">{row.tier}</h3>
                <StatusText label={row.status} tone={row.tone} />
              </div>
              <p className="text-xs text-slate-500 mt-1">Target {row.target} · Actual {row.actual}</p>
              <div className="mt-3 h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-[#0D9488] rounded-full" style={{ width: `${row.pct}%` }} />
              </div>
              <p className="mt-1.5 text-xs font-mono tabular-nums text-slate-700">{row.pct}% coverage rate</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
