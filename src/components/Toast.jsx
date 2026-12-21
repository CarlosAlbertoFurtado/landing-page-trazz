import { useState, useMemo, createContext, useContext, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info, X, Zap, Award, Bell } from 'lucide-react';

const ToastContext = createContext(null);

const ICONS = {
  success: <CheckCircle2 size={18} />,
  error: <AlertCircle size={18} />,
  info: <Info size={18} />,
  xp: <Zap size={18} fill="currentColor" />,
  achievement: <Award size={18} />,
  notification: <Bell size={18} />,
};

const STYLES = {
  success: 'bg-green-600 text-white',
  error: 'bg-red-600 text-white',
  info: 'bg-blue-600 text-white',
  xp: 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white',
  achievement: 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white',
  notification: 'bg-slate-900 text-white',
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'info', duration = 4000) => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, message, type, duration }]);
    if (duration > 0) {
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id));
      }, duration);
    }
    return id;
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const toast = useMemo(() => ({
    success: (msg, dur) => addToast(msg, 'success', dur),
    error: (msg, dur) => addToast(msg, 'error', dur),
    info: (msg, dur) => addToast(msg, 'info', dur),
    xp: (msg, dur) => addToast(msg, 'xp', dur || 5000),
    achievement: (msg, dur) => addToast(msg, 'achievement', dur || 6000),
    notification: (msg, dur) => addToast(msg, 'notification', dur),
  }), [addToast]);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      {/* TOAST CONTAINER */}
      <div className="fixed top-4 right-4 z-[9999] space-y-3 max-w-sm w-full pointer-events-none">
        {toasts.map((t, i) => (
          <div
            key={t.id}
            className={`${STYLES[t.type] || STYLES.info} px-5 py-4 rounded-2xl shadow-2xl flex items-center gap-3 pointer-events-auto animate-toast-in border border-white/10 backdrop-blur-md`}
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <div className="shrink-0 opacity-90">{ICONS[t.type] || ICONS.info}</div>
            <p className="text-sm font-bold flex-1 leading-tight">{t.message}</p>
            <button onClick={() => removeToast(t.id)} className="shrink-0 opacity-60 hover:opacity-100 transition-opacity">
              <X size={16} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    // fallback silencioso
    return {
      success: () => {},
      error: () => {},
      info: () => {},
      xp: () => {},
      achievement: () => {},
      notification: () => {},
    };
  }
  return context;
}
