import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Award,
  BarChart3,
  Bell,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Database,
  FileCheck2,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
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
  UserCheck,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { CommandPalette } from './CommandPalette';

const RM_GROUPS = [
  {
    label: 'Territory Management',
    items: [
      { to: '/portal/manager/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/portal/manager/live-tracking', label: 'Live India Map', icon: MapPin },
      { to: '/portal/manager/ucpmp-compliance', label: 'UCPMP Compliance', icon: ShieldCheck },
      { to: '/portal/manager/dcr-approvals', label: 'DCR Approvals', icon: FileCheck2 },
      { to: '/portal/manager/tour-plan-approvals', label: 'Tour Plan Approvals', icon: Calendar },
    ],
  },
  {
    label: 'Commercial & Analytics',
    items: [
      { to: '/portal/manager/chemist-rcpa-analytics', label: 'Chemist RCPA', icon: ClipboardCheck },
      { to: '/portal/manager/doctor-churn-radar', label: 'Doctor Churn Radar', icon: Activity },
      { to: '/portal/manager/sku-performance', label: 'SKU Performance', icon: BarChart3 },
      { to: '/portal/manager/incentives-leaderboard', label: 'Incentives & Rank', icon: Award },
      { to: '/portal/manager/expense-approvals', label: 'Expense Approvals', icon: Receipt },
    ],
  },
];

const MR_GROUPS = [
  {
    label: 'My Field Work',
    items: [
      { to: '/mr/dashboard', label: 'My Day', icon: LayoutDashboard },
      { to: '/mr/voice-to-dcr', label: 'Voice-to-DCR', icon: Mic },
      { to: '/portal/mr/tour-plan', label: 'My Tour Plan', icon: Calendar },
      { to: '/mr/doctors', label: 'My Doctors (CRM)', icon: Stethoscope },
    ],
  },
  {
    label: 'Retail & Inputs',
    items: [
      { to: '/mr/chemist-rcpa/audits', label: 'Chemist RCPA', icon: ClipboardCheck },
      { to: '/mr/sample-bag', label: 'My Sample Bag', icon: Package },
      { to: '/mr/e-detailing-aid', label: 'e-Detailing Aid', icon: Presentation },
    ],
  },
  {
    label: 'Performance',
    items: [{ to: '/mr/my-targets-rank', label: 'My Targets & Rank', icon: TrendingUp }],
  },
];

