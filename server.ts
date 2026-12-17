import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createInitialAppState } from './src/data/aquacultureConfig.ts';
import type { AppStatePayload, SensorReadingSnapshot } from './src/types/aquaguard.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'aquaguard-db.json');

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readPersistedState(): AppStatePayload {
  ensureDataDir();
  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialAppState();
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as AppStatePayload;
    if (!parsed || !Array.isArray(parsed.ponds) || parsed.ponds.length === 0) {
      const fallback = createInitialAppState();
      fs.writeFileSync(DB_FILE, JSON.stringify(fallback, null, 2), 'utf-8');
      return fallback;
    }
    return parsed;
  } catch {
    const fallback = createInitialAppState();
    fs.writeFileSync(DB_FILE, JSON.stringify(fallback, null, 2), 'utf-8');
    return fallback;
  }
}

function writePersistedState(state: AppStatePayload): void {
  ensureDataDir();
  const tempPath = `${DB_FILE}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(state, null, 2), 'utf-8');
  fs.renameSync(tempPath, DB_FILE);
}

async function startServer(): Promise<void> {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'AQUAGUARD X', timestamp: new Date().toISOString() });
  });

  app.get('/api/state', (_req, res) => {
    const state = readPersistedState();
    res.json(state);
  });

  app.put('/api/state', (req, res) => {
    const payload = req.body as AppStatePayload;
    if (!payload || !Array.isArray(payload.ponds) || !payload.settings) {
      res.status(400).json({ error: 'Invalid application state payload' });
      return;
    }
    writePersistedState(payload);
    res.json({ ok: true, savedAt: new Date().toISOString() });
  });

  // Future IoT Hardware Ingestion Endpoint
  app.post('/api/iot/readings', (req, res) => {
    const { pondId, sensorNodeId, reading } = req.body as {
      pondId?: string;
      sensorNodeId?: string;
      reading?: Partial<SensorReadingSnapshot>;
    };

    if ((!pondId && !sensorNodeId) || !reading) {
      res.status(400).json({ error: 'pondId or sensorNodeId and reading are required' });
      return;
    }

    const state = readPersistedState();
    const pondIndex = state.ponds.findIndex(
      (p) => (pondId && p.id === pondId) || (sensorNodeId && p.sensorNodeId === sensorNodeId)
    );

    if (pondIndex === -1) {
      res.status(404).json({ error: 'Matching pond or sensor node not found' });
      return;
    }

    const targetPond = state.ponds[pondIndex];
    const nowIso = new Date().toISOString();
    const updatedSnapshot: SensorReadingSnapshot = {
      timestamp: nowIso,
      do: typeof reading.do === 'number' ? reading.do : targetPond.currentSensor.do,
      temperature:
        typeof reading.temperature === 'number'
          ? reading.temperature
          : targetPond.currentSensor.temperature,
      ph: typeof reading.ph === 'number' ? reading.ph : targetPond.currentSensor.ph,
      salinity:
        typeof reading.salinity === 'number' ? reading.salinity : targetPond.currentSensor.salinity,
      turbidity:
        typeof reading.turbidity === 'number'
          ? reading.turbidity
          : targetPond.currentSensor.turbidity,
    };

    targetPond.currentSensor = updatedSnapshot;
    targetPond.lastCommunication = nowIso;
    targetPond.sensorConnected = true;
    targetPond.sensorHistory = [...targetPond.sensorHistory.slice(-240), updatedSnapshot];
    state.ponds[pondIndex] = targetPond;
    writePersistedState(state);

    res.json({ ok: true, pondId: targetPond.id, reading: updatedSnapshot });
  });

  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`AQUAGUARD X server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start AQUAGUARD X server:', err);
  process.exit(1);
});
