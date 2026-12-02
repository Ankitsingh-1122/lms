import 'dotenv/config';
import http from 'http';
import path from 'path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { Server as SocketIOServer } from 'socket.io';

import { connectDB, isUsingInMemoryDB } from './config/db.js';
import { seedDatabase } from './seedData.js';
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

const clientOrigin = process.env.CLIENT_URL || 'http://localhost:5173';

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

app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

app.use(errorHandler);

const PORT = Number(process.env.PORT || 5000);

async function startServer() {
  await connectDB();
  const certCount = await Certificate.countDocuments();
  await seedDatabase({ silent: false, force: isUsingInMemoryDB() && certCount === 0 });

  server.listen(PORT, () => {
    console.log(`[Server] SmartLMS API running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[Startup Error]', err);
  process.exit(1);
});
