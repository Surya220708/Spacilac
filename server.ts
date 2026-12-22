import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'spacilac-frontline' });
  });

  // Voice-to-DCR AI Extraction endpoint (gemini-helium via Interactions API)
  app.post('/api/ai/parse-dcr', async (req, res) => {
    try {
      const { transcript, language, doctors } = req.body ?? {};
      if (!transcript || typeof transcript !== 'string' || transcript.trim().length < 3) {
        res.status(400).json({ error: 'Please provide a call transcript to parse.' });
        return;
      }

      const ai = getAiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured in Settings > Secrets. Please add it to enable AI voice extraction.',
        });
        return;
      }

      const doctorList = Array.isArray(doctors)
        ? doctors.slice(0, 30).map((d: { name?: string; clinic?: string }) => `${d.name} (${d.clinic})`).join('; ')
        : '';

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Extract structured pharma Daily Call Report (DCR) fields from this spoken note (${language || 'English / Hinglish'}).
Known doctors: ${doctorList || 'Dr. A. K. Sharma (Apollo Clinic), Dr. P. Goswami (Down Town Hospital), Dr. R. Kalita (G.S. Road Clinic), Dr. M. Roy (Guwahati Gastro Care)'}
Spacilac brands: Adehep-400, Spacirab-DSR, Spacibile-300, Esmoshield-40, Heprox, Heprox Pro Plant.
Transcript: "${transcript.slice(0, 1000)}"`,
        system_instruction: 'Return valid JSON matching the requested schema. Extract exact brand names, sample pack integer count, doctor name, clinic, and concise follow-up note.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              doctorName: { type: 'string' },
              clinic: { type: 'string' },
              brandsDetailed: { type: 'array', items: { type: 'string' } },
              sampleBrand: { type: 'string' },
              samplesDispensed: { type: 'integer' },
              followUpNote: { type: 'string' },
              followUpDate: { type: 'string' },
            },
            required: ['doctorName', 'brandsDetailed', 'sampleBrand', 'samplesDispensed', 'followUpNote'],
          },
        },
      });

      const raw = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(raw);
      res.json({ parsed });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI parsing failed';
      console.error('parse-dcr error:', msg);
      res.status(500).json({ error: msg });
    }
  });

  // Chemist Bill OCR Extraction endpoint (gemini-helium multimodal via Interactions API)
  app.post('/api/ai/parse-ocr', async (req, res) => {
    try {
      const { imageBase64, mimeType, billText } = req.body ?? {};
      const ai = getAiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured in Settings > Secrets. Please add it to enable AI Bill OCR.',
        });
        return;
      }

      const inputBlocks: Array<
        { type: 'image'; mime_type: string; data: string } | { type: 'text'; text: string }
      > = [];

      if (imageBase64 && typeof imageBase64 === 'string') {
        const cleanData = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
        inputBlocks.push({
          type: 'image',
          mime_type: typeof mimeType === 'string' && mimeType.startsWith('image/') ? mimeType : 'image/jpeg',
          data: cleanData,
        });
      }

      inputBlocks.push({
        type: 'text',
        text: `Extract structured pharma chemist invoice data for Spacilac secondary sales verification.
${billText ? `Invoice text snippet: ${String(billText).slice(0, 1200)}` : 'Read all visible invoice lines from the attached bill image.'}
Compute invoiceTotal in INR and list line items with qty, brand, and amount.`,
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: inputBlocks,
        system_instruction: 'Return valid JSON matching the requested schema for Indian pharmaceutical chemist invoices.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              chemistName: { type: 'string' },
              invoiceNo: { type: 'string' },
              invoiceDate: { type: 'string' },
              stockistName: { type: 'string' },
              invoiceTotal: { type: 'number' },
              spacilacShareEstimate: { type: 'number' },
              lineItems: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    brand: { type: 'string' },
                    quantity: { type: 'string' },
                    amount: { type: 'number' },
                  },
                  required: ['brand', 'quantity', 'amount'],
                },
              },
            },
            required: ['chemistName', 'invoiceNo', 'invoiceTotal', 'lineItems'],
          },
        },
      });

      const raw = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(raw);
      res.json({ parsed });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'OCR extraction failed';
      console.error('parse-ocr error:', msg);
      res.status(500).json({ error: msg });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: process.env.DISABLE_HMR !== 'true' },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('/{*splat}', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Spacilac Frontline server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
