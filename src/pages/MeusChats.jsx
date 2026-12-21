import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageSquare, ArrowLeft, Loader2, Package, ChevronRight, UserCircle } from 'lucide-react';
import { FreightService, AuthService } from '../services/api';

export default function MeusChats() {
  const navigate = useNavigate();
  const [freights, setFreights] = useState([]);
  const [loading, setLoading] = useState(true);
  const currentUser = AuthService.getUser();

  const loadFreights = useCallback(async () => {
    try {
      setLoading(true);
      const res = await FreightService.list({});
      const allFreights = res.data || [];
      const filteredFreights = allFreights.filter(f => {
        const isOwner = f.ownerId === currentUser?.id;
        const isDriver = f.delivery?.driverId === currentUser?.id;
        return isOwner || isDriver;
      });
      setFreights(filteredFreights);
    } catch {
      setFreights([]);
    } finally {
      setLoading(false);
    }
  }, [currentUser?.id]);

  useEffect(() => {
    if (!AuthService.isLoggedIn()) {
      navigate('/login');
      return;
    }
    loadFreights();
  }, [navigate, loadFreights]);

  const getOtherPerson = (f) => {
    const isOwner = f.ownerId === currentUser?.id;
    if (isOwner) {
      return f.delivery?.driver ? f.delivery.driver : null;
    } else {
      return f.owner || null;
    }
  };

  const statusLabel = (s) => ({
    'aberto': '🟢 Aberto', 'aceito': '🔵 Aceito', 'em_transito': '🚚 Em Trânsito',
    'entregue': '✅ Entregue', 'pago': '💰 Pago',
  }[s] || s);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc]">
        <Loader2 className="text-blue-600 animate-spin" size={40} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-20 page-fade">
      {/* HEADER */}
      <div className="bg-[#0F172A] text-white pt-12 pb-16 px-4 rounded-b-[2.5rem] shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-orange-500/10 rounded-full blur-3xl -mr-32 -mt-32"></div>
        <div className="max-w-md mx-auto relative">
          <button onClick={() => navigate('/dashboard')} className="text-[9px] font-black text-slate-400 uppercase tracking-widest hover:text-white transition-colors mb-4 flex items-center gap-1">
            <ArrowLeft size={12} /> Voltar
          </button>
          <h1 className="text-2xl font-black italic tracking-tighter uppercase leading-none flex items-center gap-3">
            <MessageSquare size={24} /> Conversas
          </h1>
          <p className="text-slate-400 text-[10px] font-bold mt-1">Selecione para conversar</p>
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 -mt-8">
        {freights.length === 0 ? (
          <div className="bg-white rounded-[2rem] p-8 shadow-xl text-center">
            <MessageSquare size={36} className="text-slate-200 mx-auto mb-3" />
            <h3 className="text-lg font-black text-slate-300 italic uppercase">Nenhuma conversa</h3>
            <p className="text-slate-400 text-[10px] mt-1">Publique ou aceite um frete</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {freights.map((f, i) => {
              const otherPerson = getOtherPerson(f);
              return (
                <button
                  key={f.id || i}
                  onClick={() => navigate(`/chat/${f.id}`)}
                  className="w-full bg-white rounded-2xl p-3.5 shadow-md border border-slate-100 flex items-center justify-between hover:shadow-lg hover:border-blue-200 transition-all group text-left"
                >
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      {otherPerson?.photoUrl ? (
                        <img 
                          src={otherPerson.photoUrl} 
                          alt={otherPerson.name} 
                          className="w-12 h-12 rounded-full object-cover border-2 border-slate-100"
                        />
                      ) : (
                        <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center border-2 border-slate-100">
                          <UserCircle size={20} className="text-white" />
                        </div>
                      )}
                      <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-orange-100 rounded-full flex items-center justify-center border border-white">
                        <Package size={10} className="text-orange-600" />
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-black text-slate-900 truncate">
                          {otherPerson?.name || (f.ownerId === currentUser?.id ? 'Motorista' : 'Cliente')}
                        </h3>
                        <span className="text-xs font-black text-blue-600 whitespace-nowrap">
                          R$ {(f.price / 100).toFixed(2)}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 font-bold mt-0.5 truncate">
                        {f.itemType || 'Frete'} • {f.fromAddress?.split(',')[0] || 'Origem'} → {f.toAddress?.split(',')[0] || 'Destino'}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">
                          {statusLabel(f.status)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <ChevronRight size={16} className="text-slate-300 group-hover:text-blue-500 flex-shrink-0" />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
