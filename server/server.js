import 'dotenv/config';
import http from 'http';
import fs from 'fs';
import path from 'path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { Server as SocketIOServer } from 'socket.io';

import { connectDB, isUsingInMemoryDB } from './config/db.js';
import { seedDatabase } from './seedData.js';
import User from './models/User.js';
import Course from './models/Course.js';
import Certificate from './models/Certificate.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { initSockets } from './sockets/socketHandler.js';
import { generateSampleReferencePDF } from './services/pdfService.js';

import authRoutes from './routes/authRoutes.js';
import courseRoutes from './routes/courseRoutes.js';
import learningRoutes from './routes/learningRoutes.js';
import assessmentRoutes from './routes/assessmentRoutes.js';
import enrollmentRoutes from './routes/enrollmentRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import instructorRoutes from './routes/instructorRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';

const app = express();
const server = http.createServer(app);

const clientOrigin = process.env.CLIENT_URL || true;

const io = new SocketIOServer(server, {
  cors: {
    origin: clientOrigin,
    credentials: true,
  },
});
initSockets(io);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  })
);
app.use(
  cors({
    origin: clientOrigin,
    credentials: true,
  })
);
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Temporary request log — shows exactly what reaches the API (debugging the preview tunnel)
app.use('/api', (req, res, next) => {
  const start = Date.now();
  const safeUrl = req.originalUrl.replace(/([?&])access_token=[^&]*/g, '$1access_token=***');
  res.on('finish', () => {
    console.log(`[API] ${req.method} ${safeUrl} -> ${res.statusCode} (${Date.now() - start}ms)`);
  });
  next();
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', apiLimiter);

// Static local uploads fallback
app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

// Health & sample PDF resource
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    status: 'ok',
    inMemoryDB: isUsingInMemoryDB(),
    aiProvider: process.env.GEMINI_API_KEY ? 'gemini' : 'smart-fallback',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/resources/sample-guide.pdf', async (_req, res, next) => {
  try {
    const buffer = await generateSampleReferencePDF();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="smartlms-reference-guide.pdf"');
    res.send(buffer);
  } catch (err) {
    next(err);
  }
});

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/learning', learningRoutes);
app.use('/api/assessments', assessmentRoutes);
app.use('/api/commerce', enrollmentRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/instructor', instructorRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);

app.use('/api', (req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

// Single-origin deployment: serve the built client (dist) + SPA fallback so the
// whole app (UI, /api, /uploads, socket.io) works from one port — no proxy hops.
const clientDist = path.resolve(process.cwd(), '../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist, { maxAge: '1h', index: false }));
  app.get('*', (req, res) => {
    // Never cache the SPA shell — it references hashed assets that change each build.
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.use(errorHandler);

const PORT = Number(process.env.PORT || 5000);

async function startServer() {
  await connectDB();
  const [userCount, courseCount, introAiExists] = await Promise.all([
    User.countDocuments(),
    Course.countDocuments(),
    Course.exists({ slug: 'introduction-to-ai' }),
  ]);
  const needsSeed = userCount < 3 || courseCount === 0 || !introAiExists;
  await seedDatabase({ silent: false, force: Boolean(needsSeed) });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] SmartLMS API running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[Startup Error]', err);
  process.exit(1);
});
