import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Globe2, Lock, MapPin, ShieldCheck, Smartphone } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { UserRole } from '../types';

export function LoginView({ defaultPortal }: { defaultPortal: 'RM' | 'MR' }) {
  const navigate = useNavigate();
  const { signInWithGoogle, setActivePortalRole } = useApp();
  const [region, setRegion] = useState('Northeast India · Guwahati HQ (Territory 04)');
  const [role, setRole] = useState<UserRole>(defaultPortal === 'MR' ? 'MR' : 'RM');
  const [division, setDivision] = useState('Gastroenterology & Hepatology');
  const [offlineEnabled, setOfflineEnabled] = useState(true);
  const [loading, setLoading] = useState(false);

  const isMr = defaultPortal === 'MR';

  const handleGoogleLogin = async () => {
    setLoading(true);
    const hqShort = region.includes('Mumbai')
      ? 'Mumbai HQ'
      : region.includes('Delhi')
        ? 'Delhi NCR HQ'
        : region.includes('Bengaluru')
          ? 'Bengaluru HQ'
          : 'Guwahati HQ';
    const ok = await signInWithGoogle(role, hqShort, division);
    setLoading(false);
    if (ok) {
      navigate(role === 'MR' ? '/mr/dashboard' : '/portal/manager/dashboard');
    }
  };

  const handleExploreDemo = () => {
    setActivePortalRole(defaultPortal);
    navigate(isMr ? '/mr/dashboard' : '/portal/manager/dashboard');
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#F8FAFC]">
      {/* Left Slate Navy Panel */}
      <div className="bg-[#0F172A] text-white p-8 lg:p-14 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#0D9488] flex items-center justify-center font-bold text-base">
              S
            </div>
            <div>
              <div className="text-base font-semibold tracking-tight">Spacilac Frontline</div>
              <div className="text-xs text-slate-400">Field Force Automation Platform</div>
            </div>
          </div>

          <h1 className="mt-12 text-3xl lg:text-4xl font-semibold leading-tight tracking-tight text-balance max-w-md">
            {isMr
              ? 'Empowering Spacilac Field Forces Across India'
              : 'Lead Your Pan-India Field Force with Clarity'}
          </h1>
          <p className="mt-4 text-sm text-slate-300 max-w-md leading-relaxed">
            {isMr
              ? 'Frictionless 15-second multilingual Voice-to-DCR, 60-second pre-call clinic briefings, offline visual aids, and automated UCPMP safety checks.'
              : 'Real-time GPS tracking across India, automated Department of Pharmaceuticals (DoP) UCPMP guardrails, DCR & expense approvals, and Marg ERP reconciliation.'}
          </p>

          <div className="mt-10 space-y-5 max-w-md">
            {[
              {
                icon: MapPin,
                title: isMr ? 'Daily Field Itinerary' : 'Live Pan-India Oversight',
                desc: isMr
                  ? 'View approved Tour Plans, beat routes, and doctor schedules.'
                  : 'Real-time GPS markers, mock-GPS blocking, and dwell verification.',
              },
              {
                icon: ShieldCheck,
                title: 'Native UCPMP Guardrails',
                desc: 'Hard-stop 12 free sample packs/doctor/year and ₹1,000 promo ceiling.',
              },
              {
                icon: CheckCircle2,
                title: isMr ? 'Voice-to-DCR & Offline Sync' : 'Zero-Friction Approvals',
                desc: isMr
                  ? 'Log calls outside clinics in English/Hinglish, Hindi, or Assamese.'
                  : 'Approve daily call reports, tour deviations, and GPS-matched expenses.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-[#2DD4BF]" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">{item.title}</div>
                    <div className="text-xs text-slate-400 mt-0.5 leading-relaxed">{item.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="pt-8 mt-8 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[#2DD4BF]" /> Enterprise Access Control
          </span>
          <span>Spacilac Healthcare Ltd.</span>
        </div>
      </div>

      {/* Right Authentication Form */}
      <div className="p-8 lg:p-14 flex items-center justify-center">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-8">
          <div className="flex items-center justify-between gap-2 mb-6">
            <span className="text-xs font-medium text-[#0F766E]">
              {isMr ? 'Field Force Portal · MR' : 'Management Portal · RM / ASM'}
            </span>
            <button
              type="button"
              onClick={() => navigate(isMr ? '/portal/manager-login' : '/login/mr')}
              className="text-xs font-medium text-slate-600 hover:text-[#0F172A] underline"
            >
              Switch to {isMr ? 'Manager' : 'MR'} Login
            </button>
          </div>

          <h2 className="text-2xl font-semibold text-[#0F172A] tracking-tight">
            {isMr ? 'Medical Representative Login' : 'Regional Manager Login'}
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
            Sign in with your Google Workspace account to sync territories, approvals, and live field markers.
          </p>

          <div className="mt-6 space-y-4">
            <div>
              <label htmlFor="region-select" className="block text-xs font-medium text-slate-700 mb-1.5">
                Region / Territory HQ
              </label>
              <div className="relative">
                <Globe2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="region-select"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D9488]/30 focus:border-[#0D9488]"
                >
                  <option>Northeast India · Guwahati HQ (Territory 04)</option>
                  <option>West Zone · Mumbai HQ</option>
                  <option>North Zone · Delhi NCR HQ</option>
                  <option>South Zone · Bengaluru HQ</option>
                  <option>East Zone · Kolkata HQ</option>
                </select>
              </div>
            </div>

            {!isMr ? (
              <div>
                <label htmlFor="role-select" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Role
                </label>
                <select
                  id="role-select"
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D9488]/30 focus:border-[#0D9488]"
                >
                  <option value="RM">Regional Manager (RM)</option>
                  <option value="ASM">Area Sales Manager (ASM)</option>
                </select>
              </div>
            ) : (
              <div>
                <label htmlFor="division-select" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Specialty Division
                </label>
                <select
                  id="division-select"
                  value={division}
                  onChange={(e) => setDivision(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D9488]/30 focus:border-[#0D9488]"
                >
                  <option>Gastroenterology & Hepatology</option>
                  <option>Clinical Nutrition</option>
                </select>
              </div>
            )}

            <label className="flex items-center gap-2.5 text-xs text-slate-600 select-none pt-1">
              <input
                type="checkbox"
                checked={offlineEnabled}
                onChange={(e) => setOfflineEnabled(e.target.checked)}
                className="rounded border-slate-300 text-[#0D9488] focus:ring-[#0D9488]"
              />
              <span>
                {isMr
                  ? 'Remember device (enable offline DCR storage)'
                  : 'Keep session active on this trusted workstation'}
              </span>
            </label>

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full mt-2 py-2.5 px-4 bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              <svg className="w-4 h-4 bg-white rounded-full p-0.5" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.74 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.68-5.17 3.68-8.82z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
                <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
              </svg>
              {loading ? 'Connecting to Google...' : 'Continue with Google'}
            </button>

            <div className="relative py-2">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center text-[11px] text-slate-400">
                <span className="bg-white px-2">or preview workspace</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleExploreDemo}
              className="w-full py-2.5 px-4 bg-white border border-slate-200 hover:bg-slate-50 text-[#0F172A] text-sm font-medium rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              <span>Enter {isMr ? 'MR Field' : 'Manager'} Portal</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span className="flex items-center gap-1">
              <Smartphone className="w-3.5 h-3.5" /> Web & Mobile Ready
            </span>
            <span>Helpdesk · 1800-258-7422</span>
          </div>
        </div>
      </div>
    </div>
  );
}
