import cors from 'cors';
import express from 'express';
import { SimulationEngine } from './simulation.js';

const PORT = Number(process.env.PORT) || 4000;
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';
const TICK_INTERVAL_MS = 250;

const app = express();
const engine = new SimulationEngine();

app.use(
  cors({
    origin: CORS_ORIGIN === '*' ? '*' : CORS_ORIGIN.split(',').map((o) => o.trim()),
  })
);
app.use(express.json());

setInterval(() => {
  engine.step(TICK_INTERVAL_MS / 1000);
}, TICK_INTERVAL_MS);

app.get('/api/health', (_req, res) => {
  const snapshot = engine.getSnapshot();
  res.json({
    status: 'ok',
    running: snapshot.running,
    vehicleCount: snapshot.vehicles.length,
    uptimeSeconds: Math.floor(process.uptime()),
  });
});

app.get('/api/simulation', (req, res) => {
  res.json(engine.getSnapshot(req.query.routes !== '0'));
});

app.post('/api/simulation/start', (_req, res) => {
  engine.start();
  res.json(engine.getSnapshot());
});

app.post('/api/simulation/pause', (_req, res) => {
  engine.pause();
  res.json(engine.getSnapshot());
});

app.post('/api/simulation/reset', (_req, res) => {
  engine.reset();
  res.json(engine.getSnapshot());
});

app.post('/api/simulation/speed', (req, res) => {
  const speed = Number(req.body?.speedMultiplier);
  if (!Number.isFinite(speed) || speed <= 0) {
    res.status(400).json({ error: 'Invalid speedMultiplier' });
    return;
  }
  engine.setSpeedMultiplier(speed);
  res.json(engine.getSnapshot());
});

app.post('/api/simulation/corner-aware-speed', (req, res) => {
  const enabled = req.body?.enabled;
  if (typeof enabled !== 'boolean') {
    res.status(400).json({ error: 'enabled must be a boolean' });
    return;
  }
  engine.setCornerAwareSpeed(enabled);
  res.json(engine.getSnapshot());
});

app.post('/api/simulation/vehicles', (_req, res) => {
  const added = engine.addVehicle();
  res.status(201).json({
    vehicle: added,
    snapshot: engine.getSnapshot(),
  });
});

app.listen(PORT, () => {
  console.log(`Vehicle simulation API listening on http://localhost:${PORT}`);
});
