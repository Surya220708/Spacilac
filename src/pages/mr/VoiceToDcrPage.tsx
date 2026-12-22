import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Loader2, Mic, MicOff, Send, ShieldAlert, ShieldCheck, Sparkles, Volume2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { evaluateUcpmpSampleCap } from '../../utils/sfaLogic';
import type { VoiceLanguage } from '../../types';
import { StatusText } from '../../components/UiPrimitives';

const BRANDS = ['Adehep-400', 'Spacirab-DSR', 'Spacibile-300', 'Esmoshield-40', 'Heprox', 'Heprox Pro Plant'];

const VOICE_PRESETS: Array<{
  label: string;
  language: VoiceLanguage;
  transcript: string;
  doctorHint: string;
  brands: string[];
  sampleBrand: string;
  samples: number;
  note: string;
}> = [
  {
    label: 'EN · Apollo Clinic (Safe)',
    language: 'English / Hinglish',
    transcript: 'Met Dr. A. K. Sharma at Apollo Clinic, detailed Adehep-400 and Spacirab-DSR, gave 2 sample strips of Adehep-400, doctor asked for study reprint next week.',
    doctorHint: 'Dr. A. K. Sharma',
    brands: ['Adehep-400', 'Spacirab-DSR'],
    sampleBrand: 'Adehep-400',
    samples: 2,
    note: 'Follow up with clinical study reprint next week',
  },
  {
    label: 'HI · Dr. Kalita (11/12 Cap)',
    language: 'Hindi',
    transcript: 'Dr. R. Kalita se G.S. Road Clinic mein mulaqat hui. Spacibile-300 aur Adehep-400 detail kiya. 1 sample pack diya aur ALT Week 4 data bhejne ka promise kiya.',
    doctorHint: 'Dr. R. Kalita',
    brands: ['Spacibile-300', 'Adehep-400'],
    sampleBrand: 'Spacibile-300',
    samples: 1,
    note: 'Share ALT Week 4 hepatic recovery reprint',
  },
  {
    label: 'AS · Dr. M. Roy (Hard-Stop)',
    language: 'Assamese',
    transcript: 'Dr. M. Roy Guwahati Gastro Care logot bhet hol. Spacirab-DSR detailed korilu aru 1 strip sample dibo bisarisilu.',
    doctorHint: 'Dr. M. Roy',
    brands: ['Spacirab-DSR', 'Esmoshield-40'],
    sampleBrand: 'Spacirab-DSR',
    samples: 1,
    note: 'Sample hard-stop triggered — schedule clinical briefing without sample',
  },
];

interface SpeechRecInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const WAVE_DELAYS = [0, 120, 240, 80, 320, 160, 280, 60, 200, 360, 140, 260, 100, 300];

