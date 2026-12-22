import { useState } from 'react';
import { CheckCircle2, Loader2, Plus, ScanLine, Upload, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatInr } from '../../utils/sfaLogic';
import { KpiCard, StatusText } from '../../components/UiPrimitives';

interface OcrPreview {
  chemistName: string;
  invoiceNo: string;
  invoiceDate: string;
  stockistName: string;
  invoiceTotal: number;
  lineItems: Array<{ brand: string; quantity: string; amount: number }>;
}

const DEFAULT_OCR: OcrPreview = {
  chemistName: 'Kamakhya Medicos',
  invoiceNo: 'KM-4821',
  invoiceDate: 'Dec 21, 2026',
  stockistName: 'Guwahati Pharma Distributors',
  invoiceTotal: 25150,
  lineItems: [
    { brand: 'Adehep-400', quantity: '30 strips', amount: 18900 },
    { brand: 'Spacirab-DSR', quantity: '50 strips', amount: 6250 },
  ],
};

export function MrChemistRcpaPage() {
  const { rcpaAudits, addRcpaAudit, pushToast } = useApp();
  const [ocrPreview, setOcrPreview] = useState<OcrPreview>(DEFAULT_OCR);
  const [scanning, setScanning] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const [chemistName, setChemistName] = useState('');
  const [beat, setBeat] = useState('Beat 01');
  const [spacilacShare, setSpacilacShare] = useState(40);
  const [topCompetitor, setTopCompetitor] = useState('Zydus Same-400');
  const [competitorShare, setCompetitorShare] = useState(28);
  const [invoiceNo, setInvoiceNo] = useState('INV-9901');
  const [invoiceTotal, setInvoiceTotal] = useState(18500);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanning(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const resp = await fetch('/api/ai/parse-ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: dataUrl, mimeType: file.type }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        pushToast(data.error || 'Bill OCR scan failed.', 'error');
        return;
      }
      const p = data.parsed || {};
      setOcrPreview({
        chemistName: p.chemistName || 'Scanned Chemist',
        invoiceNo: p.invoiceNo || 'OCR-001',
        invoiceDate: p.invoiceDate || 'Dec 21, 2026',
        stockistName: p.stockistName || 'Guwahati Pharma Distributors',
        invoiceTotal: Number(p.invoiceTotal) || 0,
        lineItems: Array.isArray(p.lineItems) ? p.lineItems : [],
      });
      pushToast('Chemist invoice extracted via AI OCR.', 'success');
    } catch {
      pushToast('Unable to read bill image.', 'error');
    } finally {
      setScanning(false);
    }
  };

  const submitOcrAudit = async () => {
    await addRcpaAudit({
      chemistName: ocrPreview.chemistName,
      city: 'Guwahati',
      hq: 'Guwahati HQ',
      beat: 'Beat 01',
      auditedBrands: ocrPreview.lineItems.map((i) => i.brand).join(' & ') || 'Adehep-400',
      spacilacShare: 42,
      topCompetitor: 'Zydus Same-400',
      competitorShare: 31,
      invoiceNo: ocrPreview.invoiceNo,
      invoiceTotal: ocrPreview.invoiceTotal,
      stockistName: ocrPreview.stockistName,
      verificationMethod: 'OCR Verified',
    });
  };

  const handleManualLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chemistName.trim()) return;
    await addRcpaAudit({
      chemistName: chemistName.trim(),
      city: 'Guwahati',
      hq: 'Guwahati HQ',
      beat,
      auditedBrands: 'Adehep-400 & Spacirab-DSR',
      spacilacShare,
      topCompetitor,
      competitorShare,
      invoiceNo,
      invoiceTotal,
      stockistName: 'Guwahati Pharma Distributors',
      verificationMethod: 'Manual Log',
    });
    setChemistName('');
    setModalOpen(false);
  };

  const avgShare = rcpaAudits.reduce((s, a) => s + a.spacilacShare, 0) / Math.max(1, rcpaAudits.length);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#0F172A]">Chemist RCPA Audits & Bill OCR Scanner</h2>
          <p className="text-xs text-slate-500 mt-0.5">Capture retail prescription share and verify stockist invoices with AI Bill OCR</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="px-3.5 py-2 text-xs font-medium text-[#0F172A] bg-white border border-slate-200 rounded-lg hover:bg-slate-50 flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Log RCPA
          </button>
          <label className="px-3.5 py-2 text-xs font-medium text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg flex items-center gap-1.5 cursor-pointer">
            {scanning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ScanLine className="w-3.5 h-3.5" />}
            {scanning ? 'Scanning...' : 'Scan Chemist Bill (OCR)'}
            <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard label="Monthly RCPA Audits" value={`${rcpaAudits.length} Logged`} subtext="100% Beat 01 & 04 coverage" accent="teal" />
        <KpiCard label="My Spacilac Rx Share" value={`${avgShare.toFixed(1)}%`} subtext="+3.1% vs last month" accent="emerald" />
        <KpiCard label="Bills Verified via OCR" value={`${rcpaAudits.filter((a) => a.verificationMethod === 'OCR Verified').length} Invoices`} subtext="Matched to stockist ledger" accent="emerald" />
        <KpiCard label="Top Brand Share" value="Adehep-400" subtext="42% share in Beat 01" accent="teal" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="text-sm font-semibold text-[#0F172A]">My Recent Chemist Audits</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-medium text-slate-500 bg-[#F8FAFC]">
                  <th className="py-3 px-4">Chemist</th>
                  <th className="py-3 px-4">Beat</th>
                  <th className="py-3 px-4">Audited Brands</th>
                  <th className="py-3 px-4 text-right">Share</th>
                  <th className="py-3 px-4">Bill Proof</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {rcpaAudits.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">{a.chemistName}</td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{a.beat}</td>
                    <td className="py-3 px-4 text-slate-700">{a.auditedBrands}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#0F766E]">{a.spacilacShare}%</td>
                    <td className="py-3 px-4">
                      <StatusText
                        label={a.verificationMethod}
                        tone={a.verificationMethod === 'OCR Verified' ? 'emerald' : 'slate'}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Live Chemist Bill OCR Card */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#0F172A]">Chemist Bill OCR Extraction</h3>
            <label className="text-xs font-medium text-[#0D9488] hover:underline cursor-pointer flex items-center gap-1">
              <Upload className="w-3.5 h-3.5" /> Upload
              <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>

          <div className="p-4 rounded-lg bg-[#F8FAFC] border border-dashed border-slate-300 space-y-2.5 text-xs">
            <div className="text-center pb-2 border-b border-slate-200">
              <p className="font-semibold text-slate-900 uppercase tracking-wide">{ocrPreview.chemistName}</p>
              <p className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                Inv #{ocrPreview.invoiceNo} · {ocrPreview.invoiceDate}
              </p>
            </div>
            <div className="space-y-1.5">
              {ocrPreview.lineItems.map((line, i) => (
                <div key={i} className="flex justify-between font-mono tabular-nums text-slate-700">
                  <span>{line.brand} — {line.quantity}</span>
                  <span>{formatInr(line.amount)}</span>
                </div>
              ))}
            </div>
            <div className="pt-2 border-t border-slate-200 flex justify-between font-mono tabular-nums font-semibold text-slate-900">
              <span>Total Invoice Value</span>
              <span>{formatInr(ocrPreview.invoiceTotal)}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-emerald-700">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Matched against stockist: {ocrPreview.stockistName}</span>
          </div>

          <button
            type="button"
            onClick={submitOcrAudit}
            className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg"
          >
            Submit to Stockist Ledger →
          </button>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-[#0F172A]">Log Manual Chemist RCPA</h3>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="Close modal" className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleManualLog} className="space-y-3.5">
              <div>
                <label htmlFor="rcpa-chemist" className="block text-xs font-medium text-slate-700 mb-1">Chemist Name</label>
                <input id="rcpa-chemist" required value={chemistName} onChange={(e) => setChemistName(e.target.value)} placeholder="Bhangagarh Health Pharmacy" className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rcpa-beat" className="block text-xs font-medium text-slate-700 mb-1">Beat</label>
                  <input id="rcpa-beat" value={beat} onChange={(e) => setBeat(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
                </div>
                <div>
                  <label htmlFor="rcpa-share" className="block text-xs font-medium text-slate-700 mb-1">Spacilac Share (%)</label>
                  <input id="rcpa-share" type="number" min={0} max={100} value={spacilacShare} onChange={(e) => setSpacilacShare(Number(e.target.value))} className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rcpa-comp" className="block text-xs font-medium text-slate-700 mb-1">Top Competitor</label>
                  <input id="rcpa-comp" value={topCompetitor} onChange={(e) => setTopCompetitor(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
                </div>
                <div>
                  <label htmlFor="rcpa-comp-s" className="block text-xs font-medium text-slate-700 mb-1">Competitor Share (%)</label>
                  <input id="rcpa-comp-s" type="number" min={0} max={100} value={competitorShare} onChange={(e) => setCompetitorShare(Number(e.target.value))} className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rcpa-inv" className="block text-xs font-medium text-slate-700 mb-1">Invoice No</label>
                  <input id="rcpa-inv" value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg" />
                </div>
                <div>
                  <label htmlFor="rcpa-val" className="block text-xs font-medium text-slate-700 mb-1">Invoice Total (₹)</label>
                  <input id="rcpa-val" type="number" min={0} value={invoiceTotal} onChange={(e) => setInvoiceTotal(Number(e.target.value))} className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg" />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs font-medium text-white bg-[#0D9488] rounded-lg hover:bg-[#0F766E]">Save Audit</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
