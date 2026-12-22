import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CheckCircle2, ChevronLeft, ChevronRight, Maximize2, Share2, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { VISUAL_AID_DECKS } from '../../data/seedData';

const SLIDE_ANGLES = [
  'Clinical Efficacy & Biomarker Reduction',
  'Mechanism of Action & Optimal Dosing',
  'Real-World Prescriber Share & Compliance',
  'Safety Profile & UCPMP Clinical Summary',
];

export function MrDetailingAidPage() {
  const { doctors, logConsentShare } = useApp();
  const [filter, setFilter] = useState<'All' | 'Hepatology' | 'Gastroenterology' | 'Clinical Nutrition'>('All');
  const [selectedId, setSelectedId] = useState(VISUAL_AID_DECKS[0].id);
  const [slideIdx, setSlideIdx] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [shareDoctor, setShareDoctor] = useState(doctors[0]?.name || 'Dr. A. K. Sharma');

  const decks = VISUAL_AID_DECKS.filter((d) => filter === 'All' || d.therapy === filter);
  const activeDeck = decks.find((d) => d.id === selectedId) || decks[0];
  const slideTotal = activeDeck.slides;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setSlideIdx((s) => Math.min(slideTotal - 1, s + 1));
      } else if (e.key === 'ArrowLeft') {
        setSlideIdx((s) => Math.max(0, s - 1));
      } else if (e.key === 'Escape' && fullscreen) {
        setFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [slideTotal, fullscreen]);

  const currentAngle = SLIDE_ANGLES[slideIdx % SLIDE_ANGLES.length];
  const dynamicChartData = activeDeck.chartData.map((row, idx) => ({
    ...row,
    value: slideIdx === 0 ? row.value : Math.max(8, Math.round(row.value * (0.72 + ((idx + slideIdx) % 3) * 0.18))),
  }));

  const renderSlideBody = () => (
    <div key={`${activeDeck.id}-${slideIdx}`} className="space-y-4 animate-slide-panel">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div>
          <span className="text-[11px] font-medium text-[#0F766E] dark:text-[#2DD4BF]">
            MLR-Approved · Valid Till {activeDeck.validTill} · Slide {slideIdx + 1} of {activeDeck.slides}
          </span>
          <h3 className="text-lg font-semibold text-[#0F172A] dark:text-white mt-0.5">{activeDeck.title}</h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">{currentAngle} — {activeDeck.subtitle}</p>
        </div>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">{activeDeck.therapy}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
        <div className="h-56 w-full bg-[#F8FAFC] dark:bg-[#0D1322] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dynamicChartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="metric" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <Tooltip />
              <Bar dataKey="value" fill="#0D9488" radius={[6, 6, 0, 0]} barSize={36} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <ul className="space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          {activeDeck.highlights.map((h) => (
            <li key={h} className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF] shrink-0 mt-1" />
              <span>{h}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Interactive Filmstrip Thumbnail Selector */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {Array.from({ length: activeDeck.slides }).map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setSlideIdx(i)}
            className={`px-3 py-1.5 rounded-lg border text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
              i === slideIdx
                ? 'bg-[#0F172A] dark:bg-[#0D9488] text-white border-[#0F172A] dark:border-[#0D9488]'
                : 'bg-[#F8FAFC] dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#0D9488]'
            }`}
          >
            Slide {i + 1} · {SLIDE_ANGLES[i % SLIDE_ANGLES.length].split(' ')[0]}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSlideIdx((s) => Math.max(0, s - 1))}
            disabled={slideIdx === 0}
            aria-label="Previous slide"
            className="p-2 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs tabular-nums text-slate-600 dark:text-slate-400">
            {slideIdx + 1} / {activeDeck.slides}
          </span>
          <button
            type="button"
            onClick={() => setSlideIdx((s) => Math.min(activeDeck.slides - 1, s + 1))}
            disabled={slideIdx === activeDeck.slides - 1}
            aria-label="Next slide"
            className="p-2 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <span className="hidden sm:inline text-[11px] text-slate-400 ml-2">Use ← → keys</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select doctor for consent-logged share"
            value={shareDoctor}
            onChange={(e) => setShareDoctor(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg"
          >
            {doctors.map((d) => (
              <option key={d.id} value={d.name}>{d.name}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => logConsentShare(shareDoctor, activeDeck.title)}
            className="px-3.5 py-2 text-xs font-medium text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg flex items-center gap-1.5 whitespace-nowrap"
          >
            <Share2 className="w-3.5 h-3.5" /> Share via WhatsApp (Consent Logged)
          </button>
          {!fullscreen && (
            <button
              type="button"
              onClick={() => setFullscreen(true)}
              className="px-3 py-2 text-xs font-medium text-[#0F172A] dark:text-white bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg flex items-center gap-1.5 whitespace-nowrap"
            >
              <Maximize2 className="w-3.5 h-3.5" /> Clinic Mode
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#0F172A] dark:text-white">MLR-Approved e-Detailing & Visual Aids</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Offline-ready clinical slide decks and compliant HCP brochure sharing</p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
          {(['All', 'Hepatology', 'Gastroenterology', 'Clinical Nutrition'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setFilter(t);
                setSlideIdx(0);
              }}
              className={`px-3 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                filter === t ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        <div className="xl:col-span-2 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          {renderSlideBody()}
        </div>

        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">Approved Brand Deck Library ({decks.length})</h3>
          <div className="space-y-2.5">
            {decks.map((deck) => (
              <button
                key={deck.id}
                type="button"
                onClick={() => {
                  setSelectedId(deck.id);
                  setSlideIdx(0);
                }}
                className={`w-full text-left p-3.5 rounded-lg border transition-colors ${
                  deck.id === activeDeck.id
                    ? 'bg-teal-50/70 dark:bg-[#0D9488]/15 border-[#0D9488]'
                    : 'bg-[#F8FAFC] dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <p className="text-xs font-semibold text-slate-900 dark:text-white">{deck.title}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{deck.therapy} · {deck.slides} slides · Offline ready</p>
              </button>
            ))}
          </div>
        </div>
      </div>

      {fullscreen && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4 lg:p-10">
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-5xl p-8 relative shadow-2xl">
            <button
              type="button"
              onClick={() => setFullscreen(false)}
              aria-label="Exit clinic fullscreen mode"
              className="absolute top-4 right-4 p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
            {renderSlideBody()}
          </div>
        </div>
      )}
    </div>
  );
}
