import { useState } from 'react';
import { Award, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { calculateIncentiveSlab, formatAchievementPct, formatInr } from '../../utils/sfaLogic';
import { KpiCard, StatusText } from '../../components/UiPrimitives';

export function IncentivesLeaderboardPage() {
  const { reps, pushToast, globalSearch } = useApp();
  const [zoneFilter, setZoneFilter] = useState('All');

  const q = globalSearch.trim().toLowerCase();
  const ranked = [...reps]
    .map((r) => {
      const pct = formatAchievementPct(r.monthlyAchievedL, r.monthlyTargetL);
      const slab = calculateIncentiveSlab(pct);
      return { ...r, pct, slab };
    })
    .filter((r) => {
      if (zoneFilter !== 'All' && r.zone !== zoneFilter) return false;
      if (q && !r.name.toLowerCase().includes(q) && !r.hq.toLowerCase().includes(q)) return false;
      return true;
    })
    .sort((a, b) => b.pct - a.pct);

  const topRep = ranked[0];
  const avgPct = ranked.reduce((s, r) => s + r.pct, 0) / Math.max(1, ranked.length);
  const totalPayout = ranked.reduce((s, r) => s + r.slab.estimatedInr, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#0F172A]">Target Achievement & Rep Incentives Leaderboard</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Transparent rankings tying sales target attainment, field scores, and UCPMP compliance to payout slabs
          </p>
        </div>
        <button
          type="button"
          onClick={() => pushToast(`Monthly payout batch queued for ${ranked.length} reps (${formatInr(totalPayout)}).`, 'success')}
          className="px-3.5 py-2 text-xs font-medium text-white bg-[#0D9488] rounded-lg hover:bg-[#0F766E] flex items-center gap-1.5"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          Process Monthly Payout
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Top Representative"
          value={topRep ? `${topRep.name}` : '—'}
          subtext={topRep ? `${topRep.pct}% achieved · ${topRep.hq}` : 'No records'}
          accent="teal"
        />
        <KpiCard label="Avg Territory Achievement" value={`${avgPct.toFixed(1)}%`} subtext="+2.1% MoM across active territories" accent="emerald" />
        <KpiCard label="Total Projected Incentives" value={formatInr(totalPayout)} subtext="UCPMP & DCR gate verified" accent="teal" />
        <KpiCard label="Top Area HQ" value="Guwahati HQ" subtext="118.3% achievement · Territory 04" accent="emerald" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#0F172A]">Representative Performance Leaderboard</h3>
            <select
              aria-label="Filter by zone"
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value)}
              className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
            >
              <option value="All">All India Zones</option>
              <option value="Northeast">Northeast</option>
              <option value="West">West</option>
              <option value="North">North</option>
              <option value="South">South</option>
              <option value="East">East</option>
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-medium text-slate-500 bg-[#F8FAFC]">
                  <th className="py-3 px-4">Rank</th>
                  <th className="py-3 px-4">Representative</th>
                  <th className="py-3 px-4 text-right">Target</th>
                  <th className="py-3 px-4 text-right">Achieved</th>
                  <th className="py-3 px-4 text-right">Score</th>
                  <th className="py-3 px-4 text-right">Payout</th>
                  <th className="py-3 px-4">Tier</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {ranked.map((r, idx) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono tabular-nums font-semibold text-slate-700">#{idx + 1}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="font-medium text-slate-900">{r.name}</span>
                      <span className="block text-[11px] text-slate-500">{r.hq} · {r.zone}</span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">₹{r.monthlyTargetL.toFixed(1)} L</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                      ₹{r.monthlyAchievedL.toFixed(2)} L ({r.pct}%)
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">{r.fieldScore.toFixed(1)}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#0F766E] font-medium">
                      {formatInr(r.slab.estimatedInr)}
                    </td>
                    <td className="py-3 px-4">
                      <StatusText
                        label={r.slab.tier}
                        tone={r.slab.tier === 'Gold Elite' ? 'teal' : r.slab.tier === 'Gold Tier' ? 'emerald' : r.slab.tier === 'Silver Tier' ? 'sky' : 'amber'}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-[#0D9488]" />
            <h3 className="text-sm font-semibold text-[#0F172A]">Incentive Slab Rules</h3>
          </div>
          <div className="space-y-3 text-xs">
            {[
              { band: '115%+ Achievement', mult: '2.5x Accelerator · ₹18,500', desc: 'Gold Elite tier' },
              { band: '105% – 115%', mult: '1.8x Payout · ₹14,200', desc: 'Gold tier' },
              { band: '95% – 105%', mult: 'Standard · ₹8,500', desc: 'Silver tier' },
              { band: '< 95%', mult: 'Base · ₹5,200', desc: 'Bronze tier' },
            ].map((s) => (
              <div key={s.band} className="p-3 rounded-lg bg-[#F8FAFC] border border-slate-200">
                <div className="flex justify-between font-semibold text-slate-900">
                  <span>{s.band}</span>
                  <span className="text-[#0F766E] font-mono tabular-nums">{s.desc}</span>
                </div>
                <p className="text-slate-600 mt-1">{s.mult}</p>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed pt-2 border-t border-slate-100">
            Compliance payout gate: &gt;95% DCR submission and 100% UCPMP sample cap compliance required before disbursal.
          </p>
        </div>
      </div>
    </div>
  );
}
