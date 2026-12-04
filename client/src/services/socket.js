import { io } from 'socket.io-client';
import { backendOrigin } from './backendUrl';

let socket = null;

export function connectSocket(token) {
  if (socket && socket.connected) return socket;
  const url = import.meta.env.VITE_SOCKET_URL || backendOrigin() || undefined;
  socket = io(url, {
    auth: { token },
    withCredentials: true,
    transports: ['websocket', 'polling'],
  });
  return socket;
}

export function getSocket() {
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