export function AppLayout({
  title,
  breadcrumb,
  children,
}: {
  title: string;
  breadcrumb: string;
  children: ReactNode;
}) {
  const {
    user,
    profile,
    isLiveDb,
    isDbSeeded,
    seeding,
    seedDatabase,
    globalSearch,
    setGlobalSearch,
    signInWithGoogle,
    signOutUser,
    dcrs,
    fieldAlerts,
    setActivePortalRole,
  } = useApp();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isMrRoute = location.pathname.startsWith('/mr') || location.pathname.startsWith('/portal/mr');
  const groups = isMrRoute ? MR_GROUPS : RM_GROUPS;
  const pendingDcrsCount = dcrs.filter((d) => d.status === 'Pending').length;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const switchPortal = (target: 'RM' | 'MR') => {
    setActivePortalRole(target);
    navigate(target === 'RM' ? '/portal/manager/dashboard' : '/mr/dashboard');
    setMobileOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="h-full flex flex-col bg-[#0F172A] dark:bg-[#070B14] text-slate-200 border-r border-slate-800/80">
      <div className="px-5 py-5 border-b border-slate-800/80 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate(isMrRoute ? '/mr/dashboard' : '/portal/manager/dashboard')}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="w-8 h-8 rounded-lg bg-[#0D9488] flex items-center justify-center text-white font-bold text-sm shrink-0">
            S
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-white whitespace-nowrap tracking-tight">
              Spacilac Frontline
            </div>
            <div className="text-[11px] text-slate-400 whitespace-nowrap">
              {isMrRoute ? 'MR Field Portal' : 'RM Management Portal'}
            </div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 text-slate-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Portal Switch */}
      <div className="px-4 pt-4">
        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-800/80 rounded-lg">
          <button
            type="button"
            onClick={() => switchPortal('RM')}
            className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              !isMrRoute ? 'bg-[#0D9488] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Manager
          </button>
          <button
            type="button"
            onClick={() => switchPortal('MR')}
            className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              isMrRoute ? 'bg-[#0D9488] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Field MR
          </button>
        </div>
      </div>

      {/* Nav Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Portal Navigation">
        {groups.map((group) => (
          <div key={group.label}>
            <div className="px-3 mb-2 text-[11px] font-medium text-slate-500">
              {group.label}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const badge = item.to === '/portal/manager/dcr-approvals' && pendingDcrsCount > 0 ? pendingDcrsCount : null;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-slate-800 text-white'
                          : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#2DD4BF]' : 'text-slate-500'}`} />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {badge !== null && (
                          <span className="text-[11px] tabular-nums font-semibold text-[#2DD4BF]">
                            {badge}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Account Footer */}
      <div className="p-4 border-t border-slate-800/80 space-y-2">
        <div className="flex items-center gap-2.5">
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName || 'User avatar'}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover shrink-0 bg-slate-700"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-slate-700 text-white text-xs font-semibold flex items-center justify-center shrink-0">
              {(profile?.displayName || (isMrRoute ? 'RK' : 'AD')).slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-white truncate">
              {profile?.displayName || (isMrRoute ? 'Rajesh Kumar' : 'Anurag Das')}
            </div>
            <div className="text-[11px] text-slate-400 truncate">
              {profile?.territoryHq || 'Guwahati HQ'} · {isMrRoute ? 'MR' : 'RM'}
            </div>
          </div>
          {user ? (
            <button
              type="button"
              onClick={signOutUser}
              aria-label="Sign out"
              className="p-1.5 text-slate-400 hover:text-white rounded-md"
            >
              <LogOut className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate(isMrRoute ? '/login/mr' : '/portal/manager-login')}
              aria-label="Open login portal"
              className="p-1.5 text-slate-400 hover:text-white rounded-md"
            >
              <UserCheck className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#090E1A] text-[#0F172A] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[248px] shrink-0 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[260px] h-full shadow-xl">{renderSidebarContent()}</div>
          <button
            type="button"
            aria-label="Dismiss navigation backdrop"
            className="flex-1 bg-slate-900/50"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{breadcrumb}</div>
              <h1 className="text-base font-semibold text-[#0F172A] dark:text-white truncate">{title}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Search / Quick Jump */}
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-[#F8FAFC] dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg w-56 lg:w-72">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search doctors, reps..."
                aria-label="Search workspace"
                className="w-full bg-transparent text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                aria-label="Open quick jump command palette"
                className="px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded shrink-0 hover:border-slate-300"
              >
                ⌘K
              </button>
            </div>

            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Open command palette"
              className="md:hidden p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
              className="p-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {isLiveDb && !isDbSeeded && (
              <button
                type="button"
                onClick={seedDatabase}
                disabled={seeding}
                className="px-3 py-1.5 text-xs font-medium text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg flex items-center gap-1.5 whitespace-nowrap transition-colors disabled:opacity-60"
              >
                <Database className="w-3.5 h-3.5" />
                {seeding ? 'Syncing...' : 'Seed Live DB'}
              </button>
            )}

            {!user ? (
              <button
                type="button"
                onClick={() => signInWithGoogle(isMrRoute ? 'MR' : 'RM')}
                className="px-3 py-1.5 text-xs font-medium text-white bg-[#0F172A] dark:bg-[#0D9488] hover:bg-slate-800 dark:hover:bg-[#0F766E] rounded-lg whitespace-nowrap transition-colors"
              >
                Sign in with Google
              </button>
            ) : (
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[#0F766E] dark:text-[#2DD4BF] font-medium whitespace-nowrap">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {isDbSeeded ? 'Cloud Synced' : 'Google Connected'}
              </span>
            )}

            <div className="relative">
              <button
                type="button"
                onClick={() => setAlertsOpen((v) => !v)}
                aria-label="View field alerts"
                className="p-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 relative"
              >
                <Bell className="w-4 h-4" />
                {fieldAlerts.length > 0 && (
                  <>
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white dark:ring-[#0F172A]" aria-hidden="true" />
                    <span className="sr-only">{fieldAlerts.length} alerts</span>
                  </>
                )}
              </button>
              {alertsOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl p-3 z-40 animate-view-enter">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">Field Alerts ({fieldAlerts.length})</span>
                    <button
                      type="button"
                      onClick={() => setAlertsOpen(false)}
                      aria-label="Close alerts"
                      className="text-xs text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                      Close
                    </button>
                  </div>
                  <div className="space-y-2 max-h-72 overflow-y-auto">
                    {fieldAlerts.map((al) => (
                      <div key={al.id} className="p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-slate-900 dark:text-white">{al.title}</span>
                          <span className={al.priority === 'Urgent' ? 'text-red-600 dark:text-red-400 font-medium' : 'text-teal-700 dark:text-teal-400'}>
                            {al.priority}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">{al.message}</p>
                        <p className="text-[11px] text-slate-400 mt-1">{al.targetHq} · {al.sentByName}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Workspace */}
        <main
          key={location.pathname}
          className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto animate-view-enter"
        >
          {children}
        </main>

        {/* Quiet Legal Footer */}
        <footer className="px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <span>Spacilac Healthcare Ltd. · Gastroenterology, Hepatology & Clinical Nutrition</span>
          <span>
            Map data via Google Maps Platform · Subject to{' '}
            <a
              href="https://maps.google.com/help/terms_maps/?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-slate-800 dark:hover:text-slate-200"
            >
              Google Maps End User Terms
            </a>
          </span>
        </footer>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}
