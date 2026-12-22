import { useState } from 'react';
import { Check, CheckCheck, MapPin, MessageSquareWarning } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { EmptyState, KpiCard, StatusText } from '../../components/UiPrimitives';

export function DcrApprovalsPage() {
  const { dcrs, reviewDcr, approveAllPendingDcrs, globalSearch } = useApp();
  const [filter, setFilter] = useState<'Pending' | 'All' | 'Approved' | 'Query'>('Pending');
  const [selectedId, setSelectedId] = useState<string | null>(dcrs[0]?.id || null);
  const [managerNote, setManagerNote] = useState('');

  const q = globalSearch.trim().toLowerCase();
  const filtered = dcrs.filter((d) => {
    if (filter !== 'All' && d.status !== filter) return false;
    if (
      q &&
      !d.repName.toLowerCase().includes(q) &&
      !d.doctorName.toLowerCase().includes(q) &&
      !d.hq.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  const selected = filtered.find((d) => d.id === selectedId) || filtered[0] || null;
  const pendingCount = dcrs.filter((d) => d.status === 'Pending').length;
  const approvedCount = dcrs.filter((d) => d.status === 'Approved').length;
  const totalSamples = dcrs.reduce((s, d) => s + d.samplesDispensed, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#0F172A]">DCR Review & Approval Center</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Verify daily call reports with Voice-to-DCR transcripts, clinic GPS dwell time, and sample deductions
          </p>
        </div>
        <button
          type="button"
          disabled={pendingCount === 0}
          onClick={approveAllPendingDcrs}
          className="px-3.5 py-2 text-xs font-medium text-white bg-[#0D9488] rounded-lg hover:bg-[#0F766E] disabled:opacity-50 flex items-center gap-1.5 whitespace-nowrap"
        >
          <CheckCheck className="w-3.5 h-3.5" />
          Approve All Pending ({pendingCount})
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard label="Pending DCRs" value={`${pendingCount} Pending`} subtext={`${approvedCount} already approved`} accent={pendingCount > 0 ? 'amber' : 'emerald'} />
        <KpiCard label="DCR Submission Rate" value="91.7%" subtext="On-time before 7 PM field cutoff" accent="teal" />
        <KpiCard label="Geo-Verified Calls" value="100%" subtext="Clinic dwell threshold met" accent="emerald" />
        <KpiCard label="Sample Packs Audited" value={`${totalSamples} Packs`} subtext="Matched against UCPMP ledger" accent="emerald" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
        {/* Queue Table */}
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#0F172A]">DCR Approvals Queue</h3>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['Pending', 'Approved', 'Query', 'All'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md ${
                    filter === tab ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              title="No DCR reports in this filter"
              description="All daily call reports matching this view have been processed."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-medium text-slate-500 bg-[#F8FAFC]">
                    <th className="py-3 px-4">Representative</th>
                    <th className="py-3 px-4">Doctor</th>
                    <th className="py-3 px-4">Samples</th>
                    <th className="py-3 px-4">GPS Dwell</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[13px]">
                  {filtered.map((item) => {
                    const active = selected?.id === item.id;
                    return (
                      <tr
                        key={item.id}
                        onClick={() => setSelectedId(item.id)}
                        className={`cursor-pointer transition-colors ${active ? 'bg-teal-50/70' : 'hover:bg-slate-50'}`}
                      >
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="font-medium text-slate-900">{item.repName}</span>
                          <span className="block text-[11px] text-slate-500">{item.hq} · {item.beat}</span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="text-slate-900">{item.doctorName}</span>
                          <span className="block text-[11px] text-slate-500">{item.clinic}</span>
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                          {item.samplesDispensed} ({item.sampleBrand})
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-emerald-700 whitespace-nowrap">
                          {item.dwellMin} min · Verified
                        </td>
                        <td className="py-3 px-4">
                          <StatusText
                            label={item.status}
                            tone={item.status === 'Approved' ? 'emerald' : item.status === 'Pending' ? 'amber' : 'red'}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Split-Screen Inspector */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          {selected ? (
            <div className="space-y-4">
              <div className="pb-3 border-b border-slate-100">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#0F172A]">{selected.repName}</h3>
                  <StatusText
                    label={selected.status}
                    tone={selected.status === 'Approved' ? 'emerald' : selected.status === 'Pending' ? 'amber' : 'red'}
                  />
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{selected.hq} · {selected.beat}</p>
              </div>

              <div>
                <p className="text-[11px] font-medium text-slate-500 mb-1">Voice-to-DCR Transcript ({selected.language})</p>
                <p className="text-xs text-slate-800 bg-[#F8FAFC] border border-slate-200 rounded-lg p-3 leading-relaxed">
                  "{selected.transcript}"
                </p>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Doctor & Clinic</span>
                  <span className="font-medium text-slate-900 text-right">{selected.doctorName} · {selected.clinic}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Brands Detailed</span>
                  <span className="font-medium text-slate-900 text-right">{selected.brandsDetailed.join(', ')}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Samples Dispensed</span>
                  <span className="font-mono tabular-nums text-slate-900">{selected.samplesDispensed} × {selected.sampleBrand}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">GPS Verification</span>
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                    <MapPin className="w-3.5 h-3.5" /> {selected.dwellMin} min dwell matched
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Next Follow-Up</span>
                  <span className="text-slate-900">{selected.followUpDate}</span>
                </div>
              </div>

              <div>
                <label htmlFor="manager-note" className="block text-[11px] font-medium text-slate-500 mb-1">
                  Manager Review Note (Optional)
                </label>
                <input
                  id="manager-note"
                  type="text"
                  value={managerNote}
                  onChange={(e) => setManagerNote(e.target.value)}
                  placeholder="Add remark before approval or query..."
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D9488]/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={async () => {
                    await reviewDcr(selected.id, 'Approved', managerNote || undefined);
                    setManagerNote('');
                  }}
                  className="py-2 px-3 text-xs font-medium text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg flex items-center justify-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" /> Approve DCR
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await reviewDcr(selected.id, 'Query', managerNote || 'Please re-confirm sample strip count.');
                    setManagerNote('');
                  }}
                  className="py-2 px-3 text-xs font-medium text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg flex items-center justify-center gap-1.5"
                >
                  <MessageSquareWarning className="w-3.5 h-3.5" /> Send Query
                </button>
              </div>
            </div>
          ) : (
            <EmptyState title="Select a DCR" description="Click any call report row to inspect its transcript, samples, and GPS proof." />
          )}
        </div>
      </div>
    </div>
  );
}
