import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  Award,
  BarChart3,
  Calendar,
  ClipboardCheck,
  CornerDownLeft,
  FileCheck2,
  LayoutDashboard,
  MapPin,
  Mic,
  Moon,
  Package,
  Presentation,
  Receipt,
  Search,
  ShieldCheck,
  Stethoscope,
  Sun,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';

interface CommandItem {
  id: string;
  group: 'Screens' | 'Field Reps' | 'Doctors' | 'Quick Actions';
  label: string;
  meta: string;
  icon: typeof Search;
  action: () => void;
}

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const { reps, doctors, setActivePortalRole } = useApp();
  const { theme, toggleTheme } = useTheme();
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const items = useMemo<CommandItem[]>(() => {
    const go = (to: string, role: 'RM' | 'MR') => {
      setActivePortalRole(role);
      navigate(to);
      onClose();
    };

    const screens: CommandItem[] = [
      { id: 'scr-dash', group: 'Screens', label: 'Manager Dashboard', meta: 'Territory overview & live map', icon: LayoutDashboard, action: () => go('/portal/manager/dashboard', 'RM') },
      { id: 'scr-live', group: 'Screens', label: 'Live India Map', meta: 'GPS tracking, trails & replay', icon: MapPin, action: () => go('/portal/manager/live-tracking', 'RM') },
      { id: 'scr-ucpmp', group: 'Screens', label: 'UCPMP Compliance', meta: '12-pack cap & audit intercepts', icon: ShieldCheck, action: () => go('/portal/manager/ucpmp-compliance', 'RM') },
      { id: 'scr-dcr', group: 'Screens', label: 'DCR Approvals', meta: 'Pending call report review', icon: FileCheck2, action: () => go('/portal/manager/dcr-approvals', 'RM') },
      { id: 'scr-tp', group: 'Screens', label: 'Tour Plan Approvals', meta: 'Routes & deviation requests', icon: Calendar, action: () => go('/portal/manager/tour-plan-approvals', 'RM') },
      { id: 'scr-rcpa', group: 'Screens', label: 'Chemist RCPA Analytics', meta: 'Secondary sales & OCR', icon: ClipboardCheck, action: () => go('/portal/manager/chemist-rcpa-analytics', 'RM') },
      { id: 'scr-churn', group: 'Screens', label: 'Doctor Churn Radar', meta: 'High-risk physician alerts', icon: Activity, action: () => go('/portal/manager/doctor-churn-radar', 'RM') },
      { id: 'scr-sku', group: 'Screens', label: 'SKU Performance', meta: 'Brand & therapy growth', icon: BarChart3, action: () => go('/portal/manager/sku-performance', 'RM') },
      { id: 'scr-inc', group: 'Screens', label: 'Incentives & Leaderboard', meta: 'Field score & payout slabs', icon: Award, action: () => go('/portal/manager/incentives-leaderboard', 'RM') },
      { id: 'scr-exp', group: 'Screens', label: 'Expense Approvals', meta: 'TA claims & GPS mileage match', icon: Receipt, action: () => go('/portal/manager/expense-approvals', 'RM') },
      { id: 'scr-mr-day', group: 'Screens', label: 'MR My Day Dashboard', meta: '60-second pre-call briefing', icon: LayoutDashboard, action: () => go('/mr/dashboard', 'MR') },
      { id: 'scr-mr-voice', group: 'Screens', label: 'Quick Voice-to-DCR', meta: 'Multilingual AI call logger', icon: Mic, action: () => go('/mr/voice-to-dcr', 'MR') },
      { id: 'scr-mr-tour', group: 'Screens', label: 'My Tour Plan', meta: 'Monthly beat calendar', icon: Calendar, action: () => go('/portal/mr/tour-plan', 'MR') },
      { id: 'scr-mr-docs', group: 'Screens', label: 'My Doctors (CRM)', meta: 'Physician portfolio & quotas', icon: Stethoscope, action: () => go('/mr/doctors', 'MR') },
      { id: 'scr-mr-rcpa', group: 'Screens', label: 'Chemist RCPA & Bill OCR', meta: 'Invoice scan & share audit', icon: ClipboardCheck, action: () => go('/mr/chemist-rcpa/audits', 'MR') },
      { id: 'scr-mr-bag', group: 'Screens', label: 'My Sample Bag', meta: 'Batch stock & cap watchlist', icon: Package, action: () => go('/mr/sample-bag', 'MR') },
      { id: 'scr-mr-aid', group: 'Screens', label: 'e-Detailing Visual Aids', meta: 'MLR-approved clinic decks', icon: Presentation, action: () => go('/mr/e-detailing-aid', 'MR') },
      { id: 'scr-mr-rank', group: 'Screens', label: 'My Targets & Rank', meta: 'Personal sales & rank card', icon: TrendingUp, action: () => go('/mr/my-targets-rank', 'MR') },
    ];

    const quick: CommandItem[] = [
      {
        id: 'act-theme',
        group: 'Quick Actions',
        label: theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        meta: 'Appearance preference',
        icon: theme === 'dark' ? Sun : Moon,
        action: () => {
          toggleTheme();
          onClose();
        },
      },
      {
        id: 'act-voice',
        group: 'Quick Actions',
        label: 'Start Voice-to-DCR Call Log',
        meta: 'Open microphone workflow',
        icon: Mic,
        action: () => go('/mr/voice-to-dcr', 'MR'),
      },
      {
        id: 'act-live',
        group: 'Quick Actions',
        label: 'Jump to Live Pan-India Map',
        meta: 'Interactive GPS tracking & simulation',
        icon: MapPin,
        action: () => go('/portal/manager/live-tracking', 'RM'),
      },
    ];

    const repItems: CommandItem[] = reps.map((r) => ({
      id: `rep-${r.id}`,
      group: 'Field Reps',
      label: r.name,
      meta: `${r.hq} · ${r.status} · ${r.callsCompleted}/${r.callsTarget} calls`,
      icon: Users,
      action: () => go(`/portal/manager/live-tracking?repId=${encodeURIComponent(r.id)}`, 'RM'),
    }));

    const docItems: CommandItem[] = doctors.map((d) => ({
      id: `doc-${d.id}`,
      group: 'Doctors',
      label: d.name,
      meta: `${d.clinic} · ${d.annualPacksDispensed}/${d.annualQuota} packs`,
      icon: Stethoscope,
      action: () => go(`/mr/voice-to-dcr?doctorId=${encodeURIComponent(d.id)}`, 'MR'),
    }));

    return [...quick, ...screens, ...repItems, ...docItems];
  }, [reps, doctors, theme, toggleTheme, navigate, onClose, setActivePortalRole]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 14);
    return items
      .filter(
        (it) =>
          it.label.toLowerCase().includes(q) ||
          it.meta.toLowerCase().includes(q) ||
          it.group.toLowerCase().includes(q)
      )
      .slice(0, 16);
  }, [items, query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => Math.min(Math.max(0, filtered.length - 1), i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter' && filtered[activeIdx]) {
        e.preventDefault();
        filtered[activeIdx].action();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, filtered, activeIdx, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-start justify-center pt-[12vh] px-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div
        className="w-full max-w-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden animate-view-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to any screen, doctor, rep, or action..."
            aria-label="Search commands"
            className="w-full bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="px-1.5 py-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 rounded"
          >
            Esc
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              No matching screens, doctors, or field reps found.
            </div>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === activeIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={item.action}
                  className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 text-left transition-colors ${
                    active
                      ? 'bg-[#0D9488]/10 text-[#0F766E] dark:text-[#2DD4BF]'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 shrink-0 opacity-80" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{item.label}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {item.group} · {item.meta}
                      </p>
                    </div>
                  </div>
                  {active && <CornerDownLeft className="w-3.5 h-3.5 shrink-0 opacity-70" />}
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0D1322] flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span>Use ↑ ↓ to navigate · Enter to open</span>
          <span>Spacilac Quick Jump</span>
        </div>
      </div>
    </div>
  );
}
