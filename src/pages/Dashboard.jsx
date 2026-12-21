import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusCircle, History, MessageSquare, Search, Wallet, Zap, Loader2, Map, Package, Clock, CheckCircle2, XCircle, Truck, Bell, ArrowRight, Navigation, Grid, Target, Compass, Shield, MapPin, CalendarPlus, ExternalLink, DollarSign, TrendingUp, ShoppingBag } from 'lucide-react';
import { FreightService, AuthService, ProfileService, VehicleService } from '../services/api';
import { useToast } from '../components/Toast';
import { NotificationTypes } from '../utils/notifications';

const POLL_INTERVAL = 12000;

export default function Dashboard() {
  const navigate = useNavigate();
  const toast = useToast();
  const [user, setUser] = useState({ nome: 'Operador', tipo: 'cliente', isDriver: false });
  const [recentFreights, setRecentFreights] = useState([]);
  const [myFreights, setMyFreights] = useState([]);
  const [activeDeliveries, setActiveDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newDeliveryAlert, setNewDeliveryAlert] = useState(false);
  const [walletBalance, setWalletBalance] = useState(0);
  const [stats, setStats] = useState({ totalFreights: 0, todayEarnings: 0, todayCount: 0 });
  const [favoriteAddresses, setFavoriteAddresses] = useState([]);
  const prevActiveCount = useRef(0);
  const knownActiveIdsRef = useRef(new Set());
  const pollRef = useRef(null);
  useEffect(() => {
    syncUser();

    pollRef.current = setInterval(() => {
      loadData(true);
    }, POLL_INTERVAL);

    return () => clearInterval(pollRef.current);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (user.id) {
      loadData();
    }
  }, [user.tipo, user.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const syncUser = async () => {
    try {
      const storedUser = AuthService.getUser();
      const nome = sessionStorage.getItem('user_nome') || storedUser?.name?.split(' ')[0] || 'Operador';

      if (AuthService.isLoggedIn()) {
        try {
          const profile = await ProfileService.getMyProfile();
          const tipo = profile.isDriver ? 'motorista' : 'cliente';
          sessionStorage.setItem('user_tipo', tipo);
          sessionStorage.setItem('user', JSON.stringify({ ...storedUser, ...profile }));
          setUser({ 
            nome, 
            tipo, 
            isDriver: profile.isDriver, 
            id: profile.id, 
            photoUrl: profile.photoUrl || null
          });
          return;
        } catch { /* ignore non-critical fallback */ }
      }

      const tipo = sessionStorage.getItem('user_tipo') || (storedUser?.isDriver ? 'motorista' : 'cliente');
      setUser({ 
        nome, 
        tipo, 
        isDriver: storedUser?.isDriver || false, 
        id: storedUser?.id
      });
    } catch {
      setUser({ nome: 'Operador', tipo: 'cliente', isDriver: false });
    }
  };

  const loadData = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const storedUser = AuthService.getUser();
      const isCliente = sessionStorage.getItem('user_tipo') === 'cliente' || (!storedUser?.isDriver);

      let allFreights = [];
      let myFreightsList = [];

      if (isCliente) {
        if (storedUser?.id) {
          const resMine = await FreightService.list({ clientId: storedUser.id, limit: 30 }).catch(() => ({ data: [] }));
          myFreightsList = resMine.data || [];
          setMyFreights(myFreightsList);
        }
      } else {
        const res = await FreightService.list({ limit: 30 }).catch(() => ({ data: [] }));
        allFreights = res.data || [];
        setRecentFreights(allFreights);

        if (storedUser?.id) {
          const activeDriverFreights = allFreights.filter(f => f.delivery?.driverId === storedUser.id);
          setMyFreights(activeDriverFreights);
        }
      }

      if (myFreightsList.length > 0 || allFreights.length > 0) {
        localStorage.setItem('trazz_freights', JSON.stringify(isCliente ? myFreightsList : allFreights));
        localStorage.setItem('trazz_last_update', new Date().toISOString());
      }

      if (storedUser?.id) {
        const active = isCliente 
          ? myFreightsList.filter(f => ['aceito', 'buscando', 'em_transito'].includes(f.status))
          : allFreights.filter(f => f.delivery?.driverId === storedUser.id && ['aceito', 'buscando', 'em_transito'].includes(f.status));

        if (active.length > prevActiveCount.current && prevActiveCount.current > 0) {
          setNewDeliveryAlert(true);
          toast.success('🚚 Nova entrega! Sua proposta foi aceita!');
          const newOne = active.find(a => !knownActiveIdsRef.current.has(a.id));
          if (newOne) NotificationTypes.bidAccepted(newOne.itemType || 'Frete');
          setTimeout(() => setNewDeliveryAlert(false), 8000);
        }
        prevActiveCount.current = active.length;
        knownActiveIdsRef.current = new Set(active.map(a => a.id));
        setActiveDeliveries(active);

        const today = new Date().toDateString();
        if (isCliente) {
          const todayFreights = myFreightsList.filter(f => {
            const isDelivered = f.status === 'entregue';
            const isToday = new Date(f.createdAt).toDateString() === today;
            return isDelivered && isToday;
          });
          setStats({
            totalFreights: myFreightsList.length,
            todayEarnings: 0,
            todayCount: todayFreights.length,
          });
        } else {
          const todayFreights = allFreights.filter(f => {
            const isDelivered = f.status === 'entregue';
            const isToday = new Date(f.createdAt).toDateString() === today;
            const isMine = f.delivery?.driverId === storedUser.id;
            return isDelivered && isToday && isMine;
          });
          setStats({
            totalFreights: allFreights.filter(f => f.delivery?.driverId === storedUser.id).length,
            todayEarnings: todayFreights.reduce((sum, f) => sum + (f.price || 0), 0),
            todayCount: todayFreights.length,
          });
        }

        try {
          const wallet = await ProfileService.getWallet();
          setWalletBalance(wallet.balance || 0);
          if (wallet) localStorage.setItem('trazz_wallet', JSON.stringify(wallet));
        } catch { /* ignore */ }

        try {
          const addrs = await ProfileService.listFavoriteAddresses();
          setFavoriteAddresses(Array.isArray(addrs) ? addrs.slice(0, 5) : []);
          if (addrs) localStorage.setItem('trazz_addresses', JSON.stringify(addrs));
        } catch { /* ignore */ }
      }
    } catch {
      const cachedFreights = localStorage.getItem('trazz_freights');
      const cachedWallet = localStorage.getItem('trazz_wallet');
      const cachedAddresses = localStorage.getItem('trazz_addresses');

      if (cachedFreights) {
        const parsedFreights = JSON.parse(cachedFreights);
        const storedUser = AuthService.getUser();
        const isCliente = sessionStorage.getItem('user_tipo') === 'cliente' || (!storedUser?.isDriver);
        
        if (isCliente) {
          setMyFreights(parsedFreights);
          setActiveDeliveries(parsedFreights.filter(f => ['aceito', 'buscando', 'em_transito'].includes(f.status)));
        } else {
          setRecentFreights(parsedFreights);
          if (storedUser?.id) {
            const active = parsedFreights.filter(f => f.delivery?.driverId === storedUser.id && ['aceito', 'buscando', 'em_transito'].includes(f.status));
            setActiveDeliveries(active);
          }
        }
        if (!silent) toast.info('📴 Modo offline: usando dados salvos');
      }
      if (cachedWallet) {
        const wallet = JSON.parse(cachedWallet);
        setWalletBalance(wallet.balance || 0);
      }
      if (cachedAddresses) {
        setFavoriteAddresses(JSON.parse(cachedAddresses).slice(0, 5));
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const statusLabels = {
    aberto: { text: 'Aguardando propostas', color: 'text-orange-600 bg-orange-50', icon: <Clock size={14}/> },
    aceito: { text: 'Proposta aceita', color: 'text-green-600 bg-green-50', icon: <CheckCircle2 size={14}/> },
    buscando: { text: 'Motorista a caminho', color: 'text-amber-600 bg-amber-50', icon: <Truck size={14}/> },
    em_transito: { text: 'Em trânsito', color: 'text-purple-600 bg-purple-50', icon: <Truck size={14}/> },
    entregue: { text: 'Entregue', color: 'text-green-700 bg-green-50', icon: <CheckCircle2 size={14}/> },
    cancelado: { text: 'Cancelado', color: 'text-red-600 bg-red-50', icon: <XCircle size={14}/> },
    agendado: { text: 'Agendado', color: 'text-blue-600 bg-blue-50', icon: <Clock size={14}/> },
  };

  const isCliente = user.tipo === 'cliente';
  const scheduledFreights = (isCliente
    ? myFreights.filter(f => f.status === 'agendado' || (f.scheduledDate && new Date(f.scheduledDate) > new Date()))
    : recentFreights.filter(f =>
        f.delivery?.driverId === user.id &&
        (f.status === 'agendado' || (f.scheduledDate && new Date(f.scheduledDate) > new Date()))
      )
  )
    .sort((a, b) => new Date(a.scheduledDate || 0) - new Date(b.scheduledDate || 0))
    .slice(0, 4);

  return (
    <div className="min-h-screen pb-24 page-fade mesh-gradient">
      

      <div className="relative bg-[#020617] text-white pt-8 pb-14 px-4 overflow-hidden rounded-b-[3rem] shadow-elevation-lg">
        {/* Grid Tecnológico no fundo */}
        <div className="absolute inset-0 opacity-[0.05]" style={{
          backgroundImage: `radial-gradient(#3b82f6 1px, transparent 1px)`,
          backgroundSize: '30px 30px'
        }} />
        
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-blue-600/20 rounded-full blur-[140px] -mr-64 -mt-64 animate-pulse" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-emerald-600/10 rounded-full blur-[140px] -ml-64 -mb-64 animate-pulse" style={{ animationDelay: '2s' }} />
        
        <div className="max-w-md mx-auto relative z-10">
          <div className="flex justify-between items-start md:items-center flex-col md:flex-row gap-4">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-xl flex items-center justify-center shadow-xl shadow-blue-500/40 relative group overflow-hidden">
                  <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-500"></div>
                  <Grid size={22} className="text-white relative z-10" />
                </div>
                <div>
                  <h1 className="text-2xl font-black tracking-tighter uppercase italic leading-none drop-shadow-md">Central de Comando</h1>
                  <p className="text-blue-400/80 text-[8px] font-black uppercase tracking-[0.3em] mt-1">Operação em Tempo Real</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-[8px] font-black tracking-[0.2em] uppercase text-blue-400 backdrop-blur-md">
                  {isCliente ? 'Cliente' : 'Motorista'}
                </span>
                <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[8px] font-black text-emerald-400 uppercase tracking-widest backdrop-blur-md">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                  Online
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 self-end md:self-center">
              <button 
                onClick={() => loadData()}
                className="w-10 h-10 bg-white/5 backdrop-blur-2xl rounded-xl flex items-center justify-center hover:bg-white/10 transition-all border border-white/10 group shadow-xl relative"
              >
                <Bell size={18} className={newDeliveryAlert ? 'text-orange-400 animate-bounce' : 'text-slate-400 group-hover:text-white'} />
                {newDeliveryAlert && <span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 bg-orange-500 rounded-full border-2 border-[#020617] animate-ping"></span>}
              </button>
              
              <div 
                className="flex items-center gap-2.5 pl-1.5 pr-4 py-1.5 bg-white/5 backdrop-blur-2xl rounded-xl border border-white/10 hover:bg-white/10 transition-all cursor-pointer shadow-xl group"
                onClick={() => navigate('/perfil')}
              >
                <div className="w-9 h-9 rounded-full p-[2px] bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-600 animate-gradient-xy">
                  <div className="w-full h-full rounded-full overflow-hidden bg-[#020617] flex items-center justify-center border border-white/5">
                    {user.photoUrl ? (
                      <img src={user.photoUrl} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <span className="font-black text-lg text-blue-400">{user.nome[0]}</span>
                    )}
                  </div>
                </div>
                <div className="hidden sm:block">
                  <p className="text-[8px] font-black uppercase tracking-widest text-slate-400 leading-none mb-0.5">Operador</p>
                  <p className="text-xs font-black text-white uppercase tracking-tight">{user.nome}</p>
                </div>
              </div>
            </div>
          </div>
          
          {/* Status do Comando - Dados REAIS */}
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
            {!isCliente ? (
              <StatusCard 
                label="Carteira" 
                value={`R$ ${(walletBalance / 100).toFixed(2)}`} 
                icon={<Wallet size={14} className="text-emerald-500" />} 
              />
            ) : (
              <StatusCard 
                label="Fretes" 
                value={`${myFreights.length}`} 
                icon={<Package size={14} className="text-blue-500" />} 
              />
            )}
            <StatusCard 
              label="Ativos" 
              value={`${activeDeliveries.length}`} 
              icon={<Target size={14} className="text-emerald-500" />} 
            />
            <StatusCard 
              label={isCliente ? 'Abertos' : 'Hoje'} 
              value={isCliente ? `${myFreights.filter(f => f.status === 'aberto').length}` : `R$ ${(stats.todayEarnings / 100).toFixed(2)}`} 
              icon={isCliente ? <TrendingUp size={14} className="text-orange-500" /> : <DollarSign size={14} className="text-orange-500" />} 
            />
            <StatusCard 
              label={isCliente ? 'Entregues' : 'Entregas'} 
              value={isCliente ? `${myFreights.filter(f => f.status === 'entregue').length}` : `${stats.todayCount}`} 
              icon={<CheckCircle2 size={14} className="text-purple-500" />} 
            />
          </div>
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 -mt-8">

        {/* SEÇÃO HERO — Ação Principal (Mesmo Padrão dos Outros Botões) */}
        {isCliente && (
          <div className="mb-6">
            <div className="grid grid-cols-2 gap-4">
              <BrainButton 
                icon={<Zap size={30}/>} 
                title="Preciso Agora" 
                bgColor="linear-gradient(135deg, #0066FF 0%, #0044CC 100%)" 
                onClick={() => navigate('/publicar')} 
                glowColor="rgba(0, 102, 255, 0.5)"
              />
              <BrainButton 
                icon={<CalendarPlus size={30}/>} 
                title="Quero Agendar" 
                bgColor="linear-gradient(135deg, #FF6B00 0%, #E65100 100%)" 
                onClick={() => navigate('/publicar')} 
                glowColor="rgba(255, 107, 0, 0.5)"
              />
            </div>
          </div>
        )}
        
        {/* Painel de Controle - Botões Estratégicos (Blobs Organizados) */}
        <div className="mb-10">
          <div className="grid grid-cols-2 gap-4">
            {isCliente ? (
              <>
                <BrainButton 
                  icon={<MessageSquare size={30}/>} 
                  title="Conversas" 
                  bgColor="linear-gradient(135deg, #1e293b 0%, #0f172a 100%)" 
                  onClick={() => navigate('/chats')} 
                  glowColor="rgba(30, 41, 59, 0.4)"
                />
                <BrainButton 
                  icon={<History size={30}/>} 
                  title="Histórico" 
                  bgColor="linear-gradient(135deg, #6200EA 0%, #4A148C 100%)" 
                  onClick={() => navigate('/historico')} 
                  glowColor="rgba(98, 0, 234, 0.4)"
                />
                <BrainButton 
                  icon={<Truck size={30}/>} 
                  title="Pegar Carona" 
                  bgColor="linear-gradient(135deg, #059669 0%, #047857 100%)" 
                  onClick={() => navigate('/buscar-rotas')} 
                  glowColor="rgba(5, 150, 105, 0.4)"
                />
                <BrainButton 
                  icon={<ShoppingBag size={30}/>} 
                  title="Bazar de Desapegos" 
                  bgColor="linear-gradient(135deg, #ec4899 0%, #be185d 100%)" 
                  onClick={() => navigate('/bazar')} 
                  glowColor="rgba(236, 72, 153, 0.4)"
                />
              </>
            ) : (
              <>
                <BrainButton 
                  icon={<Search size={30}/>} 
                  title="Buscar Cargas" 
                  bgColor="linear-gradient(135deg, #FF6B00 0%, #E65100 100%)" 
                  onClick={() => navigate('/buscar')} 
                  glowColor="rgba(255, 107, 0, 0.5)"
                />
                <BrainButton 
                  icon={<Wallet size={30}/>} 
                  title="Minha Grana" 
                  bgColor="linear-gradient(135deg, #1e293b 0%, #0f172a 100%)" 
                  onClick={() => navigate('/carteira')} 
                  glowColor="rgba(30, 41, 59, 0.4)"
                />
                <BrainButton 
                  icon={<MessageSquare size={30}/>} 
                  title="Conversas" 
                  bgColor="linear-gradient(135deg, #1e293b 0%, #0f172a 100%)" 
                  onClick={() => navigate('/chats')} 
                  glowColor="rgba(30, 41, 59, 0.4)"
                />
                <BrainButton 
                  icon={<Target size={30}/>} 
                  title="Radar Vivo" 
                  bgColor="linear-gradient(135deg, #00C853 0%, #009624 100%)" 
                  onClick={() => navigate('/rastrear')} 
                  glowColor="rgba(0, 200, 83, 0.4)"
                />
                <BrainButton 
                  icon={<Truck size={30}/>} 
                  title="Anunciar Viagem" 
                  bgColor="linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)" 
                  onClick={() => navigate('/publicar-rota')} 
                  glowColor="rgba(59, 130, 246, 0.4)"
                />
                <BrainButton 
                  icon={<ShoppingBag size={30}/>} 
                  title="Bazar de Desapegos" 
                  bgColor="linear-gradient(135deg, #ec4899 0%, #be185d 100%)" 
                  onClick={() => navigate('/bazar')} 
                  glowColor="rgba(236, 72, 153, 0.4)"
                />
              </>
            )}
          </div>
        </div>

        {/* MISSÕES ATIVAS - Entregas em andamento */}
        {activeDeliveries.length > 0 && (
          <div className={`relative mb-10 overflow-hidden rounded-[3rem] shadow-premium ${newDeliveryAlert ? 'ring-4 ring-orange-500 ring-offset-4 ring-offset-slate-100 animate-pulse' : ''}`}>
            <div className="bg-white p-5 sm:p-6 relative z-10 border border-white">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-xl font-black flex items-center gap-2 text-slate-900 uppercase tracking-tighter italic">
                  <Target size={22} className="text-blue-600" /> 
                  Operações Ativas
                </h2>
                <span className="bg-blue-50 text-blue-600 px-3 py-1 rounded-full text-[10px] font-black border border-blue-100 shadow-sm uppercase tracking-widest">
                  {activeDeliveries.length} {activeDeliveries.length === 1 ? 'Frete' : 'Fretes'}
                </span>
              </div>
              <div className="space-y-3">
                {activeDeliveries.map((f, i) => {
                  const status = statusLabels[f.status] || statusLabels.aceito;
                  const isMyDelivery = f.delivery?.driverId === user.id;
                  const acceptedAt = f.delivery?.acceptedAt ? new Date(f.delivery.acceptedAt) : null;
                  const minutesSinceAccept = acceptedAt ? Math.floor((Date.now() - acceptedAt.getTime()) / 60000) : 0;
                  const showDelayAlert = f.status === 'aceito' && minutesSinceAccept >= 30;
                  const slaLabel = showDelayAlert ? 'Atenção: início pendente' : null;
                  return (
                    <div key={f.id || i} className="bg-slate-50/50 rounded-2xl p-4 border border-slate-100 hover:bg-white hover:shadow-xl hover:border-blue-200 transition-all group">
                      <div className="flex flex-col gap-3">
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
                            <Navigation size={18} className="text-blue-600" />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="text-sm font-black text-slate-900 tracking-tight leading-none">{f.itemType || 'Frete'}</h3>
                              {f.price > 0 && (
                                <span className="text-slate-900 font-black text-sm tracking-tight whitespace-nowrap">
                                  R$ {(f.price / 100).toFixed(2)}
                                </span>
                              )}
                            </div>
                            <p className="text-slate-500 text-[10px] font-bold flex items-center gap-1 mt-1">
                              <MapPin size={10} className="text-blue-500" />
                              {f.fromAddress?.split(',')[0]} → {f.toAddress?.split(',')[0]}
                            </p>
                            <div className="flex items-center gap-2 mt-2">
                              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[8px] font-black uppercase shadow-sm border ${status.color} border-current/10`}>
                                {status.icon} {status.text}
                              </span>
                              {slaLabel && (
                                <span className="inline-flex items-center px-2 py-1 rounded-lg text-[8px] font-black uppercase bg-amber-50 text-amber-700 border border-amber-200">
                                  {slaLabel}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button 
                            onClick={() => navigate(`/frete/${f.id}`)}
                            className="flex-1 bg-blue-600 text-white px-4 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-blue-700 transition-all active:scale-95 flex items-center justify-center gap-1.5 shadow-md shadow-blue-500/25"
                          >
                            <ArrowRight size={12} />
                            {isMyDelivery ? 'ENTREGA' : 'ACOMPANHAR'}
                          </button>
                          {isMyDelivery && (
                            <a
                              href={`https://waze.com/ul?q=${encodeURIComponent(f.status === 'em_transito' ? f.toAddress : f.fromAddress)}&navigate=yes`}
                              target="_blank" rel="noopener noreferrer"
                              onClick={e => e.stopPropagation()}
                              className="bg-[#33CCFF] text-white px-4 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest hover:opacity-90 transition-all active:scale-95 flex items-center justify-center gap-1.5 shadow-md"
                            >
                              <ExternalLink size={12} /> WAZE
                            </a>
                          )}
                          <button 
                            onClick={() => navigate(`/chat/${f.id}`)}
                            className="bg-white text-slate-900 px-4 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-50 transition-all active:scale-95 border border-slate-200 shadow-sm"
                          >
                            💬
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* SEÇÃO: Agendados (Mobile-first, informação essencial) */}
        {scheduledFreights.length > 0 && (
          <div className="bg-white rounded-[2rem] p-4 shadow-premium border border-white mt-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-black flex items-center gap-1.5 text-slate-900 uppercase tracking-tight">
                <CalendarPlus size={16} className="text-purple-600" /> Agendados
              </h2>
              <span className="text-[9px] font-black text-purple-600 bg-purple-50 px-2 py-1 rounded-lg uppercase tracking-wider">
                {scheduledFreights.length}
              </span>
            </div>
            <div className="space-y-2">
              {scheduledFreights.map((f, i) => {
                const when = f.scheduledDate
                  ? new Date(f.scheduledDate).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
                  : 'Sem horário';
                const minutesToOpen = typeof f?.scheduleMeta?.timeUntilOpenMinutes === 'number'
                  ? f.scheduleMeta.timeUntilOpenMinutes
                  : null;
                const hasDriverConfirmed = !!f?.delivery?.driverId || f.status === 'aceito' || f.status === 'buscando' || f.status === 'em_transito' || f.status === 'entregue';
                const phaseLabel = hasDriverConfirmed
                  ? 'Motorista confirmado'
                  : f.status === 'aberto'
                    ? 'Aberto para propostas'
                    : minutesToOpen !== null
                      ? `Abre em ${minutesToOpen >= 60 ? `${Math.floor(minutesToOpen / 60)}h` : `${minutesToOpen}min`}`
                      : 'Abre em breve';
                return (
                  <button
                    key={f.id || i}
                    onClick={() => navigate(`/frete/${f.id}`)}
                    className="w-full p-3 rounded-xl border border-slate-100 bg-slate-50 text-left active:scale-[0.99] transition-all"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-black text-slate-900 truncate">{f.itemType || 'Frete'}</p>
                      <span className="text-[9px] font-black text-slate-500 uppercase">{f.status}</span>
                    </div>
                    <p className="text-[9px] font-bold text-slate-500 mt-1 truncate">{f.fromAddress?.split(',')[0]} → {f.toAddress?.split(',')[0]}</p>
                    <div className="flex items-center justify-between mt-1.5">
                      <span className="text-[9px] font-black text-purple-700 bg-purple-100 px-2 py-0.5 rounded-md">{when}</span>
                      <span className="text-[9px] font-black text-blue-600">{phaseLabel}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* LISTAGEM DE FRETES - DESIGN LIMPO E FOCO NO CONTEÚDO */}
        <div className="bg-white rounded-[3.5rem] p-5 sm:p-6 shadow-premium border border-white relative overflow-hidden">
          {/* AVISO DE NEUTRALIDADE TECNOLÓGICA (Isenção Jurídica Permanente) */}
          <div className="mb-6 p-4 bg-slate-50 rounded-2xl border border-slate-100 text-center relative group overflow-hidden">
            <div className="absolute inset-0 bg-blue-500/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <p className="text-[8px] text-slate-400 font-black uppercase tracking-[0.15em] leading-relaxed relative z-10">
              <span className="text-blue-600">Mural de Anúncios Diretos:</span> O TRAZZ fornece apenas a tecnologia facilitadora. <br/>
              <button onClick={() => navigate('/termos')} className="text-blue-500 underline hover:text-blue-700 transition-colors">VER TERMOS</button>
            </p>
          </div>

          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-black flex items-center gap-2 text-slate-900 uppercase tracking-tighter italic">
              <Zap size={22} className="text-orange-500 fill-orange-500" />
              {isCliente ? 'Meus Pedidos' : 'Cargas no Radar'}
            </h2>
            <button 
              onClick={() => navigate('/buscar')}
              className="text-blue-600 text-[10px] font-black uppercase tracking-widest hover:underline"
            >
              Ver Tudo
            </button>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-10">
              <Loader2 className="text-blue-600 animate-spin mb-3" size={28} />
              <span className="text-slate-400 font-bold uppercase tracking-widest text-[9px]">Sincronizando Radar...</span>
            </div>
          ) : (() => {
            const displayFreights = isCliente
              ? myFreights.filter(f => f.status !== 'agendado')
              : recentFreights.filter(f => f.status === 'aberto');
            
            return displayFreights.length > 0 ? (
              <div className="space-y-2">
                {displayFreights.slice(0, 12).map((f, i) => {
                  const status = statusLabels[f.status] || statusLabels.aberto;
                  return (
                    <div key={f.id || i}
                      className="p-3.5 bg-white rounded-2xl border border-slate-100 flex items-center justify-between group cursor-pointer hover:border-blue-200 hover:shadow-lg transition-all"
                      onClick={() => navigate(`/frete/${f.id}`)}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div className="w-9 h-9 bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                           <Package className="text-blue-600" size={16} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-[12px] font-black text-slate-900 tracking-tight truncate leading-none">{f.itemType || 'Frete'}</h3>
                            {f.price > 0 && (
                              <span className="text-blue-600 font-black text-[13px] tracking-tight whitespace-nowrap flex-shrink-0">
                                R$ {(f.price / 100).toFixed(0)}
                              </span>
                            )}
                          </div>
                          <p className="text-[9px] text-slate-500 font-bold flex items-center gap-1 mt-0.5 truncate">
                            <MapPin size={9} className="text-slate-400 flex-shrink-0" />
                            {f.fromAddress?.split(',')[0]?.trim() || 'Origem'} → {f.toAddress?.split(',')[0]?.trim() || 'Destino'}
                          </p>
                          {isCliente && (
                            <div className="flex items-center mt-1">
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[7px] font-black uppercase border ${status.color} border-current/10`}>
                                {status.icon} {status.text}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="ml-2 flex-shrink-0">
                        <button 
                          onClick={(e) => { e.stopPropagation(); navigate(`/frete/${f.id}`); }}
                          className="bg-blue-600 text-white px-3 py-2 rounded-xl font-black text-[8px] uppercase tracking-widest hover:bg-blue-700 transition-all shadow-md flex items-center justify-center"
                        >
                          {isCliente 
                            ? 'VER'
                            : 'PROP'
                          }
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-8 bg-slate-50 rounded-[3rem] border border-slate-100 flex flex-col items-center text-center">
                <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center shadow-lg mb-4">
                   <Package className="text-slate-200" size={28} />
                </div>
                <h3 className="text-xl font-black text-slate-900 uppercase tracking-tighter italic mb-1.5">
                  {isCliente ? 'Nada por aqui ainda' : 'Radar Limpo'}
                </h3>
                <p className="text-slate-500 font-bold text-[10px] max-w-xs mb-5">
                  {isCliente ? 'Publique seu primeiro frete e encontre motoristas em segundos!' : 'Não há novas cargas no seu raio de busca. Verifique novamente em instantes.'}
                </p>
                <button 
                  onClick={() => isCliente ? navigate('/publicar') : navigate('/buscar')} 
                  className="bg-blue-600 text-white px-8 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-blue-700 shadow-md shadow-blue-500/20 active:scale-95 transition-all"
                >
                  {isCliente ? 'PUBLICAR' : 'BUSCAR'}
                </button>
              </div>
            );
          })()}
        </div>

        {/* SEÇÃO: Endereços Favoritos (Cliente) */}
        {isCliente && favoriteAddresses.length > 0 && (
          <div className="bg-white rounded-[3rem] p-5 sm:p-6 shadow-premium border border-white mt-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-black flex items-center gap-2 text-slate-900 uppercase tracking-tighter italic">
                <MapPin size={18} className="text-blue-600" /> Favoritos
              </h2>
              <button onClick={() => navigate('/perfil')} className="text-blue-600 text-[9px] font-black uppercase tracking-widest hover:underline">Gerenciar</button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {favoriteAddresses.map((addr, i) => (
                <div key={addr.id || i} className="flex items-center gap-2.5 p-3 bg-slate-50 rounded-xl border border-slate-100 hover:border-blue-200 transition-all cursor-pointer group" onClick={() => { navigate('/publicar'); }}>
                  <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600 font-black text-sm group-hover:bg-blue-600 group-hover:text-white transition-all">
                    {addr.label === 'Casa' ? '🏠' : addr.label === 'Trabalho' ? '🏢' : '📍'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-black text-slate-800 uppercase tracking-tight">{addr.label || 'Endereço'}</p>
                    <p className="text-[8px] text-slate-400 font-bold truncate">{addr.address}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SEÇÃO: Resumo do Dia (Motorista) */}
        {!isCliente && (
          <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-[3rem] p-5 sm:p-6 text-white shadow-2xl mt-6 relative overflow-hidden">
            <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-blue-500/10 rounded-full blur-3xl"></div>
            <div className="relative z-10">
              <h2 className="text-lg font-black italic uppercase tracking-tighter flex items-center gap-2 mb-4">
                <DollarSign size={18} className="text-emerald-400" /> Resumo do Dia
              </h2>
              <div className="grid grid-cols-3 gap-2.5">
                <div className="text-center p-3 bg-white/5 rounded-xl border border-white/10">
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Ganhos</p>
                  <p className="text-lg font-black italic tracking-tighter text-emerald-400">R$ {(stats.todayEarnings / 100).toFixed(2)}</p>
                </div>
                <div className="text-center p-3 bg-white/5 rounded-xl border border-white/10">
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Entregas</p>
                  <p className="text-lg font-black italic tracking-tighter text-blue-400">{stats.todayCount}</p>
                </div>
                <div className="text-center p-3 bg-white/5 rounded-xl border border-white/10">
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Carteira</p>
                  <p className="text-lg font-black italic tracking-tighter text-orange-400">R$ {(walletBalance / 100).toFixed(2)}</p>
                </div>
              </div>
              <button onClick={() => navigate('/carteira')} className="w-full mt-4 py-3 bg-white/10 hover:bg-white/20 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all flex items-center justify-center gap-1.5 border border-white/10">
                <Wallet size={14} /> Ver Carteira
              </button>
            </div>
          </div>
        )}





        <p className="text-center text-[10px] text-slate-400 mt-10 font-black uppercase tracking-[0.3em] flex items-center justify-center gap-3">
          <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
          Sincronização em Tempo Real Ativa
        </p>
      </div>
    </div>
  );
}

function StatusCard({ label, value, icon }) {
  return (
    <div className="bg-white/5 backdrop-blur-2xl rounded-xl px-3 py-2.5 border border-white/10 hover:bg-white/10 transition-all group cursor-default">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <div className="p-1 rounded-md bg-white/5 text-white">
            {icon}
          </div>
          <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] group-hover:text-blue-400 transition-colors">{label}</p>
        </div>
        <p className="text-base font-black text-white tracking-tight">{value}</p>
      </div>
    </div>
  );
}

function BrainButton({ icon, title, bgColor, onClick, glowColor }) {
  return (
    <button 
      onClick={onClick} 
      className="aspect-square flex flex-col items-center justify-center text-center text-white group p-3 sm:p-4 relative overflow-hidden cursor-pointer transition-all duration-500 hover:-translate-y-1 hover:scale-102 border border-white/10 shadow-elevation-lg"
      style={{ 
        background: bgColor,
        borderRadius: '25% 75% 75% 25% / 25% 25% 75% 75%',
        boxShadow: `0 12px 30px -10px ${glowColor || 'rgba(0,0,0,0.2)'}`
      }}
    >
       <div className="z-10 group-hover:scale-115 transition-transform duration-500 drop-shadow-lg filter group-hover:brightness-110">{icon}</div>
       <h3 className="z-10 text-xs font-black mt-2 sm:mt-3 tracking-tighter uppercase italic leading-none drop-shadow-md">{title}</h3>
       
       {/* Efeitos de Engenharia Visual */}
       <div className="absolute inset-0 bg-gradient-to-tr from-white/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
       <div className="absolute -top-4 -left-4 w-16 h-16 bg-white/10 rounded-full blur-2xl group-hover:scale-125 transition-transform duration-700"></div>
       <div className="absolute -bottom-4 -right-4 w-16 h-16 bg-black/20 rounded-full blur-2xl group-hover:scale-125 transition-transform duration-700"></div>
       
       {/* Badge de "Ativo" subconsciente */}
       <div className="absolute top-2 right-2 w-1 h-1 rounded-full bg-white/40 animate-pulse"></div>
    </button>
  );
}


