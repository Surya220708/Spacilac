import { useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SIX_MONTH_REGIONAL_SALES, SKU_METRICS } from '../../data/seedData';
import { exportRowsToCsv, formatAchievementPct } from '../../utils/sfaLogic';
import { KpiCard } from '../../components/UiPrimitives';

export function SkuPerformancePage() {
  const { logAuditExport } = useApp();
  const [viewMode, setViewMode] = useState<'sku' | 'therapy'>('sku');

  const totalTarget = SKU_METRICS.reduce((s, k) => s + k.targetMtdL, 0);
  const totalAchieved = SKU_METRICS.reduce((s, k) => s + k.achievedMtdL, 0);

  const therapySummary = ['Hepatology', 'Gastroenterology', 'Clinical Nutrition'].map((therapy) => {
    const group = SKU_METRICS.filter((k) => k.therapy === therapy);
    const achieved = group.reduce((s, g) => s + g.achievedMtdL, 0);
    const target = group.reduce((s, g) => s + g.targetMtdL, 0);
    const share = Math.round((achieved / totalAchieved) * 1000) / 10;
    return { therapy, achieved, target, share };
  });

  const handleExport = async () => {
    exportRowsToCsv(
      'sku-performance-dec2026.csv',
      ['Brand', 'Molecule', 'Therapy', 'Target (L)', 'Achieved (L)', 'Volume Packs', 'Achievement %'],
      SKU_METRICS.map((k) => [
        k.brandName,
        k.molecule,
        k.therapy,
        k.targetMtdL,
        k.achievedMtdL,
        k.volumePacks,
        formatAchievementPct(k.achievedMtdL, k.targetMtdL),
      ])
    );
    await logAuditExport('Product & SKU Performance Report');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#0F172A] dark:text-white">Product & SKU Performance Analytics</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Brand-wise sales velocity across Hepatology, Gastroenterology, and Clinical Nutrition
          </p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="px-3.5 py-2 text-xs font-medium text-[#0F172A] dark:text-white bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" />
          Export Brand Analytics
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard label="Regional Monthly Sales" value={`₹${(totalAchieved / 100).toFixed(2)} Cr`} subtext={`Target ₹${(totalTarget / 100).toFixed(2)} Cr (${formatAchievementPct(totalAchieved, totalTarget)}%)`} accent="teal" sparkline={[0.84, 0.91, 1.02, 1.08, 1.12, 1.18]} />
        <KpiCard label="Top Brand: Adehep-400" value="₹52.40 L" subtext="44.4% of regional revenue · +8.2% growth" accent="emerald" sparkline={[36, 40, 44, 47, 50, 52.4]} />
        <KpiCard label="Rx Conversion Rate" value="74.2%" subtext="Primary to secondary stockist conversion" accent="emerald" sparkline={[68, 69.5, 71, 72.1, 73.4, 74.2]} />
        <KpiCard label="Active Prescribers" value="784 HCPs" subtext="82.3% of assigned physician universe" accent="teal" sparkline={[710, 728, 744, 761, 773, 784]} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        <div className="xl:col-span-2 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">Brand & SKU Matrix (December 2026)</h3>
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode('sku')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md ${viewMode === 'sku' ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}
              >
                SKU View
              </button>
              <button
                type="button"
                onClick={() => setViewMode('therapy')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md ${viewMode === 'therapy' ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}
              >
                Therapy View
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            {viewMode === 'sku' ? (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-[#F8FAFC] dark:bg-[#0D1322]">
                    <th className="py-3 px-4">Brand</th>
                    <th className="py-3 px-4">Therapy</th>
                    <th className="py-3 px-4 text-right">Target (MTD)</th>
                    <th className="py-3 px-4 text-right">Achieved (MTD)</th>
                    <th className="py-3 px-4 text-right">Volume</th>
                    <th className="py-3 px-4">Progress</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-[13px]">
                  {SKU_METRICS.map((sku) => {
                    const pct = formatAchievementPct(sku.achievedMtdL, sku.targetMtdL);
                    return (
                      <tr key={sku.brandName} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="font-medium text-slate-900 dark:text-white">{sku.brandName}</span>
                          <span className="block text-[11px] text-slate-500 dark:text-slate-400">{sku.molecule}</span>
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">{sku.therapy}</td>
                        <td className="py-3 px-4 text-right tabular-nums whitespace-nowrap text-slate-700 dark:text-slate-300">₹{sku.targetMtdL.toFixed(2)} L</td>
                        <td className="py-3 px-4 text-right tabular-nums whitespace-nowrap font-semibold text-slate-900 dark:text-white">₹{sku.achievedMtdL.toFixed(2)} L</td>
                        <td className="py-3 px-4 text-right tabular-nums whitespace-nowrap text-slate-600 dark:text-slate-400">{sku.volumePacks.toLocaleString('en-IN')}</td>
                        <td className="py-3 px-4 min-w-[140px]">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                              <div className="h-full bg-[#0D9488] rounded-full" style={{ width: `${Math.min(100, pct)}%` }} />
                            </div>
                            <span className="text-xs tabular-nums text-slate-700 dark:text-slate-300 w-11 text-right">{pct}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-[#F8FAFC] dark:bg-[#0D1322]">
                    <th className="py-3 px-4">Therapy Segment</th>
                    <th className="py-3 px-4 text-right">Target (L)</th>
                    <th className="py-3 px-4 text-right">Achieved (L)</th>
                    <th className="py-3 px-4 text-right">Revenue Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-[13px]">
                  {therapySummary.map((t) => (
                    <tr key={t.therapy}>
                      <td className="py-3.5 px-4 font-medium text-slate-900 dark:text-white">{t.therapy}</td>
                      <td className="py-3.5 px-4 text-right tabular-nums text-slate-700 dark:text-slate-300">₹{t.target.toFixed(2)} L</td>
                      <td className="py-3.5 px-4 text-right tabular-nums font-semibold text-slate-900 dark:text-white">₹{t.achieved.toFixed(2)} L</td>
                      <td className="py-3.5 px-4 text-right tabular-nums text-[#0F766E] dark:text-[#2DD4BF] font-semibold">{t.share}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="space-y-5">
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">6-Month Regional Sales Growth</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-3">Jul – Dec 2026 (₹ Lakhs)</p>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={SIX_MONTH_REGIONAL_SALES} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="tealGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0D9488" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#0D9488" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(val) => [`₹${val} L`, 'Sales']} />
                  <Area type="monotone" dataKey="sales" stroke="#0D9488" strokeWidth={2.5} fill="url(#tealGrad)" isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">Therapy Revenue Split</h3>
            {therapySummary.map((t) => (
              <div key={t.therapy}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium text-slate-800 dark:text-slate-200">{t.therapy}</span>
                  <span className="tabular-nums text-slate-600 dark:text-slate-400">{t.share}% · ₹{t.achieved.toFixed(1)} L</span>
                </div>
                <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full bg-[#0D9488] rounded-full" style={{ width: `${t.share}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
