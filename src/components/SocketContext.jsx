import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { AuthService } from '../services/api';
import { useToast } from './Toast';
import { SOCKET_URL } from '../config/env';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const [socket, setSocket] = useState(null);
  const toast = useToast();

  useEffect(() => {
    const user = AuthService.getUser();
    if (!user) return;

    const token = sessionStorage.getItem('token');
    const newSocket = io(SOCKET_URL, {
      withCredentials: true,
      auth: { token },
    });

    newSocket.on('connect', () => {
      console.log('🚀 Conectado ao WebSocket (autenticado)');
    });

    // ESCUTAR: Nova Proposta (Dopamina para o Cliente)
    newSocket.on('new_bid', (data) => {
      // Som de notificação sutil (vício auditivo)
      const audio = new Audio('/sounds/notification.mp3');
      audio.play().catch(() => {}); // Browser pode bloquear se não houver interação

      toast.notification(`💸 NOVA PROPOSTA: ${data.driverName} enviou R$ ${(data.amount / 100).toFixed(2)}!`, 8000);
    });

    // ESCUTAR: Proposta Aceita (Dopamina para o Motorista)
    newSocket.on('bid_accepted', (data) => {
      const audio = new Audio('/sounds/success.mp3');
      audio.play().catch(() => {});

      toast.success(`🎉 VITÓRIA! Sua proposta para "${data.itemType}" foi ACEITA!`, 10000);
    });

    // ESCUTAR: Ganho de Pontos/Level Up
    newSocket.on('growth_update', (data) => {
      if (data.type === 'level_up') {
        const audio = new Audio('/sounds/level-up.mp3');
        audio.play().catch(() => {});
        toast.achievement(`🆙 NÍVEL ALCANÇADO: Você agora é Nível ${data.level}!`, 10000);
      } else {
        toast.xp(`+${data.points} Pontos: ${data.reason}`);
      }
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [toast]);

  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
