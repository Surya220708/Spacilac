import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useSearchParams } from 'react-router-dom';
import { X } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { ThemeProvider } from './context/ThemeContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginView } from './components/LoginView';
import { AppLayout } from './components/AppLayout';

// Regional Manager Portal (Screens 02–11)
import { ManagerDashboard } from './pages/manager/ManagerDashboard';
import { LiveTrackingPage } from './pages/manager/LiveTrackingPage';
import { UcpmpCompliancePage } from './pages/manager/UcpmpCompliancePage';
import { DcrApprovalsPage } from './pages/manager/DcrApprovalsPage';
import { TourPlanApprovalsPage } from './pages/manager/TourPlanApprovalsPage';
import { ChemistRcpaAnalyticsPage } from './pages/manager/ChemistRcpaAnalyticsPage';
import { DoctorChurnRadarPage } from './pages/manager/DoctorChurnRadarPage';
import { SkuPerformancePage } from './pages/manager/SkuPerformancePage';
import { IncentivesLeaderboardPage } from './pages/manager/IncentivesLeaderboardPage';
import { ExpenseApprovalsPage } from './pages/manager/ExpenseApprovalsPage';

// Medical Representative Portal (Screens 13–20)
import { MrDashboard } from './pages/mr/MrDashboard';
import { VoiceToDcrPage } from './pages/mr/VoiceToDcrPage';
import { MrTourPlanPage } from './pages/mr/MrTourPlanPage';
import { MrDoctorsCrmPage } from './pages/mr/MrDoctorsCrmPage';
import { MrChemistRcpaPage } from './pages/mr/MrChemistRcpaPage';
import { MrSampleBagPage } from './pages/mr/MrSampleBagPage';
import { MrDetailingAidPage } from './pages/mr/MrDetailingAidPage';
import { MrTargetsRankPage } from './pages/mr/MrTargetsRankPage';

