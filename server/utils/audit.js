import AuditLog from '../models/AuditLog.js';
import Notification from '../models/Notification.js';

let ioInstance = null;

export function setSocketIO(io) {
  ioInstance = io;
}

export function getSocketIO() {
  return ioInstance;
}

export async function logAudit({ actor, action, targetType, targetId = '', details = '', req = null }) {
  try {
    await AuditLog.create({
      actor: actor._id,
      actorName: actor.name,
      actorRole: actor.role,
      action,
      targetType,
      targetId: String(targetId),
      details,
      ipAddress: req?.ip || '',
    });
  } catch (err) {
    console.warn('[AuditLog] Failed to record:', err.message);
  }
}

export async function notifyUser({ recipientId, senderId = null, type = 'system', title, message, link = '' }) {
  const notification = await Notification.create({
    recipient: recipientId,
    sender: senderId,
    type,
    title,
    message,
    link,
  });

  if (ioInstance) {
    ioInstance.to(`user:${recipientId.toString()}`).emit('notification:new', notification);
  }

  return notification;
}
