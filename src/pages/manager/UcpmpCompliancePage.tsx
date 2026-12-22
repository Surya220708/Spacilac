import { useState } from 'react';
import { Download, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SKU_METRICS } from '../../data/seedData';
import { exportRowsToCsv } from '../../utils/sfaLogic';
import { KpiCard, StatusText } from '../../components/UiPrimitives';

export function UcpmpCompliancePage() {
  const { doctors, complianceLogs, logAuditExport, globalSearch } = useApp();
  const [filter, setFilter] = useState<'all' | 'warning' | 'blocked'>('all');

  const q = globalSearch.trim().toLowerCase();
  const filteredDoctors = doctors.filter((d) => {
    if (filter === 'warning' && (d.annualPacksDispensed < 11 || d.annualPacksDispensed >= 12)) return false;
    if (filter === 'blocked' && d.annualPacksDispensed < 12) return false;
    if (q && !d.name.toLowerCase().includes(q) && !d.focusBrand.toLowerCase().includes(q)) return false;
    return true;
  });

  const totalDispensed = SKU_METRICS.reduce((s, k) => s + k.samplesDispensed, 0);
  const totalCap = SKU_METRICS.reduce((s, k) => s + k.brandSampleCap, 0);
  const intercepts = complianceLogs.filter((l) => l.type === 'Hard-Stop Intercept').length;

  const handleExport = async () => {
    exportRowsToCsv(
      'ucpmp-dop-audit-report.csv',
      ['Doctor', 'Specialty', 'HQ', 'Beat', 'Focus Brand', 'Dispensed', 'Annual Quota', 'Status'],
      doctors.map((d) => [
        d.name,
        d.specialty,
        d.hq,
        d.beat,
        d.focusBrand,
        d.annualPacksDispensed,
        d.annualQuota,
        d.annualPacksDispensed >= 12 ? 'Hard-Blocked' : d.annualPacksDispensed >= 11 ? 'Warning' : 'Compliant',
      ])
    );
    await logAuditExport('DoP UCPMP Audit Report');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#0F172A]">UCPMP Compliance Guardrails & Audit Logs</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Department of Pharmaceuticals (DoP) sample caps (12 packs/dr/yr), ₹1,000 promo limit & mandatory audit exports
          </p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="px-3.5 py-2 text-xs font-medium text-white bg-[#0D9488] rounded-lg hover:bg-[#0F766E] flex items-center gap-1.5 whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          DoP Audit Report Export
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Annual Sample Limit Enforcement"
          value="100% Compliant"
          subtext="Hard limit: 12 packs/doctor/year active"
          accent="emerald"
        />
        <KpiCard
          label="Total Samples Dispensed"
          value={`${totalDispensed.toLocaleString('en-IN')} / ${totalCap.toLocaleString('en-IN')}`}
          subtext={`${Math.round((totalDispensed / totalCap) * 100)}% of regional annual cap`}
          accent="teal"
        />
        <KpiCard
          label="Critical Hard-Stop Intercepts"
          value={`${intercepts} Intercepts`}
          subtext="13th sample attempts automatically blocked"
          accent={intercepts > 0 ? 'amber' : 'emerald'}
        />
        <KpiCard
          label="Avg Promo Value / HCP"
          value="₹342 / HCP"
          subtext="Strictly below ₹1,000 DoP reminder cap"
          accent="emerald"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* Doctor Quota Audit Table */}
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#0F172A]">Doctor Sample Quota Audit Trail</h3>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md ${filter === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
              >
                All ({doctors.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter('warning')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md ${filter === 'warning' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
              >
                11/12 Warning
              </button>
              <button
                type="button"
                onClick={() => setFilter('blocked')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md ${filter === 'blocked' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
              >
                Hard-Blocked (12)
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-medium text-slate-500 bg-[#F8FAFC]">
                  <th className="py-3 px-4">Doctor Name</th>
                  <th className="py-3 px-4">Specialty</th>
                  <th className="py-3 px-4">Focus Brand</th>
                  <th className="py-3 px-4 text-right">Dispensed</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {filteredDoctors.map((docItem) => {
                  const pct = Math.round((docItem.annualPacksDispensed / docItem.annualQuota) * 100);
                  const blocked = docItem.annualPacksDispensed >= 12;
                  const warn = docItem.annualPacksDispensed === 11;
                  return (
                    <tr key={docItem.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                        {docItem.name}
                        <span className="block text-[11px] font-normal text-slate-500">{docItem.hq} · {docItem.beat}</span>
                      </td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{docItem.specialty}</td>
                      <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{docItem.focusBrand}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                        {docItem.annualPacksDispensed} / {docItem.annualQuota} ({pct}%)
                      </td>
                      <td className="py-3 px-4">
                        <StatusText
                          label={blocked ? 'Hard-Blocked · 12/12' : warn ? 'Warning · 1 Pack Left' : 'Compliant · Safe'}
                          tone={blocked ? 'red' : warn ? 'amber' : 'emerald'}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Sample Allocation & Recent Intercepts */}
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#0F172A]">Sample Allocation by Brand</h3>
            <div className="space-y-3.5">
              {SKU_METRICS.slice(0, 5).map((sku) => {
                const pct = Math.min(100, Math.round((sku.samplesDispensed / sku.brandSampleCap) * 100));
                return (
                  <div key={sku.brandName}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-medium text-slate-900">{sku.brandName}</span>
                      <span className="font-mono tabular-nums text-slate-600">
                        {sku.samplesDispensed.toLocaleString('en-IN')} / {sku.brandSampleCap.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-[#0D9488] rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-[#0F172A] mb-3">Live Compliance Audit Feed</h3>
            <div className="space-y-3 max-h-72 overflow-y-auto">
              {complianceLogs.slice(0, 8).map((log) => (
                <div key={log.id} className="pb-3 border-b border-slate-100 last:border-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-900 flex items-center gap-1.5">
                      {log.type === 'Hard-Stop Intercept' ? (
                        <ShieldAlert className="w-3.5 h-3.5 text-red-600" />
                      ) : (
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      )}
                      {log.type}
                    </span>
                    <span className="text-[11px] text-slate-400">{log.hq}</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{log.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
