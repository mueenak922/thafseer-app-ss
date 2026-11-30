import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

function runPythonAiEngine(payload: any): Promise<any> {
  return new Promise((resolve, reject) => {
    const py = spawn('python3', ['/home/user/scripts/ai_engine.py']);
    let stdout = '';
    let stderr = '';
    py.stdout.on('data', (d) => {
      stdout += d.toString();
    });
    py.stderr.on('data', (d) => {
      stderr += d.toString();
    });
    py.on('close', (code) => {
      if (code !== 0 && !stdout.trim()) {
        reject(new Error(stderr || `Python exited with code ${code}`));
        return;
      }
      try {
        resolve(JSON.parse(stdout));
      } catch (e) {
        reject(new Error(`Invalid JSON from AI engine: ${stdout.slice(0, 200)}`));
      }
    });
    py.stdin.write(JSON.stringify(payload));
    py.stdin.end();
  });
}

function readJsonBody(req: any): Promise<any> {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk: any) => {
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

let cachedAllSurahs: any[] | null = null;
function getAllSurahsForSearch() {
  if (cachedAllSurahs) return cachedAllSurahs;
  const dir = path.resolve('/home/user/public/data/surahs');
  const list: any[] = [];
  for (let i = 1; i <= 114; i++) {
    const p = path.join(dir, `surah-${i}.json`);
    if (fs.existsSync(p)) {
      list.push(JSON.parse(fs.readFileSync(p, 'utf-8')));
    }
  }
  cachedAllSurahs = list;
  return list;
}

const jalalaynApiPlugin = () => {
  const middleware = async (req: any, res: any, next: any) => {
    {
      const urlObj = new URL(req.url || '/', 'http://localhost:3000');
      const pathname = urlObj.pathname;

      if (pathname === '/api/health' && req.method === 'GET') {
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            status: 'ok',
            surahs: 114,
            verses: 6236,
            pwa: true,
          })
        );
        return;
      }

      if (pathname === '/api/search' && req.method === 'GET') {
        const q = (urlObj.searchParams.get('q') || '').trim().toLowerCase();
        const limit = Math.min(parseInt(urlObj.searchParams.get('limit') || '30', 10), 100);
        if (!q) {
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ results: [] }));
          return;
        }
        try {
          const all = getAllSurahsForSearch();
          const matches: any[] = [];
          for (const sData of all) {
            for (const v of sData.verses) {
              if (
                v.key === q ||
                v.arabicVerse.toLowerCase().includes(q) ||
                v.arabicTafsirPlain.toLowerCase().includes(q) ||
                v.englishTafsir.toLowerCase().includes(q) ||
                v.malayalamVerseRef.toLowerCase().includes(q) ||
                (v.malayalamTafsirNotes && v.malayalamTafsirNotes.toLowerCase().includes(q))
              ) {
                matches.push({
                  ...v,
                  surahNameEn: sData.surah.nameEn,
                  surahNameAr: sData.surah.nameAr,
                  surahNameMl: sData.surah.nameMl,
                });
                if (matches.length >= limit) break;
              }
            }
            if (matches.length >= limit) break;
          }
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ status: 'ok', query: q, count: matches.length, results: matches }));
        } catch (err: any) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ status: 'error', message: err.message }));
        }
        return;
      }

      if (
        (pathname === '/api/translate' ||
          pathname === '/api/quiz' ||
          pathname === '/api/verify-key') &&
        req.method === 'POST'
      ) {
        try {
          const body = await readJsonBody(req);
          const mode =
            pathname === '/api/translate'
              ? 'translate'
              : pathname === '/api/quiz'
              ? 'quiz'
              : 'verify';
          const result = await runPythonAiEngine({ ...body, mode });
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(result));
        } catch (err: any) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ status: 'error', message: err.message }));
        }
        return;
      }

      next();
    }
  };

  return {
    name: 'jalalayn-api-middleware',
    configureServer(server: any) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server: any) {
      server.middlewares.use(middleware);
    },
  };
};

export default defineConfig({
  plugins: [react(), tailwindcss(), jalalaynApiPlugin()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
});