export function VoiceToDcrPage() {
  const [params] = useSearchParams();
  const { doctors, dcrs, submitDcr, pushToast } = useApp();
  const initialDoc = params.get('doctorId') || doctors[0]?.id || '';

  const [language, setLanguage] = useState<VoiceLanguage>('English / Hinglish');
  const [transcript, setTranscript] = useState(VOICE_PRESETS[0].transcript);
  const [doctorId, setDoctorId] = useState(initialDoc);
  const [brandsDetailed, setBrandsDetailed] = useState<string[]>(['Adehep-400', 'Spacirab-DSR']);
  const [sampleBrand, setSampleBrand] = useState('Adehep-400');
  const [samplesDispensed, setSamplesDispensed] = useState(2);
  const [followUpNote, setFollowUpNote] = useState('Follow up with clinical study reprint next week');
  const [followUpDate, setFollowUpDate] = useState('Dec 28, 2026');
  const [recording, setRecording] = useState(false);
  const [simulatingWave, setSimulatingWave] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const recRef = useRef<SpeechRecInstance | null>(null);

  const selectedDoc = doctors.find((d) => d.id === doctorId) || doctors[0];
  const ucpmp = selectedDoc
    ? evaluateUcpmpSampleCap(selectedDoc.annualPacksDispensed, samplesDispensed, 12)
    : null;
  const waveActive = recording || simulatingWave;

  const usedCount = selectedDoc?.annualPacksDispensed || 0;
  const usedPct = Math.min(100, (usedCount / 12) * 100);
  const addPct = Math.min(100 - usedPct, (samplesDispensed / 12) * 100);
  const exceedsCap = usedCount + samplesDispensed > 12;

  const toggleRecording = () => {
    if (recording) {
      recRef.current?.stop();
      setRecording(false);
      return;
    }
    const SpeechRec = (window as unknown as { SpeechRecognition?: new () => SpeechRecInstance; webkitSpeechRecognition?: new () => SpeechRecInstance })
      .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecInstance }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setSimulatingWave(true);
      setTimeout(() => setSimulatingWave(false), 2200);
      pushToast('Mic unavailable in this browser — live waveform preview shown. Pick a preset or edit text below.', 'info');
      return;
    }

    const rec = new SpeechRec();
    rec.lang = language === 'Hindi' ? 'hi-IN' : 'en-IN';
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (event) => {
      let combined = '';
      for (let i = 0; i < event.results.length; i += 1) {
        combined += event.results[i][0].transcript + ' ';
      }
      setTranscript(combined.trim());
    };
    rec.onerror = () => setRecording(false);
    rec.onend = () => setRecording(false);
    recRef.current = rec;
    setRecording(true);
    rec.start();
  };

  const applyPreset = (preset: (typeof VOICE_PRESETS)[number]) => {
    setLanguage(preset.language);
    setTranscript(preset.transcript);
    const match = doctors.find((d) => d.name.toLowerCase().includes(preset.doctorHint.toLowerCase()));
    if (match) setDoctorId(match.id);
    setBrandsDetailed(preset.brands);
    setSampleBrand(preset.sampleBrand);
    setSamplesDispensed(preset.samples);
    setFollowUpNote(preset.note);
    setSimulatingWave(true);
    setTimeout(() => setSimulatingWave(false), 1400);
    pushToast(`Loaded ${preset.language} voice sample for ${preset.doctorHint}.`, 'info');
  };

  const handleExtractAi = async () => {
    if (!transcript.trim()) {
      pushToast('Speak or enter a call note first.', 'warning');
      return;
    }
    setExtracting(true);
    try {
      const resp = await fetch('/api/ai/parse-dcr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript,
          language,
          doctors: doctors.map((d) => ({ name: d.name, clinic: d.clinic })),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        pushToast(data.error || 'AI extraction failed.', 'error');
        return;
      }
      const p = data.parsed || {};
      if (p.doctorName) {
        const match = doctors.find((d) => d.name.toLowerCase().includes(String(p.doctorName).toLowerCase()));
        if (match) setDoctorId(match.id);
      }
      if (Array.isArray(p.brandsDetailed) && p.brandsDetailed.length > 0) {
        const valid = p.brandsDetailed.filter((b: string) => BRANDS.includes(b));
        if (valid.length > 0) setBrandsDetailed(valid);
      }
      if (p.sampleBrand && BRANDS.includes(p.sampleBrand)) setSampleBrand(p.sampleBrand);
      if (typeof p.samplesDispensed === 'number' && p.samplesDispensed >= 0) {
        setSamplesDispensed(Math.min(12, Math.floor(p.samplesDispensed)));
      }
      if (p.followUpNote) setFollowUpNote(String(p.followUpNote));
      if (p.followUpDate) setFollowUpDate(String(p.followUpDate));
      pushToast('Structured DCR fields extracted via AI.', 'success');
    } catch {
      pushToast('Network error contacting AI extractor.', 'error');
    } finally {
      setExtracting(false);
    }
  };

  const toggleBrand = (brand: string) => {
    setBrandsDetailed((prev) => {
      if (prev.includes(brand)) {
        return prev.length > 1 ? prev.filter((b) => b !== brand) : prev;
      }
      return prev.length < 6 ? [...prev, brand] : prev;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoc) return;
    setSubmitting(true);
    await submitDcr({
      doctorId: selectedDoc.id,
      brandsDetailed,
      sampleBrand,
      samplesDispensed,
      transcript,
      language,
      followUpNote,
      followUpDate,
      dwellMin: 14,
    });
    setSubmitting(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#0F172A] dark:text-white">Quick Voice-to-DCR & Call Logging</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Speak naturally in English/Hinglish, Hindi, or Assamese to auto-fill your Daily Call Report with UCPMP safety checks
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
          <ShieldCheck className="w-4 h-4" /> Mock-GPS Guard Active · 14 min dwell verified
        </span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        <form onSubmit={handleSubmit} className="xl:col-span-2 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          {/* Voice Capture + Live Equalizer */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={toggleRecording}
                aria-label={recording ? 'Stop voice recording' : 'Start voice recording'}
                className={`w-14 h-14 rounded-full flex items-center justify-center text-white shrink-0 transition-transform active:scale-95 ${
                  recording ? 'bg-red-600 hover:bg-red-700' : 'bg-[#0D9488] hover:bg-[#0F766E]'
                }`}
              >
                {recording ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
              </button>
              <div>
                <div className="flex items-center gap-3">
                  <p className="text-sm font-semibold text-[#0F172A] dark:text-white">
                    {recording ? 'Listening... tap to stop' : simulatingWave ? 'Capturing sample voice note...' : 'Tap to Speak'}
                  </p>
                  {/* Animated equalizer waveform */}
                  <div className="flex items-center gap-0.5 h-5" aria-hidden="true">
                    {WAVE_DELAYS.map((delay, idx) => (
                      <span
                        key={idx}
                        className={`w-0.5 h-full rounded-full transition-opacity ${
                          waveActive
                            ? 'voice-bar bg-[#0D9488] dark:bg-[#2DD4BF] opacity-100'
                            : 'bg-slate-300 dark:bg-slate-700 opacity-70 scale-y-[0.28]'
                        }`}
                        style={waveActive ? { animationDelay: `${delay}ms` } : undefined}
                      />
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg mt-2">
                  {(['English / Hinglish', 'Hindi', 'Assamese'] as VoiceLanguage[]).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setLanguage(lang)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                        language === lang ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleExtractAi}
              disabled={extracting}
              className="px-4 py-2 text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF] bg-teal-50 dark:bg-[#0D9488]/15 hover:bg-teal-100 dark:hover:bg-[#0D9488]/25 border border-teal-200 dark:border-[#0D9488]/40 rounded-lg flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-60"
            >
              {extracting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              Extract Fields with AI
            </button>
          </div>

          {/* One-Tap Multilingual Voice Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <Volume2 className="w-3.5 h-3.5" /> Try voice sample:
            </span>
            {VOICE_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyPreset(preset)}
                className="px-2.5 py-1 text-[11px] font-medium rounded-md bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#0D9488] transition-colors"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="dcr-transcript" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Speech Transcription
            </label>
            <textarea
              id="dcr-transcript"
              rows={3}
              required
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]/30 focus:border-[#0D9488]"
            />
          </div>

          {/* Structured Form Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="dcr-doctor" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Doctor & Facility
              </label>
              <select
                id="dcr-doctor"
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} · {d.clinic} ({d.annualPacksDispensed}/12 used)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="dcr-sample-brand" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Sample Brand & Packs
              </label>
              <div className="flex gap-2">
                <select
                  id="dcr-sample-brand"
                  value={sampleBrand}
                  onChange={(e) => setSampleBrand(e.target.value)}
                  className="flex-1 px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                >
                  {BRANDS.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
                <input
                  type="number"
                  min={0}
                  max={12}
                  aria-label="Number of sample packs"
                  value={samplesDispensed}
                  onChange={(e) => setSamplesDispensed(Math.max(0, Math.min(12, Number(e.target.value))))}
                  className="w-20 px-3 py-2 text-sm tabular-nums bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Detailed Brands</span>
            <div className="flex flex-wrap gap-2">
              {BRANDS.map((brand) => {
                const active = brandsDetailed.includes(brand);
                return (
                  <button
                    key={brand}
                    type="button"
                    onClick={() => toggleBrand(brand)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                      active
                        ? 'bg-[#0D9488] text-white border-[#0D9488]'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {brand}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live UCPMP Guardrail Banner + Visual 12-Pack Meter */}
          {ucpmp && (
            <div
              className={`p-4 rounded-xl border space-y-2.5 text-xs ${
                ucpmp.status === 'Hard-Stop'
                  ? 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900 text-red-800 dark:text-red-300'
                  : ucpmp.status === 'Warning'
                    ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300'
                    : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {ucpmp.status === 'Hard-Stop' ? (
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold">
                      UCPMP Compliance Guardrail · {ucpmp.status === 'Hard-Stop' ? 'HARD-STOP BLOCKED' : ucpmp.status}
                    </p>
                    <span className="tabular-nums font-semibold">
                      {usedCount} + {samplesDispensed} = {usedCount + samplesDispensed} / 12
                    </span>
                  </div>
                  <p className="mt-0.5">{ucpmp.message}</p>
                </div>
              </div>
              {/* Stacked 12-Pack Meter */}
              <div className="h-2.5 w-full bg-white/80 dark:bg-slate-900 rounded-full overflow-hidden flex border border-black/5 dark:border-white/10">
                <div
                  className={`h-full transition-all ${usedCount >= 12 ? 'bg-red-500' : 'bg-[#0F172A] dark:bg-slate-300'}`}
                  style={{ width: `${usedPct}%` }}
                />
                {samplesDispensed > 0 && (
                  <div
                    className={`h-full transition-all ${exceedsCap ? 'bg-red-500' : 'bg-[#0D9488]'}`}
                    style={{ width: `${addPct}%` }}
                  />
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="dcr-followup" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Next Follow-Up Action
              </label>
              <input
                id="dcr-followup"
                type="text"
                value={followUpNote}
                onChange={(e) => setFollowUpNote(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="dcr-date" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Follow-Up Date
              </label>
              <input
                id="dcr-date"
                type="text"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
            {submitting ? 'Syncing DCR...' : 'Confirm & Submit DCR'}
          </button>
        </form>

        {/* Today's Logged Calls */}
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">Today's Logged Calls ({dcrs.length})</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Live synced with Manager Approval Queue</p>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[610px] overflow-y-auto">
            {dcrs.slice(0, 8).map((item) => (
              <div key={item.id} className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900 dark:text-white">{item.doctorName}</span>
                  <StatusText
                    label={item.status}
                    tone={item.status === 'Approved' ? 'emerald' : item.status === 'Pending' ? 'amber' : 'red'}
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{item.clinic} · {item.language}</p>
                <p className="text-xs text-slate-700 dark:text-slate-300 mt-1">
                  {item.brandsDetailed.join(', ')} · {item.samplesDispensed} sample(s)
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
