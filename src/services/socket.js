
import { io } from 'socket.io-client';
import { AuthService } from './api';
import { SOCKET_URL } from '../config/env';

let socket = null;

export const initSocket = () => {
  if (socket) return socket;

  const token = AuthService.getToken();
  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
  });

  socket.on('connect', () => {
    console.log('✅ Socket conectado:', socket.id);
  });

  socket.on('disconnect', () => {
    console.log('❌ Socket desconectado');
  });

  return socket;
};

export const getSocket = () => {
  if (!socket) {
    return initSocket();
  }
  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export default socket;