function ToastViewport() {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((t) => {
        const toneCls =
          t.tone === 'success'
            ? 'bg-[#0F172A] text-white border-emerald-500/40'
            : t.tone === 'error'
              ? 'bg-red-700 text-white border-red-500'
              : t.tone === 'warning'
                ? 'bg-amber-600 text-white border-amber-400'
                : 'bg-[#0F172A] text-white border-slate-700';
        return (
          <div
            key={t.id}
            className={`pointer-events-auto border rounded-lg px-4 py-3 shadow-lg flex items-start justify-between gap-3 text-xs ${toneCls}`}
          >
            <span className="leading-relaxed">{t.title}</span>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              className="opacity-75 hover:opacity-100 shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

function RootEntry() {
  const [params] = useSearchParams();
  if (params.get('autostart') === '1') {
    return <Navigate to="/portal/manager/dashboard" replace />;
  }
  return <LoginView defaultPortal="RM" />;
}

export default function App() {
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const handler = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, []);

  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AppProvider>
        {mapsQuotaExceeded && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}

        <Routes>
          {/* Screen 01 & Entry */}
          <Route path="/" element={<RootEntry />} />
          <Route path="/portal/manager-login" element={<LoginView defaultPortal="RM" />} />

          {/* Regional Manager Portal (Screens 02–11) */}
          <Route
            path="/portal/manager/dashboard"
            element={
              <AppLayout title="Dashboard" breadcrumb="Management Portal / Dashboard">
                <ManagerDashboard />
              </AppLayout>
            }
          />
          <Route
            path="/portal/manager/live-tracking"
            element={
              <AppLayout title="Live Field Tracking" breadcrumb="Management Portal / Live Tracking">
                <LiveTrackingPage />
              </AppLayout>
            }
          />
          <Route
            path="/portal/manager/ucpmp-compliance"
            element={
              <AppLayout title="UCPMP Compliance" breadcrumb="Management Portal / UCPMP Compliance">
                <UcpmpCompliancePage />
              </AppLayout>
            }
          />
          <Route
            path="/portal/manager/dcr-approvals"
            element={
              <AppLayout title="DCR Approvals" breadcrumb="Management Portal / DCR Approvals">
                <DcrApprovalsPage />
              </AppLayout>
            }
          />
          <Route
            path="/portal/manager/tour-plan-approvals"
            element={
              <AppLayout title="Tour Plan Approvals" breadcrumb="Management Portal / Tour Plan Approvals">
                <TourPlanApprovalsPage />
              </AppLayout>
            }
          />
          <Route
            path="/portal/manager/chemist-rcpa-analytics"
            element={
              <AppLayout title="Chemist RCPA Analytics" breadcrumb="Management Portal / Chemist RCPA">
                <ChemistRcpaAnalyticsPage />
              </AppLayout>
            }
          />
          <Route
            path="/portal/manager/doctor-churn-radar"
            element={
              <AppLayout title="Doctor Churn Radar" breadcrumb="Management Portal / Doctor Churn Radar">
                <DoctorChurnRadarPage />
              </AppLayout>
            }
          />
          <Route
            path="/portal/manager/sku-performance"
            element={
              <AppLayout title="SKU Performance" breadcrumb="Management Portal / SKU Performance">
                <SkuPerformancePage />
              </AppLayout>
            }
          />
          <Route
            path="/portal/manager/incentives-leaderboard"
            element={
              <AppLayout title="Incentives & Leaderboard" breadcrumb="Management Portal / Incentives & Leaderboard">
                <IncentivesLeaderboardPage />
              </AppLayout>
            }
          />
          <Route
            path="/portal/manager/expense-approvals"
            element={
              <AppLayout title="Expense Approvals" breadcrumb="Management Portal / Expense Approvals">
                <ExpenseApprovalsPage />
              </AppLayout>
            }
          />

          {/* Screen 12: MR Login */}
          <Route path="/login/mr" element={<LoginView defaultPortal="MR" />} />

          {/* Medical Representative Portal (Screens 13–20) */}
          <Route
            path="/mr/dashboard"
            element={
              <AppLayout title="My Day" breadcrumb="MR Field Portal / My Day">
                <MrDashboard />
              </AppLayout>
            }
          />
          <Route
            path="/mr/voice-to-dcr"
            element={
              <AppLayout title="Voice-to-DCR" breadcrumb="MR Field Portal / Voice-to-DCR">
                <VoiceToDcrPage />
              </AppLayout>
            }
          />
          <Route
            path="/portal/mr/tour-plan"
            element={
              <AppLayout title="My Tour Plan" breadcrumb="MR Field Portal / My Tour Plan">
                <MrTourPlanPage />
              </AppLayout>
            }
          />
          <Route
            path="/mr/doctors"
            element={
              <AppLayout title="My Doctors (CRM)" breadcrumb="MR Field Portal / My Doctors">
                <MrDoctorsCrmPage />
              </AppLayout>
            }
          />
          <Route
            path="/mr/chemist-rcpa/audits"
            element={
              <AppLayout title="Chemist RCPA & OCR" breadcrumb="MR Field Portal / Chemist RCPA">
                <MrChemistRcpaPage />
              </AppLayout>
            }
          />
          <Route
            path="/mr/sample-bag"
            element={
              <AppLayout title="My Sample Bag" breadcrumb="MR Field Portal / My Sample Bag">
                <MrSampleBagPage />
              </AppLayout>
            }
          />
          <Route
            path="/mr/e-detailing-aid"
            element={
              <AppLayout title="e-Detailing Aid" breadcrumb="MR Field Portal / e-Detailing Aid">
                <MrDetailingAidPage />
              </AppLayout>
            }
          />
          <Route
            path="/mr/my-targets-rank"
            element={
              <AppLayout title="My Targets & Rank" breadcrumb="MR Field Portal / My Targets & Rank">
                <MrTargetsRankPage />
              </AppLayout>
            }
          />

          <Route path="*" element={<Navigate to="/portal/manager/dashboard" replace />} />
        </Routes>

        <ToastViewport />
        </AppProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
