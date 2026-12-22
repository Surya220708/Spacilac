import { useState } from 'react';
import { Check, CheckCheck, PauseCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatInr } from '../../utils/sfaLogic';
import { KpiCard, StatusText } from '../../components/UiPrimitives';

export function ExpenseApprovalsPage() {
  const { expenses, reviewExpense, approveAllExpenses, globalSearch } = useApp();
  const [selectedId, setSelectedId] = useState<string | null>(expenses[0]?.id || null);

  const q = globalSearch.trim().toLowerCase();
  const filtered = expenses.filter(
    (e) =>
      !q ||
      e.repName.toLowerCase().includes(q) ||
      e.hq.toLowerCase().includes(q) ||
      e.expenseType.toLowerCase().includes(q)
  );
  const selected = filtered.find((e) => e.id === selectedId) || filtered[0] || null;
  const pendingCount = expenses.filter((e) => e.status === 'Pending').length;
  const totalAmount = expenses.reduce((s, e) => s + e.amount, 0);
  const totalKm = expenses.reduce((s, e) => s + e.gpsDistanceKm, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#0F172A]">Field Expense & Travel Allowance Approvals</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Every rupee claimed cross-verified against actual GPS mileage and verified doctor visits
          </p>
        </div>
        <button
          type="button"
          disabled={pendingCount === 0}
          onClick={approveAllExpenses}
          className="px-3.5 py-2 text-xs font-medium text-white bg-[#0D9488] rounded-lg hover:bg-[#0F766E] disabled:opacity-50 flex items-center gap-1.5"
        >
          <CheckCheck className="w-3.5 h-3.5" />
          Batch Approve Pending ({pendingCount})
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard label="Pending Expense Claims" value={`${pendingCount} Claims`} subtext="Awaiting RM review" accent={pendingCount > 0 ? 'amber' : 'emerald'} />
        <KpiCard label="Total Claimed Amount" value={formatInr(totalAmount)} subtext="Within monthly territory budget" accent="teal" />
        <KpiCard label="GPS Distance Audited" value={`${totalKm.toFixed(1)} km`} subtext="Matched to tracked mobile routes" accent="emerald" />
        <KpiCard label="Auto-Verified TA Match" value="99.6%" subtext="Zero suspicious mileage variance" accent="emerald" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="text-sm font-semibold text-[#0F172A]">Pending Expense Claims Ledger</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-medium text-slate-500 bg-[#F8FAFC]">
                  <th className="py-3 px-4">Representative</th>
                  <th className="py-3 px-4">Period</th>
                  <th className="py-3 px-4">Expense Type</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-right">GPS Match</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {filtered.map((exp) => (
                  <tr
                    key={exp.id}
                    onClick={() => setSelectedId(exp.id)}
                    className={`cursor-pointer ${selected?.id === exp.id ? 'bg-teal-50/70' : 'hover:bg-slate-50'}`}
                  >
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="font-medium text-slate-900">{exp.repName}</span>
                      <span className="block text-[11px] text-slate-500">{exp.hq}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{exp.claimPeriod}</td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{exp.expenseType}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {formatInr(exp.amount)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700">
                      {exp.gpsMatchPct}% ({exp.gpsDistanceKm} km)
                    </td>
                    <td className="py-3 px-4">
                      <StatusText
                        label={exp.status}
                        tone={exp.status === 'Approved' ? 'emerald' : exp.status === 'Pending' ? 'amber' : 'red'}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          {selected && (
            <>
              <div className="pb-3 border-b border-slate-100">
                <h3 className="text-sm font-semibold text-[#0F172A]">Claim Detail: {selected.repName}</h3>
                <p className="text-xs text-slate-500 mt-0.5">{selected.hq} · {selected.claimPeriod}</p>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Claim Category</span>
                  <span className="font-medium text-slate-900">{selected.expenseType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Claimed</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">{formatInr(selected.amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Tracked GPS Mileage</span>
                  <span className="font-mono tabular-nums text-emerald-700">{selected.gpsDistanceKm} km ({selected.gpsMatchPct}% match)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Doctor Calls Verified</span>
                  <span className="font-mono tabular-nums text-slate-900">{selected.doctorsCalled}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Chemist RCPA Verified</span>
                  <span className="font-mono tabular-nums text-slate-900">{selected.chemistsAudited}</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => reviewExpense(selected.id, 'Approved')}
                  className="py-2 px-3 text-xs font-medium text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg flex items-center justify-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" /> Approve Claim
                </button>
                <button
                  type="button"
                  onClick={() => reviewExpense(selected.id, 'On Hold')}
                  className="py-2 px-3 text-xs font-medium text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg flex items-center justify-center gap-1.5"
                >
                  <PauseCircle className="w-3.5 h-3.5" /> Hold Claim
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
