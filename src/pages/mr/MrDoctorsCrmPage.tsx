import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { KpiCard, StatusText } from '../../components/UiPrimitives';
import type { Doctor } from '../../types';

export function MrDoctorsCrmPage() {
  const navigate = useNavigate();
  const { doctors, addDoctor, globalSearch } = useApp();
  const [tier, setTier] = useState<'All' | 'Core A+' | 'Core A' | 'Overdue'>('All');
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState('');
  const [specialty, setSpecialty] = useState('Gastroenterology');
  const [clinic, setClinic] = useState('');
  const [city, setCity] = useState('Guwahati');
  const [beat, setBeat] = useState('Beat 01 · G.S. Road');
  const [category, setCategory] = useState<Doctor['category']>('Core A+');
  const [focusBrand, setFocusBrand] = useState('Adehep-400');

  const q = globalSearch.trim().toLowerCase();
  const filtered = doctors.filter((d) => {
    if (tier === 'Overdue' && d.daysIdle <= 15) return false;
    if (tier !== 'All' && tier !== 'Overdue' && d.category !== tier) return false;
    if (q && !d.name.toLowerCase().includes(q) && !d.clinic.toLowerCase().includes(q) && !d.specialty.toLowerCase().includes(q)) return false;
    return true;
  });

  const churnAlerts = doctors.filter((d) => d.daysIdle >= 19).slice(0, 4);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !clinic.trim()) return;
    await addDoctor({
      name: name.trim(),
      specialty,
      clinic: clinic.trim(),
      city: city.trim() || 'Guwahati',
      hq: 'Guwahati HQ',
      beat,
      category,
      focusBrand,
    });
    setName('');
    setClinic('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#0F172A]">My Doctor Portfolio & Coverage CRM</h2>
          <p className="text-xs text-slate-500 mt-0.5">Track monthly visit progress, live UCPMP sample quotas, and churn alerts</p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="px-3.5 py-2 text-xs font-medium text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          Suggest New Doctor
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard label="Assigned Doctors" value={`${doctors.length} Doctors`} subtext="Core A+, Core A & Non-Core" accent="teal" />
        <KpiCard label="Visited This Month" value={`${doctors.filter((d) => d.monthlyCallsDone > 0).length} / ${doctors.length}`} subtext="86.8% target portfolio coverage" accent="emerald" />
        <KpiCard label="Churn & Overdue Alerts" value={`${churnAlerts.length} Doctors`} subtext="Unvisited ≥ 19 days" accent="red" />
        <KpiCard label="Avg Call Frequency" value="2.8 / 3.0" subtext="Core A+ specialist standard" accent="teal" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#0F172A]">Doctor Master Directory</h3>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['All', 'Core A+', 'Core A', 'Overdue'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTier(t)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md ${tier === t ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-medium text-slate-500 bg-[#F8FAFC]">
                  <th className="py-3 px-4">Doctor</th>
                  <th className="py-3 px-4">Tier</th>
                  <th className="py-3 px-4 text-right">Monthly Calls</th>
                  <th className="py-3 px-4 text-right">UCPMP Quota</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {filtered.map((docItem) => {
                  const quotaHit = docItem.annualPacksDispensed >= 12;
                  const quotaWarn = docItem.annualPacksDispensed === 11;
                  return (
                    <tr key={docItem.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="font-medium text-slate-900">{docItem.name}</span>
                        <span className="block text-[11px] text-slate-500">{docItem.specialty} · {docItem.clinic}</span>
                      </td>
                      <td className="py-3 px-4">
                        <StatusText label={docItem.category} tone={docItem.category === 'Core A+' ? 'teal' : 'slate'} />
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-800">
                        {docItem.monthlyCallsDone} / {docItem.monthlyCallsTarget}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        <span className={quotaHit ? 'text-red-700 font-semibold' : quotaWarn ? 'text-amber-700 font-semibold' : 'text-slate-700'}>
                          {docItem.annualPacksDispensed} / 12
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => navigate(`/mr/voice-to-dcr?doctorId=${docItem.id}`)}
                          className="px-2.5 py-1.5 text-xs font-medium text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-md whitespace-nowrap"
                        >
                          Log Call
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-semibold text-[#0F172A]">Personal Churn Watchlist</h3>
          <div className="space-y-3">
            {churnAlerts.map((d) => (
              <div key={d.id} className="p-3.5 rounded-lg bg-[#F8FAFC] border border-slate-200 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900">{d.name}</span>
                  <span className="font-mono tabular-nums text-red-700 font-medium">{d.daysIdle}d idle</span>
                </div>
                <p className="text-[11px] text-slate-500">{d.specialty} · {d.category}</p>
                <p className="text-xs text-slate-700">{d.competitorThreat}</p>
                <button
                  type="button"
                  onClick={() => navigate(`/mr/voice-to-dcr?doctorId=${d.id}`)}
                  className="text-xs font-medium text-[#0D9488] hover:underline pt-1"
                >
                  Schedule / Log Visit →
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-[#0F172A]">Suggest New Doctor</h3>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="Close modal" className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAdd} className="space-y-3.5">
              <div>
                <label htmlFor="doc-name" className="block text-xs font-medium text-slate-700 mb-1">Doctor Name</label>
                <input id="doc-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Dr. K. Hazarika" className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
              </div>
              <div>
                <label htmlFor="doc-clinic" className="block text-xs font-medium text-slate-700 mb-1">Hospital / Clinic</label>
                <input id="doc-clinic" required value={clinic} onChange={(e) => setClinic(e.target.value)} placeholder="Narayana Superspeciality" className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="doc-spec" className="block text-xs font-medium text-slate-700 mb-1">Specialty</label>
                  <select id="doc-spec" value={specialty} onChange={(e) => setSpecialty(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg">
                    <option>Gastroenterology</option>
                    <option>Hepatology</option>
                    <option>Internal Medicine</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="doc-cat" className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                  <select id="doc-cat" value={category} onChange={(e) => setCategory(e.target.value as Doctor['category'])} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg">
                    <option>Core A+</option>
                    <option>Core A</option>
                    <option>Non-Core</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="doc-city" className="block text-xs font-medium text-slate-700 mb-1">City</label>
                  <input id="doc-city" value={city} onChange={(e) => setCity(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
                </div>
                <div>
                  <label htmlFor="doc-brand" className="block text-xs font-medium text-slate-700 mb-1">Focus Brand</label>
                  <select id="doc-brand" value={focusBrand} onChange={(e) => setFocusBrand(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg">
                    <option>Adehep-400</option>
                    <option>Spacirab-DSR</option>
                    <option>Spacibile-300</option>
                    <option>Esmoshield-40</option>
                    <option>Heprox</option>
                  </select>
                </div>
              </div>
              <input aria-label="Beat" value={beat} onChange={(e) => setBeat(e.target.value)} placeholder="Beat 01 · G.S. Road" className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs font-medium text-white bg-[#0D9488] rounded-lg hover:bg-[#0F766E]">Add Doctor</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
