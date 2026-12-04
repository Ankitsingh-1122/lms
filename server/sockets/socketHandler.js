import jwt from 'jsonwebtoken';
import { setSocketIO } from '../utils/audit.js';

export function initSockets(io) {
  setSocketIO(io);

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (token) {
        const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET || 'smartlms_dev_access_secret_change_in_production_2026');
        socket.userId = decoded.id;
      }
    } catch {
      // Allow anonymous socket for public pages, authenticated rooms require userId
    }
    next();
  });

  io.on('connection', (socket) => {
    if (socket.userId) {
      socket.join(`user:${socket.userId}`);
    }

    socket.on('join:lesson', (lessonId) => {
      if (lessonId) socket.join(`lesson:${lessonId}`);
    });

    socket.on('leave:lesson', (lessonId) => {
      if (lessonId) socket.leave(`lesson:${lessonId}`);
    });

    socket.on('join:course', (courseId) => {
      if (courseId) socket.join(`course:${courseId}`);
    });
  });
}
