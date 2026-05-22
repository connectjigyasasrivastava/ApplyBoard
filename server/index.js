import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createApplication,
  deleteApplication,
  getApplications,
  getMetrics,
  updateApplication
} from './store.js';

const app = express();
const port = process.env.PORT || 5001;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDist = path.resolve(__dirname, '..', 'client', 'dist');

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => {
  res.json({ ok: true, name: 'ApplyBoard', time: new Date().toISOString() });
});

app.get('/api/applications', async (req, res, next) => {
  try {
    const applications = await getApplications(req.query);
    res.json(applications);
  } catch (error) {
    next(error);
  }
});

app.post('/api/applications', async (req, res, next) => {
  try {
    const application = await createApplication(req.body);
    res.status(201).json(application);
  } catch (error) {
    next(error);
  }
});

app.patch('/api/applications/:id', async (req, res, next) => {
  try {
    const application = await updateApplication(req.params.id, req.body);
    res.json(application);
  } catch (error) {
    next(error);
  }
});

app.delete('/api/applications/:id', async (req, res, next) => {
  try {
    await deleteApplication(req.params.id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

app.get('/api/metrics', async (req, res, next) => {
  try {
    const metrics = await getMetrics();
    res.json(metrics);
  } catch (error) {
    next(error);
  }
});

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(clientDist));
  app.use((req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.use((error, req, res, next) => {
  const status = error.status || 500;
  res.status(status).json({
    message: error.message || 'Something went wrong'
  });
});

const server = app.listen(port, () => {
  console.log(`ApplyBoard server running on port ${port}`);
});

server.keepAliveTimeout = 65000;
