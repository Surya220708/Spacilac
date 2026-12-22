import { PackageCheck, Plus, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { KpiCard, StatusText } from '../../components/UiPrimitives';

export function MrSampleBagPage() {
  const { sampleInventory, doctors, requestSampleRefill, acknowledgeSampleDispatch } = useApp();

  const totalInHand = sampleInventory.reduce((s, b) => s + b.inHand, 0);
  const totalDispensed = sampleInventory.reduce((s, b) => s + b.dispensed, 0);
  const lowCount = sampleInventory.filter((b) => b.status === 'Low Stock').length;

  const watchlist = [...doctors]
    .sort((a, b) => b.annualPacksDispensed - a.annualPacksDispensed)
    .slice(0, 4);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#0F172A]">My Sample Bag & UCPMP Guardrails</h2>
          <p className="text-xs text-slate-500 mt-0.5">Real-time batch tracking, depot refill requests, and annual sample cap protection</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => acknowledgeSampleDispatch(sampleInventory[1]?.id || sampleInventory[0].id, 30)}
            className="px-3.5 py-2 text-xs font-medium text-[#0F172A] bg-white border border-slate-200 rounded-lg hover:bg-slate-50 flex items-center gap-1.5"
          >
            <PackageCheck className="w-3.5 h-3.5 text-[#0D9488]" /> Acknowledge Depot Dispatch (+30)
          </button>
          <button
            type="button"
            onClick={() => {
              const low = sampleInventory.find((b) => b.status === 'Low Stock') || sampleInventory[0];
              if (low) void requestSampleRefill(low.id);
            }}
            className="px-3.5 py-2 text-xs font-medium text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Request Sample Refill
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard label="Units In Hand" value={`${totalInHand} Units`} subtext="Batch-tracked & reconciled" accent="teal" />
        <KpiCard label="Dispensed This Month" value={`${totalDispensed} Units`} subtext="100% linked to verified DCRs" accent="emerald" />
        <KpiCard label="UCPMP Compliance Status" value="100% Safe" subtext="Zero policy violations" accent="emerald" />
        <KpiCard label="Low Stock Alerts" value={`${lowCount} SKU`} subtext={lowCount > 0 ? 'Replenishment recommended' : 'All batches healthy'} accent={lowCount > 0 ? 'amber' : 'emerald'} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="text-sm font-semibold text-[#0F172A]">My Sample & Input Ledger</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-medium text-slate-500 bg-[#F8FAFC]">
                  <th className="py-3 px-4">Item & Pack</th>
                  <th className="py-3 px-4">Batch No.</th>
                  <th className="py-3 px-4 text-right">Received</th>
                  <th className="py-3 px-4 text-right">Dispensed</th>
                  <th className="py-3 px-4 text-right">In Hand</th>
                  <th className="py-3 px-4">Expiry</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {sampleInventory.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="font-medium text-slate-900">{b.brandName}</span>
                      <span className="block text-[11px] text-slate-500">{b.packLabel}</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600">{b.batchNo}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">{b.received}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">{b.dispensed}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">{b.inHand}</td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{b.expiryDate}</td>
                    <td className="py-3 px-4">
                      <StatusText
                        label={b.status}
                        tone={b.status === 'In Stock' ? 'emerald' : b.status === 'Low Stock' ? 'amber' : 'teal'}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-semibold text-[#0F172A]">UCPMP Annual Cap Watchlist</h3>
          <p className="text-xs text-slate-500">Doctors approaching or hitting the 12 packs/dr/year legal ceiling</p>
          <div className="space-y-4">
            {watchlist.map((d) => {
              const pct = Math.min(100, Math.round((d.annualPacksDispensed / d.annualQuota) * 100));
              const blocked = d.annualPacksDispensed >= 12;
              const warn = d.annualPacksDispensed === 11;
              return (
                <div key={d.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-900 flex items-center gap-1">
                      {blocked ? <ShieldAlert className="w-3.5 h-3.5 text-red-600" /> : <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />}
                      {d.name}
                    </span>
                    <StatusText
                      label={blocked ? 'Hard Stop Active' : warn ? '1 Pack Left' : 'Safe'}
                      tone={blocked ? 'red' : warn ? 'amber' : 'emerald'}
                    />
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${blocked ? 'bg-red-500' : warn ? 'bg-amber-500' : 'bg-[#0D9488]'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-[11px] font-mono tabular-nums text-slate-500">
                    {d.annualPacksDispensed} / {d.annualQuota} packs · {d.focusBrand}
                  </p>
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-slate-500 pt-3 border-t border-slate-100 leading-relaxed">
            Brand reminders capped at ₹1,000 per HCP under Department of Pharmaceuticals UCPMP guidelines.
          </p>
        </div>
      </div>
    </div>
  );
}
