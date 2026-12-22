import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { initDatabase } from './db.js';
import authRoutes from './routes/authRoutes.js';
import fileRoutes from './routes/fileRoutes.js';
import emergencyRoutes from './routes/emergencyRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import dataRoutes from './routes/dataRoutes.js';

initDatabase();

const app = express();
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || origin === config.corsOrigin || origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) {
        return cb(null, true);
      }
      cb(null, false);
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: '5mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'Grace Office API',
    aiMode: config.anthropicApiKey ? 'claude' : 'local',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/files', fileRoutes);
app.use('/api/emergency', emergencyRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/data', dataRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});

app.listen(config.port, () => {
  console.log(`Grace Office backend listening on http://localhost:${config.port}`);
  console.log(`Database: ${config.dbPath}`);
  console.log(`AI Mode: ${config.anthropicApiKey ? `Claude API (${config.claudeModel})` : 'Safe Local Tool-Calling Engine (set ANTHROPIC_API_KEY for Claude)'}`);
});
