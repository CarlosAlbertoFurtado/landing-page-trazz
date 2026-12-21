import { useState, useEffect, useCallback } from 'react';
import { UserCircle, Menu, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { AuthService } from '../services/api';
import TrazzLogo from './TrazzLogo';

export default function Navbar() {
  const [isLoggedIn, setIsLoggedIn] = useState(AuthService.isLoggedIn());
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const checkAuth = useCallback(() => {
    setIsLoggedIn(AuthService.isLoggedIn());
  }, []);

  useEffect(() => { checkAuth(); setMobileOpen(false); }, [location.pathname, checkAuth]);
  useEffect(() => {
    window.addEventListener('auth-change', checkAuth);
    return () => window.removeEventListener('auth-change', checkAuth);
  }, [checkAuth]);

  return (
    <nav className="bg-white border-b border-gray-100 sticky top-0 z-[9999] shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between">
        {/* LOGO */}
        <Link to="/" className="flex items-center gap-2 group">
          <TrazzLogo size={36} className="group-hover:scale-110 transition-transform duration-300" />
          <div className="flex flex-col leading-none">
             <span className="text-xl sm:text-3xl font-black text-gray-950 tracking-tighter italic group-hover:text-blue-600 transition-colors duration-300">
               Tra<span className="text-[#1877f2]">zz</span>
             </span>
             <span className="text-[8px] sm:text-[10px] uppercase font-black text-gray-400 tracking-widest ml-0.5 hidden sm:block">Logística Inteligente</span>
          </div>
        </Link>

        {/* DESKTOP NAV */}
        <div className="hidden sm:flex items-center gap-3">
          {isLoggedIn ? (
            <>
              <Link to="/dashboard" className="flex items-center gap-2.5 bg-slate-900 hover:bg-blue-600 px-5 py-3 rounded-2xl font-black text-white transition-all active:scale-95">
                Meu Painel
              </Link>
              <button onClick={() => AuthService.logout()} className="flex items-center gap-2 bg-gray-50 hover:bg-red-50 px-4 py-3 rounded-2xl font-bold text-gray-500 hover:text-red-500 transition-all active:scale-95 border text-sm">
                Sair
              </button>
            </>
          ) : (
            <Link to="/login" className="flex items-center gap-2.5 bg-gray-50 hover:bg-gray-100 px-5 py-3 rounded-2xl font-black text-gray-700 transition-all active:scale-95 border">
              <UserCircle size={20} className="text-gray-400"/>
              Entrar
            </Link>
          )}
        </div>

        {/* MOBILE HAMBURGER */}
        <button onClick={() => setMobileOpen(!mobileOpen)} className="sm:hidden p-2 rounded-xl hover:bg-gray-100 transition-colors">
          {mobileOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* MOBILE MENU */}
      {mobileOpen && (
        <div className="sm:hidden border-t border-gray-100 bg-white px-4 py-4 space-y-2 animate-[fadeIn_0.2s_ease-out]">
          {isLoggedIn ? (
            <>
              <Link to="/dashboard" className="block w-full text-center bg-slate-900 text-white font-black py-3 rounded-2xl active:scale-95 transition-all">
                Meu Painel
              </Link>
              <Link to="/buscar" className="block w-full text-center bg-blue-50 text-blue-700 font-bold py-3 rounded-2xl active:scale-95 transition-all">
                Buscar Fretes
              </Link>
              <Link to="/perfil" className="block w-full text-center bg-gray-50 text-gray-700 font-bold py-3 rounded-2xl active:scale-95 transition-all">
                Meu Perfil
              </Link>
              <Link to="/chats" className="block w-full text-center bg-gray-50 text-gray-700 font-bold py-3 rounded-2xl active:scale-95 transition-all">
                Meus Chats
              </Link>
              <button onClick={() => AuthService.logout()} className="w-full bg-red-50 text-red-600 font-bold py-3 rounded-2xl active:scale-95 transition-all">
                Sair da Conta
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="block w-full text-center bg-[#1877f2] text-white font-black py-3 rounded-2xl active:scale-95 transition-all">
                Entrar
              </Link>
              <Link to="/cadastro" className="block w-full text-center bg-green-500 text-white font-bold py-3 rounded-2xl active:scale-95 transition-all">
                Criar Conta
              </Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
}
