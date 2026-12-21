import { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusCircle, History, MessageSquare, Wallet, MapPin, Package, CheckCircle2, XCircle, Truck, ArrowRight, Search } from 'lucide-react';
import { FreightService, AuthService, ProfileService } from '../services/api';
import { useToast } from '../components/Toast';

const POLL_INTERVAL = 12000;

export default function DashboardMinimal() {
  const navigate = useNavigate();
  const toast = useToast();
  const [user, setUser] = useState({ nome: 'Operador', tipo: 'cliente', isDriver: false });
  const [activeDeliveries, setActiveDeliveries] = useState([]);
  const [myFreights, setMyFreights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ todayEarnings: 0, todayCount: 0 });
  const pollRef = useRef(null);
  
  useEffect(() => {
    syncUser();
    loadData();
    pollRef.current = setInterval(() => loadData(true), POLL_INTERVAL);
    return () => clearInterval(pollRef.current);
  }, [loadData]);

  const syncUser = async () => {
    const storedUser = AuthService.getUser();
    const nome = storedUser?.name?.split(' ')[0] || 'Operador';
    
    if (AuthService.isLoggedIn()) {
      try {
        const profile = await ProfileService.getMyProfile();
        const tipo = profile.isDriver ? 'motorista' : 'cliente';
        setUser({ nome, tipo, isDriver: profile.isDriver });
        return;
      } catch { /* ignore profile fallback */ }
    }
    const tipo = storedUser?.isDriver ? 'motorista' : 'cliente';
    setUser({ nome, tipo, isDriver: storedUser?.isDriver || false });
  };

  const loadData = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const res = await FreightService.list({ limit: 20 }).catch(() => ({ data: [] }));
      const allFreights = res.data || [];

      const storedUser = AuthService.getUser();
      if (storedUser?.id) {
        const mine = allFreights.filter(f => f.clientId === storedUser.id);
        setMyFreights(mine);

        const active = allFreights.filter(f =>
          (f.delivery?.driverId === storedUser.id || f.clientId === storedUser.id) &&
          ['aceito', 'buscando', 'em_transito'].includes(f.status)
        );
        setActiveDeliveries(active);

        const today = new Date().toDateString();
        const todayFreights = allFreights.filter(f => {
          const isDelivered = f.status === 'entregue';
          const isToday = new Date(f.createdAt).toDateString() === today;
          const isMine = f.delivery?.driverId === storedUser.id || f.clientId === storedUser.id;
          return isDelivered && isToday && isMine;
        });
        setStats({
          todayEarnings: todayFreights.reduce((sum, f) => sum + (f.price || 0), 0),
          todayCount: todayFreights.length,
        });
      }
    } catch {
      const cachedFreights = localStorage.getItem('trazz_freights');
      if (cachedFreights) {
        const allFreights = JSON.parse(cachedFreights);
        const storedUser = AuthService.getUser();
        if (storedUser?.id) {
          const mine = allFreights.filter(f => f.clientId === storedUser.id);
          setMyFreights(mine);
          const active = allFreights.filter(f =>
            (f.delivery?.driverId === storedUser.id || f.clientId === storedUser.id) &&
            ['aceito', 'buscando', 'em_transito'].includes(f.status)
          );
          setActiveDeliveries(active);
        }
        if (!silent) toast.info('📴 Modo offline: usando dados salvos');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [toast]);

  const isCliente = user.tipo === 'cliente';

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-500 font-medium">Carregando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* HEADER SIMPLES */}
      <div className="bg-white p-4 pb-8">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-black text-slate-900">
                Olá, {user.nome}
              </h1>
              <p className="text-slate-500 text-sm mt-1">
                {isCliente ? 'Gerencie seus fretes' : 'Encontre cargas'}
              </p>
            </div>
            <button
              onClick={() => navigate('/perfil')}
              className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-700 hover:bg-slate-200 transition-all"
            >
              {user.nome[0]}
            </button>
          </div>
        </div>
      </div>

      {/* CONTEÚDO PRINCIPAL */}
      <div className="max-w-2xl mx-auto px-4 -mt-4">
        {/* CARD DE AÇÃO PRINCIPAL */}
        {isCliente ? (
          <button
            onClick={() => navigate('/publicar')}
            className="w-full bg-blue-600 text-white p-6 rounded-3xl font-black text-lg flex items-center justify-center gap-3 mb-6 shadow-lg hover:bg-blue-700 transition-all active:scale-95"
          >
            <PlusCircle size={24} />
            Publicar Frete
          </button>
        ) : (
          <button
            onClick={() => navigate('/buscar')}
            className="w-full bg-orange-500 text-white p-6 rounded-3xl font-black text-lg flex items-center justify-center gap-3 mb-6 shadow-lg hover:bg-orange-600 transition-all active:scale-95"
          >
            <Search size={24} />
            Buscar Cargas
          </button>
        )}

        {/* FRETE ATIVO (se houver) */}
        {activeDeliveries.length > 0 && (
          <div className="mb-6">
            <h2 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3 px-1">
              {isCliente ? 'Frete em Andamento' : 'Entrega em Andamento'}
            </h2>
            {activeDeliveries.slice(0, 1).map((f) => (
              <div
                key={f.id}
                onClick={() => navigate(`/frete/${f.id}`)}
                className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 cursor-pointer hover:border-blue-200 transition-all"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-black text-slate-900">{f.itemType || 'Frete'}</h3>
                    <div className="flex items-center gap-2 mt-2 text-sm text-slate-500">
                      <MapPin size={14} />
                      {f.fromAddress?.split(',')[0]} → {f.toAddress?.split(',')[0]}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-black text-blue-600">R$ {(f.price / 100).toFixed(2)}</p>
                    <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-1">
                      {f.status}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* CARD DE RESUMO DO DIA (motorista) OU MEUS FRETES (cliente) */}
        {!isCliente && (
          <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 mb-6">
            <h2 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">Resumo do Dia</h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-green-50 p-4 rounded-2xl text-center">
                <p className="text-2xl font-black text-green-600">R$ {(stats.todayEarnings / 100).toFixed(2)}</p>
                <p className="text-[10px] font-black text-green-500 uppercase tracking-widest mt-1">Ganhos</p>
              </div>
              <div className="bg-blue-50 p-4 rounded-2xl text-center">
                <p className="text-2xl font-black text-blue-600">{stats.todayCount}</p>
                <p className="text-[10px] font-black text-blue-500 uppercase tracking-widest mt-1">Entregas</p>
              </div>
            </div>
          </div>
        )}

        {/* BOTÕES RÁPIDOS */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          {isCliente ? (
            <>
              <button
                onClick={() => navigate('/chats')}
                className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 text-center hover:border-slate-200 transition-all"
              >
                <MessageSquare size={24} className="mx-auto text-slate-600 mb-2" />
                <p className="text-sm font-black text-slate-900">Conversas</p>
              </button>
              <button
                onClick={() => navigate('/carteira')}
                className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 text-center hover:border-slate-200 transition-all"
              >
                <Wallet size={24} className="mx-auto text-slate-600 mb-2" />
                <p className="text-sm font-black text-slate-900">Carteira</p>
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => navigate('/carteira')}
                className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 text-center hover:border-slate-200 transition-all"
              >
                <Wallet size={24} className="mx-auto text-slate-600 mb-2" />
                <p className="text-sm font-black text-slate-900">Minha Grana</p>
              </button>
              <button
                onClick={() => navigate('/chats')}
                className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 text-center hover:border-slate-200 transition-all"
              >
                <MessageSquare size={24} className="mx-auto text-slate-600 mb-2" />
                <p className="text-sm font-black text-slate-900">Meus Corres</p>
              </button>
            </>
          )}
        </div>

        {/* LISTA DE FRETES RECENTES */}
        <div>
          <h2 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3 px-1">
            {isCliente ? 'Meus Fretes' : 'Cargas Recentes'}
          </h2>
          {(() => {
            const displayFreights = isCliente ? myFreights : myFreights.filter(f => f.status === 'aberto');
            return displayFreights.slice(0, 5).length > 0 ? (
              displayFreights.slice(0, 5).map((f) => (
                <div
                  key={f.id}
                  onClick={() => navigate(`/frete/${f.id}`)}
                  className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 mb-3 cursor-pointer hover:border-slate-200 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-black text-slate-900">{f.itemType || 'Frete'}</p>
                      <p className="text-xs text-slate-500 mt-1">
                        {f.fromAddress?.split(',')[0]} → {f.toAddress?.split(',')[0]}
                      </p>
                    </div>
                    <p className="font-black text-blue-600">R$ {(f.price / 100).toFixed(2)}</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 text-center">
                <Package size={32} className="mx-auto text-slate-300 mb-3" />
                <p className="text-slate-500 font-medium">
                  {isCliente ? 'Você ainda não publicou nenhum frete' : 'Não há cargas disponíveis'}
                </p>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}

