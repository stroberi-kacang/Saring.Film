import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { ChildAgeProfile } from './src/types/advisory.ts';
import { checkMovieWithoutAI } from './server/crawler.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const VALID_AGE_PROFILES: readonly ChildAgeProfile[] = [
  'under_7',
  'age_7_12',
  'age_13_16',
  'all_minors',
];

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', mode: 'direct-crawler' });
  });

  app.post('/api/check-movie', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const rawTitle = typeof body.title === 'string' ? body.title.trim() : '';
      const rawYear = typeof body.year === 'string' ? body.year.trim() : undefined;
      const rawProfile =
        typeof body.ageProfile === 'string' ? body.ageProfile.trim() : 'all_minors';

      if (!rawTitle) {
        res.status(400).json({ error: 'Judul film wajib diisi.' });
        return;
      }
      if (rawTitle.length > 200) {
        res.status(400).json({ error: 'Judul film terlalu panjang (maksimal 200 karakter).' });
        return;
      }
      if (rawYear && !/^\d{4}$/.test(rawYear)) {
        res.status(400).json({ error: 'Format tahun rilis harus 4 digit angka (contoh: 2024).' });
        return;
      }

      const ageProfile: ChildAgeProfile = VALID_AGE_PROFILES.includes(
        rawProfile as ChildAgeProfile
      )
        ? (rawProfile as ChildAgeProfile)
        : 'all_minors';

      const report = await checkMovieWithoutAI(rawTitle, rawYear, ageProfile);
      res.json(report);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('[check-movie error]', message);
      res.status(500).json({
        error:
          'Terjadi kesalahan saat menelusuri sumber film di internet. Silakan coba lagi.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('/{*splat}', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SaringFilm direct crawler server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
