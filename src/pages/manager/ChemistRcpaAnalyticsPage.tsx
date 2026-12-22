import { useState } from 'react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CheckCircle2, Download } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { exportRowsToCsv, formatInr } from '../../utils/sfaLogic';
import { KpiCard, StatusText } from '../../components/UiPrimitives';

const SHARE_DATA = [
  { name: 'Spacilac Adehep-400', share: 42, color: '#0D9488' },
  { name: 'Zydus Same-400', share: 31, color: '#64748B' },
  { name: 'Abbott Urso-300', share: 16, color: '#94A3B8' },
  { name: 'Others', share: 11, color: '#CBD5E1' },
];

export function ChemistRcpaAnalyticsPage() {
  const { rcpaAudits, logAuditExport, globalSearch } = useApp();
  const [selectedId, setSelectedId] = useState<string | null>(rcpaAudits[0]?.id || null);

  const q = globalSearch.trim().toLowerCase();
  const filtered = rcpaAudits.filter(
    (a) =>
      !q ||
      a.chemistName.toLowerCase().includes(q) ||
      a.hq.toLowerCase().includes(q) ||
      a.topCompetitor.toLowerCase().includes(q)
  );
  const selected = filtered.find((a) => a.id === selectedId) || filtered[0] || null;
  const avgShare = filtered.reduce((s, a) => s + a.spacilacShare, 0) / Math.max(1, filtered.length);
  const ocrCount = rcpaAudits.filter((a) => a.verificationMethod === 'OCR Verified').length;
  const totalInv = rcpaAudits.reduce((s, a) => s + a.invoiceTotal, 0);

  const handleExport = async () => {
    exportRowsToCsv(
      'chemist-rcpa-secondary-sales.csv',
      ['Chemist', 'HQ', 'Beat', 'Spacilac Share %', 'Top Competitor', 'Invoice #', 'Amount INR', 'Match %', 'Method'],
      rcpaAudits.map((a) => [
        a.chemistName,
        a.hq,
        a.beat,
        a.spacilacShare,
        a.topCompetitor,
        a.invoiceNo,
        a.invoiceTotal,
        a.stockistMatchPct,
        a.verificationMethod,
      ])
    );
    await logAuditExport('Chemist RCPA & Secondary Sales');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#0F172A]">Chemist RCPA & Secondary Sales Analytics</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Prescription share audits, OCR invoice extraction, and Marg ERP stockist reconciliation
          </p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="px-3.5 py-2 text-xs font-medium text-[#0F172A] bg-white border border-slate-200 rounded-lg hover:bg-slate-50 flex items-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" />
          Export Secondary Sales (CSV)
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard label="Total RCPA Audits" value={`${rcpaAudits.length} Audits`} subtext="100% assigned retail chemists covered" accent="teal" />
        <KpiCard label="Spacilac Rx Share (Avg)" value={`${avgShare.toFixed(1)}%`} subtext="+3.1% MoM lead in Guwahati & Dibrugarh" accent="emerald" />
        <KpiCard label="OCR Verified Invoices" value={`${ocrCount} Bills`} subtext="Matched against stockist dispatch" accent="emerald" />
        <KpiCard label="Audited Invoice Value" value={formatInr(totalInv)} subtext="98.2% average Marg ERP match" accent="teal" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="text-sm font-semibold text-[#0F172A]">Chemist RCPA Audit Ledger</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-medium text-slate-500 bg-[#F8FAFC]">
                  <th className="py-3 px-4">Chemist Name</th>
                  <th className="py-3 px-4">Area HQ</th>
                  <th className="py-3 px-4 text-right">Spacilac Share</th>
                  <th className="py-3 px-4">Top Competitor</th>
                  <th className="py-3 px-4">Bill Proof</th>
                  <th className="py-3 px-4">Last Audited</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {filtered.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => setSelectedId(item.id)}
                    className={`cursor-pointer ${selected?.id === item.id ? 'bg-teal-50/70' : 'hover:bg-slate-50'}`}
                  >
                    <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">{item.chemistName}</td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{item.hq} · {item.beat}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#0F766E]">
                      {item.spacilacShare.toFixed(1)}%
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      {item.topCompetitor} ({item.competitorShare}%)
                    </td>
                    <td className="py-3 px-4">
                      <StatusText
                        label={item.verificationMethod}
                        tone={item.verificationMethod === 'OCR Verified' ? 'emerald' : 'slate'}
                      />
                    </td>
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">{item.auditDate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-[#0F172A]">Prescription Share Breakdown</h3>
            <p className="text-xs text-slate-500 mt-0.5 mb-4">Adehep-400 vs key competitors in Guwahati HQ</p>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={SHARE_DATA} layout="vertical" margin={{ left: 10, right: 20, top: 0, bottom: 0 }}>
                  <XAxis type="number" domain={[0, 50]} hide />
                  <YAxis type="category" dataKey="name" width={125} tick={{ fontSize: 11, fill: '#334155' }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(val) => [`${val}%`, 'Rx Share']} />
                  <Bar dataKey="share" radius={[0, 6, 6, 0]} barSize={16}>
                    {SHARE_DATA.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {selected && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-semibold text-[#0F172A]">OCR Invoice Audit Summary</h3>
              <div className="p-3.5 bg-[#F8FAFC] border border-slate-200 rounded-lg space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Chemist</span>
                  <span className="font-medium text-slate-900">{selected.chemistName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Invoice #</span>
                  <span className="font-mono tabular-nums text-slate-900">#{selected.invoiceNo}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Extracted Value</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">{formatInr(selected.invoiceTotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Stockist Match</span>
                  <span className="font-mono tabular-nums text-emerald-700 font-medium">{selected.stockistMatchPct}%</span>
                </div>
                <div className="pt-1.5 border-t border-slate-200 flex items-center gap-1.5 text-emerald-700 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Verified against {selected.stockistName}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
