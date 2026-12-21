import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../components/Toast';
import { Search, MapPin, Calendar, Weight, Loader2, ArrowRight, Truck, Star } from 'lucide-react';
import BottomNav from '../components/BottomNav';
import api from '../services/api';

export default function BuscarRotas() {
  const navigate = useNavigate();
  const toast = useToast();
  
  const [loading, setLoading] = useState(true);
  const [routes, setRoutes] = useState([]);
  const [query, setQuery] = useState('');
  
  const loadRoutes = async (searchQuery = '') => {
    try {
      setLoading(true);
      const { data } = await api.get('/api/shared-routes', { params: { q: searchQuery } });
      setRoutes(data.data);
    } catch (error) {
      toast.error('Erro ao carregar rotas');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoutes();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    loadRoutes(query);
  };

  const formatDate = (dateString) => {
    return new Intl.DateTimeFormat('pt-BR', { 
      day: '2-digit', month: 'short', 
      hour: '2-digit', minute: '2-digit' 
    }).format(new Date(dateString));
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24 page-fade">
      {/* Header */}
      <div className="bg-[#0F172A] text-white pt-10 pb-20 px-4 rounded-b-[2.5rem] shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500 rounded-full blur-[100px] opacity-20 -translate-y-1/2 translate-x-1/2"></div>
        <div className="max-w-md mx-auto relative z-10">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/30">
              <Truck size={24} className="text-white" />
            </div>
            <div>
              <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest">BlaBlaCar de Carga</p>
              <h1 className="text-2xl font-black italic tracking-tighter uppercase">Buscar Rotas</h1>
            </div>
          </div>

          <form onSubmit={handleSearch} className="relative">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Search size={18} className="text-slate-400" />
            </div>
            <input
              type="text"
              placeholder="Ex: São Paulo, Rio de Janeiro..."
              className="w-full bg-white/10 border border-white/20 rounded-2xl py-4 pl-11 pr-4 text-sm font-bold text-white placeholder-white/40 outline-none focus:ring-4 focus:ring-blue-500/30 focus:border-blue-400 transition-all backdrop-blur-md"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button 
              type="submit"
              className="absolute inset-y-2 right-2 bg-blue-600 text-white px-4 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-500 transition-all"
            >
              Buscar
            </button>
          </form>
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 -mt-10 relative z-20 space-y-4">
        
        {loading ? (
          <div className="bg-white rounded-[2rem] p-12 shadow-xl border border-slate-100 flex flex-col items-center justify-center">
            <Loader2 size={32} className="animate-spin text-blue-600 mb-4" />
            <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Procurando rotas...</p>
          </div>
        ) : routes.length === 0 ? (
          <div className="bg-white rounded-[2rem] p-12 shadow-xl border border-slate-100 text-center">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Truck size={24} className="text-slate-300" />
            </div>
            <p className="text-sm font-black text-slate-800 uppercase tracking-widest">Nenhuma rota encontrada</p>
            <p className="text-xs text-slate-500 mt-2 font-bold leading-relaxed">
              Não encontramos viagens programadas para esse destino. Que tal criar um frete normal?
            </p>
            <button 
              onClick={() => navigate('/publicar-frete')}
              className="mt-6 w-full py-3.5 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all shadow-lg"
            >
              Criar Frete Normal
            </button>
          </div>
        ) : (
          routes.map((route) => (
            <div key={route.id} className="bg-white rounded-[2rem] shadow-xl border border-slate-100 p-5 group hover:shadow-2xl hover:-translate-y-1 transition-all duration-300">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-slate-100 rounded-full overflow-hidden flex-shrink-0 border-2 border-white shadow-md">
                  {route.driver.photoUrl ? (
                    <img src={route.driver.photoUrl} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400 font-black">
                      {route.driver.name.charAt(0)}
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-black text-slate-800 flex items-center gap-1.5">
                    {route.driver.name}
                    <span className="flex items-center gap-0.5 text-amber-500 text-[10px]">
                      <Star size={10} fill="currentColor" /> {route.driver.avgRating?.toFixed(1) || '5.0'}
                    </span>
                  </p>
                  <p className="text-[10px] font-bold text-slate-500 line-clamp-1">
                    {route.driver.vehicle?.model} • {route.driver.vehicle?.type}
                  </p>
                </div>
              </div>

              <div className="relative pl-3 border-l-2 border-dashed border-slate-200 space-y-4 my-4">
                <div className="absolute w-2 h-2 rounded-full bg-blue-500 -left-[5px] top-1"></div>
                <div className="absolute w-2 h-2 rounded-full bg-green-500 -left-[5px] bottom-1"></div>
                
                <div>
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Saindo de</p>
                  <p className="text-xs font-bold text-slate-800 leading-tight">{route.originAddress}</p>
                </div>
                
                <div>
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Chegando em</p>
                  <p className="text-xs font-bold text-slate-800 leading-tight">{route.destinationAddress}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 mb-5">
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 flex flex-col items-center justify-center">
                  <div className="flex items-center gap-1 text-slate-500 mb-1">
                    <Calendar size={12} />
                    <span className="text-[9px] font-black uppercase tracking-widest">Saída</span>
                  </div>
                  <p className="text-[10px] font-bold text-slate-800 text-center">{formatDate(route.departureDate)}</p>
                </div>
                
                <div className="bg-blue-50 p-2.5 rounded-xl border border-blue-100 flex flex-col items-center justify-center">
                  <div className="flex items-center gap-1 text-blue-600 mb-1">
                    <Weight size={12} />
                    <span className="text-[9px] font-black uppercase tracking-widest">Livre</span>
                  </div>
                  <p className="text-xs font-black text-blue-800 text-center">{route.availableSpaceKg} kg</p>
                </div>
              </div>

              <button 
                onClick={() => navigate(`/publicar-frete?sharedRouteId=${route.id}`)}
                className="w-full bg-slate-900 text-white font-black text-[10px] uppercase tracking-widest py-3.5 rounded-xl shadow-lg hover:bg-slate-800 transition-all flex items-center justify-between px-5"
              >
                Reservar Espaço <ArrowRight size={14} />
              </button>
            </div>
          ))
        )}
      </div>

      <BottomNav />
    </div>
  );
}
