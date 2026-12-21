import { useState, useEffect, useRef } from 'react';
import { Bell, X, Zap, Award, ShieldCheck, Flame, TrendingUp, CheckCircle2, Clock } from 'lucide-react';
import api from '../services/api';
import { useSocket } from './SocketContext';

const ICON_MAP = {
  reward: <Zap size={16} className="text-yellow-500" fill="currentColor" />,
  achievement: <Award size={16} className="text-purple-500" />,
  info: <TrendingUp size={16} className="text-blue-500" />,
  alert: <Flame size={16} className="text-red-500" />,
  security: <ShieldCheck size={16} className="text-green-500" />,
};

export default function NotificationCenter() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const ref = useRef(null);
  const socket = useSocket();

  useEffect(() => {
    loadNotifications();
  }, []);

  // REAL-TIME: Escutar novas notificações via Socket
  useEffect(() => {
    if (!socket) return;

    const handleUpdate = () => {
      loadNotifications(); // Recarrega a lista quando houver novidade
    };

    socket.on('new_bid', handleUpdate);
    socket.on('bid_accepted', handleUpdate);
    socket.on('growth_update', handleUpdate);

    return () => {
      socket.off('new_bid', handleUpdate);
      socket.off('bid_accepted', handleUpdate);
      socket.off('growth_update', handleUpdate);
    };
  }, [socket]);

  // Fechar ao clicar fora
  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const loadNotifications = async () => {
    try {
      const { data } = await api.get('/api/notifications');
      setNotifications(Array.isArray(data) ? data : []);
    } catch {
      // silencioso
    }
  };

  const markAsRead = async (id) => {
    try {
      await api.patch(`/api/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    } catch {
      // ignore mark-as-read failures
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className={`p-3 bg-slate-50 text-slate-400 hover:bg-slate-100 rounded-2xl transition-all relative ${unreadCount > 0 ? 'animate-bounce-subtle' : ''}`}
      >
        <Bell size={20} className={unreadCount > 0 ? 'text-blue-600' : ''} />
        {unreadCount > 0 && (
          <div className="absolute -top-1 -right-1 w-5 h-5 bg-blue-600 rounded-full border-2 border-white flex items-center justify-center shadow-lg shadow-blue-600/20">
            <span className="text-[9px] font-black text-white">{unreadCount > 9 ? '9+' : unreadCount}</span>
          </div>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-14 w-80 sm:w-96 bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden z-50 animate-toast-in">
          <div className="p-5 border-b border-slate-100 flex justify-between items-center">
            <h3 className="text-sm font-black uppercase tracking-widest text-slate-900">Notificações</h3>
            <button onClick={() => setOpen(false)} className="text-slate-400 hover:text-slate-600">
              <X size={16} />
            </button>
          </div>

          <div className="max-h-[400px] overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-8 text-center">
                <Bell className="mx-auto mb-3 text-slate-200" size={32} />
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Nenhuma notificação</p>
              </div>
            ) : (
              notifications.slice(0, 15).map((n) => (
                <div
                  key={n.id}
                  onClick={() => markAsRead(n.id)}
                  className={`p-4 border-b border-slate-50 hover:bg-slate-50 transition-all cursor-pointer flex gap-3 ${!n.read ? 'bg-blue-50/30' : ''}`}
                >
                  <div className="w-8 h-8 bg-slate-100 rounded-xl flex items-center justify-center shrink-0">
                    {ICON_MAP[n.type] || ICON_MAP.info}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-black text-slate-900 uppercase tracking-tighter leading-tight">{n.title}</p>
                    <p className="text-[10px] text-slate-500 font-medium mt-0.5 leading-tight line-clamp-2">{n.content}</p>
                    <p className="text-[9px] text-slate-300 font-bold mt-1">
                      {n.createdAt ? new Date(n.createdAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}
                    </p>
                  </div>
                  {!n.read && <div className="w-2 h-2 bg-blue-600 rounded-full shrink-0 mt-2"></div>}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
