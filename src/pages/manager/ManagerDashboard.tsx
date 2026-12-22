import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Download, Megaphone, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AREA_HQ_PERFORMANCE } from '../../data/seedData';
import { exportRowsToCsv } from '../../utils/sfaLogic';
import { KpiCard, StatusText } from '../../components/UiPrimitives';
import { IndiaLiveMap } from '../../components/IndiaLiveMap';
import type { IndiaZone } from '../../types';

const ZONES_LIST: IndiaZone[] = ['Northeast', 'West', 'North', 'South', 'East'];

export function ManagerDashboard() {
  const navigate = useNavigate();
  const { reps, doctors, dcrs, rcpaAudits, complianceLogs, sendFieldAlert, logAuditExport, globalSearch } = useApp();
  const [hqFilter, setHqFilter] = useState<'all' | 'top'>('all');
  const [activeMapZone, setActiveMapZone] = useState<string>('All India');
  const [alertModalOpen, setAlertModalOpen] = useState(false);
  const [alertTitle, setAlertTitle] = useState('');
  const [alertMsg, setAlertMsg] = useState('');
  const [alertTarget, setAlertTarget] = useState('All India');
  const [alertPriority, setAlertPriority] = useState<'Info' | 'Urgent'>('Urgent');

  const activeFieldCount = reps.filter((r) => r.status !== 'On Leave').length;
  const totalCallsDone = reps.reduce((s, r) => s + r.callsCompleted, 0);
  const totalCallsTarget = reps.reduce((s, r) => s + r.callsTarget, 0);
  const totalSalesL = reps.reduce((s, r) => s + r.monthlyAchievedL, 0);
  const totalTargetL = reps.reduce((s, r) => s + r.monthlyTargetL, 0);
  const intercepts = complianceLogs.filter((l) => l.type === 'Hard-Stop Intercept').length;

  const zonePulse = useMemo(() => {
    return ZONES_LIST.map((zone) => {
      const group = reps.filter((r) => r.zone === zone);
      const sales = group.reduce((s, r) => s + r.monthlyAchievedL, 0);
      const target = group.reduce((s, r) => s + r.monthlyTargetL, 0);
      const pct = target > 0 ? Math.round((sales / target) * 100) : 0;
      const callsDone = group.reduce((s, r) => s + r.callsCompleted, 0);
      const callsTarget = group.reduce((s, r) => s + r.callsTarget, 0);
      return { zone, count: group.length, sales, target, pct, callsDone, callsTarget };
    });
  }, [reps]);

  const q = globalSearch.trim().toLowerCase();
  const hqRows = AREA_HQ_PERFORMANCE.filter((row) => {
    if (hqFilter === 'top' && row.targetPct < 100) return false;
    if (q && !row.hq.toLowerCase().includes(q) && !row.leader.toLowerCase().includes(q)) return false;
    return true;
  });

  const handleExport = async () => {
    exportRowsToCsv(
      'spacilac-territory-overview.csv',
      ['Area HQ', 'Leader', 'Active MRs', 'Call Target %', 'RCPA Coverage %', 'Sales (L)', 'Target %', 'Status'],
      AREA_HQ_PERFORMANCE.map((h) => [h.hq, h.leader, h.activeMrs, h.callTargetPct, h.rcpaCoverage, h.salesL, h.targetPct, h.status])
    );
    await logAuditExport('Territory Overview Report');
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alertTitle.trim() || !alertMsg.trim()) return;
    await sendFieldAlert({
      title: alertTitle.trim(),
      message: alertMsg.trim(),
      targetHq: alertTarget,
      priority: alertPriority,
    });
    setAlertTitle('');
    setAlertMsg('');
    setAlertModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#0F172A] dark:text-white">Territory Overview · Pan-India Operations</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Real-time field telemetry across {reps.length} active territories and Northeast India HQ clusters
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="px-3.5 py-2 text-xs font-medium text-[#0F172A] dark:text-slate-100 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export Report
          </button>
          <button
            type="button"
            onClick={() => setAlertModalOpen(true)}
            className="px-3.5 py-2 text-xs font-medium text-white bg-[#0D9488] rounded-lg hover:bg-[#0F766E] flex items-center gap-1.5 whitespace-nowrap"
          >
            <Megaphone className="w-3.5 h-3.5" />
            Broadcast Field Alert
          </button>
        </div>
      </div>

      {/* 4 Live KPI Cards with trend sparklines */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Active Field Force Today"
          value={`${activeFieldCount} / ${reps.length}`}
          subtext={`${Math.round((activeFieldCount / Math.max(1, reps.length)) * 100)}% live presence across India`}
          accent="teal"
          sparkline={[13, 14, 15, 14, 16, 15, activeFieldCount]}
        />
        <KpiCard
          label="Today's Doctor Calls"
          value={`${totalCallsDone} / ${totalCallsTarget}`}
          subtext={`${Math.round((totalCallsDone / Math.max(1, totalCallsTarget)) * 100)}% completion · GPS dwell verified`}
          accent="emerald"
          sparkline={[48, 56, 62, 71, 75, 80, totalCallsDone]}
        />
        <KpiCard
          label="UCPMP Sample Compliance"
          value="100%"
          subtext={`Enforced · ${intercepts} hard-stop intercept(s)`}
          accent="emerald"
          sparkline={[100, 100, 100, 100, 100, 100, 100]}
        />
        <KpiCard
          label="MTD Sales Achievement"
          value={`₹${(totalSalesL / 100).toFixed(2)} Cr`}
          subtext={`Target ₹${(totalTargetL / 100).toFixed(2)} Cr · ${Math.round((totalSalesL / Math.max(0.1, totalTargetL)) * 100)}% achieved`}
          accent="teal"
          sparkline={[1.12, 1.24, 1.38, 1.49, 1.61, 1.71, Number((totalSalesL / 100).toFixed(2))]}
        />
      </div>

      {/* Interactive Zone Execution Pulse Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {zonePulse.map((z) => {
          const active = activeMapZone === z.zone;
          return (
            <button
              key={z.zone}
              type="button"
              onClick={() => setActiveMapZone((prev) => (prev === z.zone ? 'All India' : z.zone))}
              className={`text-left p-3.5 rounded-xl border transition-all ${
                active
                  ? 'bg-[#0F172A] dark:bg-[#0D9488]/20 text-white border-[#0F172A] dark:border-[#2DD4BF]'
                  : 'bg-white dark:bg-[#111827] border-slate-200 dark:border-slate-800 hover:border-[#0D9488]/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className={`font-semibold ${active ? 'text-white' : 'text-slate-900 dark:text-white'}`}>{z.zone}</span>
                <span className={`tabular-nums font-semibold ${active ? 'text-[#2DD4BF]' : z.pct >= 100 ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                  {z.pct}%
                </span>
              </div>
              <div className={`mt-2 h-1.5 rounded-full overflow-hidden ${active ? 'bg-slate-700' : 'bg-slate-100 dark:bg-slate-800'}`}>
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${Math.min(100, z.pct)}%`,
                    backgroundColor: active ? '#2DD4BF' : z.pct >= 100 ? '#10B981' : '#0D9488',
                  }}
                />
              </div>
              <p className={`mt-1.5 text-[11px] tabular-nums ${active ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'}`}>
                {z.count} reps · {z.callsDone}/{z.callsTarget} calls
              </p>
            </button>
          );
        })}
      </div>

      {/* Live Pan-India Map Preview */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
            Live India Field Map {activeMapZone !== 'All India' ? `· Focused: ${activeMapZone}` : ''}
          </h3>
          <button
            type="button"
            onClick={() => navigate('/portal/manager/live-tracking')}
            className="text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF] hover:underline flex items-center gap-1"
          >
            Open Full Tracking Console <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <IndiaLiveMap
          reps={reps}
          doctors={doctors}
          audits={rcpaAudits}
          externalZone={activeMapZone}
          onZoneChange={setActiveMapZone}
          heightClass="h-[380px]"
        />
      </div>

      {/* Area HQ Matrix + Real-Time Activity Stream */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">Area HQ Performance & Coverage</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Guwahati HQ leading Northeast India at 118% target attainment</p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setHqFilter('all')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md ${hqFilter === 'all' ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}
              >
                All Area HQs
              </button>
              <button
                type="button"
                onClick={() => setHqFilter('top')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md ${hqFilter === 'top' ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'}`}
              >
                100%+ Target
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-[#F8FAFC] dark:bg-[#0D1322]">
                  <th className="py-3 px-4">Area HQ</th>
                  <th className="py-3 px-4">HQ Leader</th>
                  <th className="py-3 px-4 text-right">MRs</th>
                  <th className="py-3 px-4 text-right">Call %</th>
                  <th className="py-3 px-4 text-right">RCPA %</th>
                  <th className="py-3 px-4 text-right">Sales Achieved</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-[13px]">
                {hqRows.map((row) => (
                  <tr key={row.hq} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="py-3 px-4 font-medium text-slate-900 dark:text-white whitespace-nowrap">{row.hq}</td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">{row.leader}</td>
                    <td className="py-3 px-4 text-right tabular-nums text-slate-700 dark:text-slate-300">{row.activeMrs}</td>
                    <td className="py-3 px-4 text-right tabular-nums text-slate-700 dark:text-slate-300">{row.callTargetPct.toFixed(1)}%</td>
                    <td className="py-3 px-4 text-right tabular-nums text-slate-700 dark:text-slate-300">{row.rcpaCoverage}%</td>
                    <td className="py-3 px-4 text-right tabular-nums font-medium text-slate-900 dark:text-white whitespace-nowrap">
                      ₹{row.salesL.toFixed(2)} L ({row.targetPct}%)
                    </td>
                    <td className="py-3 px-4">
                      <StatusText
                        label={row.status}
                        tone={row.status === 'On Track' ? 'emerald' : 'amber'}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">Real-Time Field Activity Stream</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Live DCR calls, approvals & OCR audits</p>
          </div>
          <div className="flex-1 divide-y divide-slate-100 dark:divide-slate-800 overflow-y-auto max-h-[360px]">
            {dcrs.slice(0, 6).map((dcr) => (
              <button
                key={dcr.id}
                type="button"
                onClick={() => navigate('/portal/manager/dcr-approvals')}
                className="w-full text-left px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900 dark:text-white">{dcr.repName} · {dcr.hq}</span>
                  <StatusText
                    label={dcr.status}
                    tone={dcr.status === 'Approved' ? 'emerald' : dcr.status === 'Pending' ? 'amber' : 'red'}
                  />
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
                  {dcr.doctorName} ({dcr.clinic}) · {dcr.brandsDetailed.join(', ')} · {dcr.samplesDispensed} sample(s)
                </p>
                <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
                  Dwell {dcr.dwellMin} min · {dcr.gpsVerified ? 'GPS Verified' : 'Pending GPS'}
                </p>
              </button>
            ))}
          </div>
          <div className="p-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => navigate('/portal/manager/dcr-approvals')}
              className="w-full py-2 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF] hover:bg-teal-50 dark:hover:bg-teal-950/40 rounded-lg transition-colors"
            >
              Review All DCRs ({dcrs.filter((d) => d.status === 'Pending').length} Pending)
            </button>
          </div>
        </div>
      </div>

      {/* Broadcast Alert Modal */}
      {alertModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-xl w-full max-w-md p-6 shadow-2xl animate-view-enter">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-[#0F172A] dark:text-white">Broadcast Field Alert</h3>
              <button
                type="button"
                onClick={() => setAlertModalOpen(false)}
                aria-label="Close modal"
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleBroadcast} className="space-y-4">
              <div>
                <label htmlFor="alert-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Alert Title
                </label>
                <input
                  id="alert-title"
                  type="text"
                  required
                  value={alertTitle}
                  onChange={(e) => setAlertTitle(e.target.value)}
                  placeholder="e.g., Urgent Joint Visit Focus"
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D9488]/30 focus:border-[#0D9488]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="alert-target" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Target Territory
                  </label>
                  <select
                    id="alert-target"
                    value={alertTarget}
                    onChange={(e) => setAlertTarget(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg"
                  >
                    <option>All India</option>
                    <option>Guwahati HQ</option>
                    <option>Mumbai HQ</option>
                    <option>Delhi NCR HQ</option>
                    <option>Bengaluru HQ</option>
                    <option>Dibrugarh HQ</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="alert-priority" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Priority
                  </label>
                  <select
                    id="alert-priority"
                    value={alertPriority}
                    onChange={(e) => setAlertPriority(e.target.value as 'Info' | 'Urgent')}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg"
                  >
                    <option value="Urgent">Urgent</option>
                    <option value="Info">Info</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="alert-msg" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Message
                </label>
                <textarea
                  id="alert-msg"
                  rows={3}
                  required
                  value={alertMsg}
                  onChange={(e) => setAlertMsg(e.target.value)}
                  placeholder="Instructions broadcast instantly to field reps..."
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D9488]/30 focus:border-[#0D9488]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAlertModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-[#0D9488] rounded-lg hover:bg-[#0F766E]"
                >
                  Send Alert
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
