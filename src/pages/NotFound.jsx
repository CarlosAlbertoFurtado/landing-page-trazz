import { Link } from 'react-router-dom';
import { Home, ArrowLeft, MapPin } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center px-6 page-fade">
      <div className="text-center max-w-md">
        <div className="w-24 h-24 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-8">
          <MapPin className="text-slate-300" size={40} />
        </div>
        <h1 className="text-6xl font-black italic tracking-tighter text-slate-900 uppercase mb-3">404</h1>
        <p className="text-xl font-bold text-slate-600 mb-2">Rota não encontrada</p>
        <p className="text-sm text-slate-400 font-medium mb-8">Parece que essa carga se perdeu no caminho...</p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link to="/" className="flex items-center justify-center gap-2 bg-blue-600 text-white px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-blue-700 transition-all">
            <Home size={16} /> Página Inicial
          </Link>
          <button onClick={() => window.history.back()} className="flex items-center justify-center gap-2 bg-slate-100 text-slate-600 px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-200 transition-all">
            <ArrowLeft size={16} /> Voltar
          </button>
        </div>
      </div>
    </div>
  );
}
