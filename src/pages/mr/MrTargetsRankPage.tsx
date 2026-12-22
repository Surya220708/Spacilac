import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SIX_MONTH_REGIONAL_SALES, SKU_METRICS } from '../../data/seedData';
import { exportRowsToCsv, formatAchievementPct } from '../../utils/sfaLogic';
import { KpiCard, StatusText } from '../../components/UiPrimitives';

export function MrTargetsRankPage() {
  const { reps, logAuditExport } = useApp();
  const ghyReps = [...reps]
    .filter((r) => r.zone === 'Northeast')
    .sort((a, b) => formatAchievementPct(b.monthlyAchievedL, b.monthlyTargetL) - formatAchievementPct(a.monthlyAchievedL, a.monthlyTargetL));

  const handleDownloadCard = async () => {
    exportRowsToCsv(
      'rajesh-kumar-performance-card.csv',
      ['Brand', 'Monthly Target (L)', 'Achieved (L)', 'Packs Sold', 'Achievement %'],
      SKU_METRICS.slice(0, 5).map((s) => [
        s.brandName,
        s.mrTargetL,
        s.mrAchievedL,
        s.mrPacksSold,
        formatAchievementPct(s.mrAchievedL, s.mrTargetL),
      ])
    );
    await logAuditExport('Personal Performance Card');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#0F172A]">My Sales Targets, Incentives & Territory Rank</h2>
          <p className="text-xs text-slate-500 mt-0.5">Rajesh Kumar · Guwahati HQ (Territory 04) · December 2026</p>
        </div>
        <button
          type="button"
          onClick={handleDownloadCard}
          className="px-3.5 py-2 text-xs font-medium text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg flex items-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" />
          Download Performance Card
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard label="My Monthly Sales" value="₹12.42 L" subtext="Target ₹10.50 L · 118.3% achieved" accent="teal" />
        <KpiCard label="My Territory Rank" value="#1 of 6" subtext="Gold Elite · President Club" accent="emerald" />
        <KpiCard label="Projected Dec Incentive" value="₹18,500" subtext="115%+ Accelerator unlocked" accent="emerald" />
        <KpiCard label="My Field Score" value="94.2 / 100" subtext="Top 2% in Guwahati Region" accent="teal" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        <div className="xl:col-span-2 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h3 className="text-sm font-semibold text-[#0F172A]">My Brand-Wise Target vs Achievement</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-medium text-slate-500 bg-[#F8FAFC]">
                    <th className="py-3 px-4">Brand Name</th>
                    <th className="py-3 px-4 text-right">Target</th>
                    <th className="py-3 px-4 text-right">Achieved</th>
                    <th className="py-3 px-4 text-right">Packs Sold</th>
                    <th className="py-3 px-4">Progress</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[13px]">
                  {SKU_METRICS.slice(0, 5).map((s) => {
                    const pct = formatAchievementPct(s.mrAchievedL, s.mrTargetL);
                    return (
                      <tr key={s.brandName} className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-medium text-slate-900">{s.brandName}</td>
                        <td className="py-3 px-4 text-right tabular-nums whitespace-nowrap text-slate-600">₹{s.mrTargetL.toFixed(2)} L</td>
                        <td className="py-3 px-4 text-right tabular-nums whitespace-nowrap font-semibold text-slate-900">₹{s.mrAchievedL.toFixed(2)} L</td>
                        <td className="py-3 px-4 text-right tabular-nums whitespace-nowrap text-slate-700">{s.mrPacksSold.toLocaleString('en-IN')}</td>
                        <td className="py-3 px-4 min-w-[140px]">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div className="h-full bg-[#0D9488] rounded-full" style={{ width: `${Math.min(100, pct)}%` }} />
                            </div>
                            <span className="text-xs tabular-nums text-emerald-700 font-semibold w-12 text-right">{pct}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-[#0F172A]">6-Month Personal Sales Trend (Jul – Dec 2026)</h3>
            <div className="h-52 w-full mt-3">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={SIX_MONTH_REGIONAL_SALES} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="mrSalesGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0D9488" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#0D9488" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(val) => [`₹${val} L`, 'Personal Sales']} />
                  <Area type="monotone" dataKey="mrSales" stroke="#0D9488" strokeWidth={2.5} fill="url(#mrSalesGrad)" isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#0F172A]">Northeast Territory Leaderboard</h3>
            <div className="divide-y divide-slate-100">
              {ghyReps.slice(0, 6).map((r, idx) => (
                <div key={r.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono tabular-nums font-semibold text-slate-500 w-5">#{idx + 1}</span>
                    <span className="font-medium text-slate-900 truncate">{r.name}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono tabular-nums text-slate-700">{formatAchievementPct(r.monthlyAchievedL, r.monthlyTargetL)}%</span>
                    <StatusText label={r.tier.split(' ')[0]} tone={idx === 0 ? 'teal' : 'slate'} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#0F172A]">My Field Score Breakdown (94.2/100)</h3>
            {[
              { label: 'Call Compliance', score: '24.8 / 25', pct: 99.2 },
              { label: 'Sales Target', score: '35 / 35', pct: 100 },
              { label: 'RCPA Audits', score: '19.8 / 20', pct: 99 },
              { label: 'Brand Focus', score: '18.6 / 20', pct: 93 },
            ].map((row) => (
              <div key={row.label}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-700">{row.label}</span>
                  <span className="font-mono tabular-nums font-medium text-slate-900">{row.score}</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-[#0D9488] rounded-full" style={{ width: `${row.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
