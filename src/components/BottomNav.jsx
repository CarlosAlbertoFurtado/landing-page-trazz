import { useLocation, useNavigate } from 'react-router-dom';
import { Home, PlusCircle, Search, MessageSquare, User } from 'lucide-react';
import { AuthService } from '../services/api';

/**
 * BottomNav — Barra de navegação fixa no rodapé (mobile)
 * Sempre visível, 1 toque para qualquer tela.
 * Navegação de Acesso Rápido — ícone e label, item ativo em destaque.
 */
export default function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const isLoggedIn = AuthService.isLoggedIn();

  // Não mostra na landing, login ou cadastro
  const hidePaths = ['/', '/login', '/cadastro'];
  if (hidePaths.includes(location.pathname)) return null;
  if (!isLoggedIn) return null;

  const tabs = [
    { path: '/dashboard', icon: Home, label: 'Início' },
    { path: '/buscar', icon: Search, label: 'Buscar' },
    { path: '/publicar', icon: PlusCircle, label: 'Publicar', isPrimary: true },
    { path: '/chats', icon: MessageSquare, label: 'Chat' },
    { path: '/perfil', icon: User, label: 'Perfil' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-xl border-t border-slate-100 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] sm:hidden">
      <div className="flex items-end justify-around px-2 pb-1 pt-1">
        {tabs.map(tab => {
          const isActive = location.pathname === tab.path || 
            (tab.path === '/dashboard' && location.pathname.startsWith('/frete/'));
          const Icon = tab.icon;

          if (tab.isPrimary) {
            return (
              <button key={tab.path} onClick={() => navigate(tab.path)}
                className="flex flex-col items-center -mt-5">
                <div className="w-14 h-14 bg-blue-600 rounded-full flex items-center justify-center shadow-lg shadow-blue-600/30 active:scale-90 transition-transform">
                  <Icon size={24} className="text-white" strokeWidth={2.5} />
                </div>
                <span className="text-[8px] font-black text-blue-600 mt-1 uppercase tracking-wider">
                  {tab.label}
                </span>
              </button>
            );
          }

          return (
            <button key={tab.path} onClick={() => navigate(tab.path)}
              className={`flex flex-col items-center py-2 px-3 transition-all active:scale-90 ${isActive ? '' : 'opacity-50'}`}>
              <Icon size={20} className={isActive ? 'text-blue-600' : 'text-slate-500'} strokeWidth={isActive ? 2.5 : 2} />
              <span className={`text-[8px] font-black mt-1 uppercase tracking-wider ${isActive ? 'text-blue-600' : 'text-slate-400'}`}>
                {tab.label}
              </span>
              {isActive && (
                <div className="w-1 h-1 bg-blue-600 rounded-full mt-0.5"></div>
              )}
            </button>
          );
        })}
      </div>
      {/* Safe area for iOS */}
      <div className="h-[env(safe-area-inset-bottom)]"></div>
    </nav>
  );
}
