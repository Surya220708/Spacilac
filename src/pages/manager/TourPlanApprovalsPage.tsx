import { useState } from 'react';
import { Check, CheckCheck, MapPin, RotateCcw } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatInr } from '../../utils/sfaLogic';
import { KpiCard, StatusText } from '../../components/UiPrimitives';

export function TourPlanApprovalsPage() {
  const { tourPlans, reviewTourPlan, approveAllTourPlans } = useApp();
  const [tab, setTab] = useState<'Monthly Plan' | 'Deviation Request'>('Monthly Plan');
  const [selectedId, setSelectedId] = useState<string | null>(tourPlans[0]?.id || null);

  const visiblePlans = tourPlans.filter((t) => t.type === tab);
  const selected = visiblePlans.find((t) => t.id === selectedId) || visiblePlans[0] || null;
  const pendingMonthly = tourPlans.filter((t) => t.type === 'Monthly Plan' && t.status === 'Pending').length;
  const pendingDev = tourPlans.filter((t) => t.type === 'Deviation Request' && t.status === 'Pending').length;
  const totalBudget = tourPlans.reduce((s, t) => s + t.estimatedExpense, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#0F172A]">Tour Plan & Deviation Approvals</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Approve monthly MR beat plans and unplanned same-day field deviations with allowance verification
          </p>
        </div>
        <button
          type="button"
          disabled={pendingMonthly + pendingDev === 0}
          onClick={approveAllTourPlans}
          className="px-3.5 py-2 text-xs font-medium text-white bg-[#0D9488] rounded-lg hover:bg-[#0F766E] disabled:opacity-50 flex items-center gap-1.5"
        >
          <CheckCheck className="w-3.5 h-3.5" />
          Approve All Pending ({pendingMonthly + pendingDev})
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard label="Pending Monthly Plans" value={`${pendingMonthly} Pending`} subtext="Dec 2026 / Jan 2027 beat routes" accent={pendingMonthly > 0 ? 'amber' : 'emerald'} />
        <KpiCard label="Pending Deviation Requests" value={`${pendingDev} Requests`} subtext="Unplanned same-day route changes" accent={pendingDev > 0 ? 'red' : 'emerald'} />
        <KpiCard label="Tour Compliance Rate" value="97.4%" subtext="Across 14 active Area HQs" accent="emerald" />
        <KpiCard label="Estimated Allowance" value={formatInr(totalBudget)} subtext="Auto-calculated from route km" accent="teal" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setTab('Monthly Plan')}
                className={`px-3 py-1 text-xs font-medium rounded-md ${tab === 'Monthly Plan' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
              >
                Monthly Tour Plans ({tourPlans.filter((t) => t.type === 'Monthly Plan').length})
              </button>
              <button
                type="button"
                onClick={() => setTab('Deviation Request')}
                className={`px-3 py-1 text-xs font-medium rounded-md ${tab === 'Deviation Request' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
              >
                Deviation Requests ({tourPlans.filter((t) => t.type === 'Deviation Request').length})
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-medium text-slate-500 bg-[#F8FAFC]">
                  <th className="py-3 px-4">Representative</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Proposed Route / Beat</th>
                  <th className="py-3 px-4">Travel Class</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {visiblePlans.map((plan) => (
                  <tr
                    key={plan.id}
                    onClick={() => setSelectedId(plan.id)}
                    className={`cursor-pointer transition-colors ${selected?.id === plan.id ? 'bg-teal-50/70' : 'hover:bg-slate-50'}`}
                  >
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="font-medium text-slate-900">{plan.repName}</span>
                      <span className="block text-[11px] text-slate-500">{plan.hq}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{plan.dateRange}</td>
                    <td className="py-3 px-4 text-slate-700">{plan.beat}</td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{plan.travelClass}</td>
                    <td className="py-3 px-4">
                      <StatusText
                        label={plan.status}
                        tone={plan.status === 'Approved' ? 'emerald' : plan.status === 'Pending' ? 'amber' : 'red'}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Route Preview Panel */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          {selected && (
            <>
              <div className="pb-3 border-b border-slate-100">
                <h3 className="text-sm font-semibold text-[#0F172A]">Proposed Route: {selected.repName}</h3>
                <p className="text-xs text-slate-500 mt-0.5">{selected.hq} · {selected.beat}</p>
              </div>
              <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-slate-200 flex items-center gap-3 text-xs text-slate-700">
                <MapPin className="w-5 h-5 text-[#0D9488] shrink-0" />
                <div>
                  <p className="font-semibold text-slate-900">{selected.distanceKm} km planned route</p>
                  <p className="text-slate-500">{selected.doctorsPlanned} target Core A+/A specialists</p>
                </div>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Travel Class</span>
                  <span className="font-medium text-slate-900">{selected.travelClass}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Date Range</span>
                  <span className="font-medium text-slate-900">{selected.dateRange}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Estimated Expense</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">{formatInr(selected.estimatedExpense)}</span>
                </div>
                <div className="pt-2 border-t border-slate-100">
                  <span className="block text-slate-500 mb-1">Field Notes</span>
                  <p className="text-slate-700 leading-relaxed">{selected.notes}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => reviewTourPlan(selected.id, 'Approved')}
                  className="py-2 px-3 text-xs font-medium text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg flex items-center justify-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" /> Approve
                </button>
                <button
                  type="button"
                  onClick={() => reviewTourPlan(selected.id, 'Revision Requested')}
                  className="py-2 px-3 text-xs font-medium text-amber-800 bg-white border border-amber-200 hover:bg-amber-50 rounded-lg flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Request Revision
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
