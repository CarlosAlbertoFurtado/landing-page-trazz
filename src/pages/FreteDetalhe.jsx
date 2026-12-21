import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  MapPin, Truck, Package, Loader2, ArrowLeft, ShieldCheck,
  Zap, Users, Star, Clock, Wallet, ArrowRight, CheckCircle2,
  Award, TrendingDown, Flame, AlertCircle, Crown, ThumbsUp, Send, MessageSquare, CreditCard, Banknote, ExternalLink,
  ChevronDown, ChevronUp, BadgeCheck, Trophy, Sparkles, Info, Phone, AlertTriangle, FileCheck, Camera, Heart, Lock
} from 'lucide-react';
import { FreightService, AuthService, RatingService, MessageService, PaymentService, ProfileService } from '../services/api';
import { useToast } from '../components/Toast';
import MapComponent from '../components/MapComponent';
import RouteCalculator from '../components/RouteCalculator';
import { NotificationTypes } from '../utils/notifications';
import { ALLOW_MANUAL_PAYMENT_CONFIRMATION } from '../config/env';

const PLATFORM_FEE = 0.15;
const PLATFORM_FEE_PERCENT = Math.round(PLATFORM_FEE * 100);
const DRIVER_COMMISSION = 0.05;
const DRIVER_COMMISSION_PERCENT = Math.round(DRIVER_COMMISSION * 100);

export default function FreteDetalhe() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [freight, setFreight] = useState(null);
  const [bids, setBids] = useState([]);
  const [favorites, setFavorites] = useState([]); // Motoristas favoritos do cliente
  const [loading, setLoading] = useState(true);
  const [bidAmount, setBidAmount] = useState('');
  const [bidReais, setBidReais] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [countdown, setCountdown] = useState(null);
  const [currentUser, setCurrentUser] = useState(AuthService.getUser());
  const [pinInput, setPinInput] = useState('');
  // Rating inline (sem sair da página)
  const [ratingScore, setRatingScore] = useState(0);
  const [ratingHover, setRatingHover] = useState(0);
  const [ratingComment, setRatingComment] = useState('');
  const [ratingTags, setRatingTags] = useState([]);
  const [ratingDone, setRatingDone] = useState(false);
  const TAGS_OPTIONS = ['Pontual', 'Boa comunicação', 'Cuidadoso', 'Simpático', 'Rápido', 'Seguro', 'Recomendo'];
  // Chat inline
  const [showChat, setShowChat] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatText, setChatText] = useState('');
  const [chatSending, setChatSending] = useState(false);
  const chatEndRef = useRef(null);
  const chatInputRef = useRef(null);
  // Pagamento
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState(null); // 'mp_pix' | 'mp_credit' | 'mp_debit' | 'pix_manual' when enabled
  const [showDetails, setShowDetails] = useState(false); // expandir detalhes da carga
  const [showDriverTerms, setShowDriverTerms] = useState(null); // bidId para aceitar
  const [driverTermsAccepted, setDriverTermsAccepted] = useState(false);
  const [cargoPhotoUploading, setCargoPhotoUploading] = useState(false);
  const [driverPublicStats, setDriverPublicStats] = useState(null);

  const handleCargoPhoto = async (type) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.multiple = true;
    input.capture = 'environment';
    input.onchange = async (e) => {
      const files = Array.from(e.target.files || []).slice(0, 10);
      if (!files.length) return;
      try {
        setCargoPhotoUploading(true);
        for (const file of files) {
          if (type === 'before') {
          await FreightService.uploadPhotoBefore(id, file);
          toast.success('📸 Foto ANTES da coleta registrada!');
          } else {
          await FreightService.uploadPhotoAfter(id, file);
          toast.success('📸 Foto DEPOIS da entrega registrada!');
          }
        }
        await loadFreight();
      } catch {
        toast.error('Erro ao enviar foto');
      } finally {
        setCargoPhotoUploading(false);
      }
    };
    input.click();
  };

  const isLoggedIn = AuthService.isLoggedIn();
  const getPhotoList = (list, single) => (Array.isArray(list) && list.length ? list : (single ? [single] : []));
  // isOwner: compara o ID do usuario logado com o clientId do frete
  const isOwner = !!(currentUser?.id && freight?.clientId && currentUser.id === freight.clientId);

  // --- Chat functions ---
  const loadChat = useCallback(async () => {
    try {
      const data = await MessageService.listMessages(id);
      setChatMessages(Array.isArray(data) ? data : data.messages || []);
    } catch {
      // ignore chat list refresh failures
    }
  }, [id]);

  const sendChat = async (e) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    try {
      setChatSending(true);
      await MessageService.sendMessage(id, chatText.trim());
      setChatText('');
      await loadChat();
      chatInputRef.current?.focus();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro ao enviar');
    } finally {
      setChatSending(false);
    }
  };

  // Poll chat messages when chat is open
  useEffect(() => {
    if (!showChat) return;
    loadChat();
    const interval = setInterval(loadChat, 5000);
    return () => clearInterval(interval);
  }, [showChat, loadChat]);

  // Scroll to bottom when new messages
  useEffect(() => {
    if (showChat) chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, showChat]);

  // Timer de urgência
  useEffect(() => {
    if (freight?.status === 'aberto') {
      const created = new Date(freight.createdAt).getTime();
      const expiry = created + 24 * 60 * 60 * 1000; // 24h
      const interval = setInterval(() => {
        const remaining = expiry - Date.now();
        if (remaining <= 0) {
          setCountdown('Expirado');
          clearInterval(interval);
        } else {
          const hours = Math.floor(remaining / 3600000);
          const minutes = Math.floor((remaining % 3600000) / 60000);
          setCountdown(`${hours}h ${minutes}m restantes`);
        }
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [freight]);

  useEffect(() => {
    loadFreight();
    // Auto-refresh a cada 20s — equilibra tempo real vs rate limit
    const interval = setInterval(async () => {
      try {
        const freshUser = AuthService.getUser();
        if (freshUser) setCurrentUser(freshUser);
        const data = await FreightService.getById(id);
        // Detecta mudança de status (ex: aberto → aceito)
        if (freight && data.status !== freight.status) {
          toast.success(`Status atualizado: ${data.status.toUpperCase()}`);
        }
        setFreight(data);
        // Só carrega bids se o frete ainda está aberto (economia de requests)
        if (isLoggedIn && data.status === 'aberto') await loadBids();
      } catch (err) {
        // Silencia 429 (rate limit) para não poluir
        if (err?.response?.status !== 429) console.warn('[poll] erro:', err?.message);
      }
    }, 20000);
    return () => clearInterval(interval);
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadBids = async () => {
    try {
      const bidsData = await FreightService.listBids(id);
      setBids(Array.isArray(bidsData) ? bidsData : []);
    } catch (err) {
      // 403 = nao e o dono, normal para motoristas vendo o frete
      if (err.response?.status !== 403 && err.response?.status !== 429) {
        console.warn('Erro ao carregar propostas:', err.response?.status, err.message);
      }
    }
  };

  const loadFavorites = async () => {
    if (!isLoggedIn || currentUser?.isDriver) return;
    try {
      const data = await ProfileService.listFavorites();
      setFavorites(data.map(f => f.driverId));
    } catch {
      // ignore favorites load failures
    }
  };

  const loadFreight = async () => {
    try {
      setLoading(true);
      const freshUser = AuthService.getUser();
      if (freshUser) setCurrentUser(freshUser);

      const data = await FreightService.getById(id);
      setFreight(data);
      if (data?.delivery?.driver?.id) {
        const driverData = await RatingService.getUserRatings(data.delivery.driver.id).catch(() => null);
        setDriverPublicStats(driverData);
      } else {
        setDriverPublicStats(null);
      }

      if (isLoggedIn && data.status === 'aberto') {
        await Promise.all([loadBids(), loadFavorites()]);
      }
    } catch (err) {
      if (err?.response?.status === 429) {
        // Rate limit — espera sem mostrar erro ao usuário
        console.warn('[FreteDetalhe] Rate limited, tentando novamente em breve...');
      } else {
        console.error('[FreteDetalhe] Erro:', err.response?.status, err.message);
        toast.error('Frete nao encontrado');
      }
    } finally {
      setLoading(false);
    }
  };

  // Converter R$ para centavos
  const handleBidReaisChange = (value) => {
    const clean = value.replace(/[^\d.,]/g, '').replace(',', '.');
    setBidReais(clean);
    const cents = Math.round(parseFloat(clean || 0) * 100);
    setBidAmount(cents > 0 ? cents.toString() : '');
  };

  const handleSubmitBid = async (e) => {
    e.preventDefault();
    const amount = Number(bidAmount);
    if (!amount || amount < 500) {
      toast.error('Valor mínimo: R$ 5,00');
      return;
    }
    try {
      setSubmitting(true);
      const result = await FreightService.submitBid(id, amount);
      
      if (result.autoAccepted) {
        toast.success('🎉 Sua proposta foi aceita automaticamente! Vá buscar a carga.');
        // Pequeno delay para o usuario ler o toast antes do refresh
        setTimeout(() => loadFreight(), 2000);
      } else {
        toast.success(`Proposta de R$ ${(amount / 100).toFixed(2)} enviada com sucesso!`);
        if (result.details?.xpBack > 0) {
          setTimeout(() => toast.xp(`O cliente ganhará +${result.details.xpBack} Pontos ao aceitar sua proposta!`), 1500);
        }
        loadFreight();
      }
      
      setBidReais('');
      setBidAmount('');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro ao enviar proposta');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAcceptBid = async (bidId) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      // OPTIMISTIC — muda status instantaneamente  
      setFreight(prev => ({ ...prev, status: 'aceito' }));
      toast.success('Proposta aceita! ✓');
      await FreightService.acceptBid(bidId);
      // Recarrega com dados reais do servidor (delivery populated)
      await loadFreight();
      setShowDriverTerms(null);
      setDriverTermsAccepted(false);
    } catch (err) {
      const msg = err.response?.data?.error || err.message;
      if (err.response?.status === 401) { toast.error('Sessao expirada.'); navigate('/login'); }
      else { toast.error(msg || 'Erro ao aceitar proposta.'); loadFreight(); }
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (newStatus, code) => {
    const labels = { buscando: 'A Caminho', em_transito: 'Carga Coletada', entregue: 'Entregue' };
    try {
      setSubmitting(true);
      
      await FreightService.updateStatus(id, newStatus, code);
      
      setFreight(prev => ({
        ...prev,
        status: newStatus,
        delivery: prev.delivery ? { ...prev.delivery, status: newStatus } : prev.delivery,
      }));
      toast.success(`${labels[newStatus] || newStatus} ✓`);
      setPinInput('');
      
      if (newStatus === 'entregue') {
        toast.success('🎉 Entrega concluída! Avalie abaixo.');
      }
      
      await loadFreight();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro ao atualizar status');
      setPinInput('');
      await loadFreight();
    } finally {
      setSubmitting(false);
    }
  };

  const [cancelReason, setCancelReason] = useState('');
  const [showCancelInput, setShowCancelInput] = useState(false);

  const handleToggleFavorite = async (driverId) => {
    if (!driverId || currentUser?.isDriver) return;
    const isFavorite = favorites.includes(driverId);
    try {
      if (isFavorite) {
        await ProfileService.removeFavorite(driverId);
        setFavorites(prev => prev.filter(id => id !== driverId));
        toast.success('Motorista removido dos favoritos');
      } else {
        await ProfileService.addFavorite(driverId, 'Adicionado via propostas');
        setFavorites(prev => [...prev, driverId]);
        toast.success('Motorista salvo como favorito! ⭐');
      }
    } catch {
      toast.error('Erro ao atualizar favorito');
    }
  };

  const handleCancel = async () => {
    if (!showCancelInput) {
      setShowCancelInput(true);
      return;
    }
    if (!cancelReason.trim()) {
      toast.error('Informe o motivo do cancelamento');
      return;
    }
    try {
      setSubmitting(true);
      await FreightService.cancelFreight(id, cancelReason.trim());
      toast.success('Frete cancelado com sucesso');
      setShowCancelInput(false);
      setCancelReason('');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro ao cancelar');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMercadoPagoCheckout = async () => {
    const methodMap = {
      mp_pix: 'pix',
      mp_credit: 'credit_card',
      mp_debit: 'debit_card',
    };
    const selectedMethod = methodMap[paymentMethod];
    if (!selectedMethod) return;

    try {
      setPaymentLoading(true);
      const result = await PaymentService.checkout(freight.id, selectedMethod);
      const checkoutUrl = result?.init_point || result?.sandbox_init_point;
      if (checkoutUrl) {
        window.open(checkoutUrl, '_blank');
        toast.success('Redirecionando para o checkout...');
      } else {
        toast.error('Não foi possível iniciar o checkout.');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro ao abrir pagamento');
    } finally {
      setPaymentLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#f8fafc]">
        <Loader2 className="text-blue-600 animate-spin mb-4" size={48} />
        <p className="font-black text-slate-400 uppercase tracking-[0.3em] text-xs">Carregando detalhes...</p>
      </div>
    );
  }

  if (!freight) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#f8fafc]">
        <p className="text-2xl font-black text-slate-900 uppercase italic mb-4">Frete não encontrado</p>
        <button onClick={() => navigate('/buscar')} className="text-blue-600 font-black text-xs uppercase tracking-widest hover:underline">Voltar à busca</button>
      </div>
    );
  }

  // BADGES & SCORE — engenharia social para ranking justo
  const getBadges = (driver) => {
    const badges = [];
    if (driver?.avgRating >= 4.5 && driver?.totalFreights >= 20) badges.push({ label: 'Elite', icon: '⭐', color: 'text-yellow-600 bg-yellow-50 border-yellow-200' });
    if (driver?.totalKmDriven >= 1000) badges.push({ label: 'Viajante', icon: '🌍', color: 'text-indigo-600 bg-indigo-50 border-indigo-200' });
    if (driver?.totalFreights >= 50) badges.push({ label: 'Popular', icon: '🔥', color: 'text-orange-600 bg-orange-50 border-orange-200' });
    else if (driver?.totalFreights >= 10) badges.push({ label: 'Veterano', icon: '🏅', color: 'text-blue-600 bg-blue-50 border-blue-200' });
    return badges;
  };
  const getScore = (bid) => {
    const rating = bid.driver?.avgRating || 0;
    const deliveries = Math.min(bid.driver?.totalFreights || 0, 100);
    const price = bid.totalPrice || bid.amount;
    const avgPrice = bids.reduce((sum, b) => sum + (b.totalPrice || b.amount), 0) / (bids.length || 1);
    const priceScore = avgPrice > 0 ? Math.max(0, 100 - Math.abs(price - avgPrice) / avgPrice * 100) : 50;
    return Math.round((rating / 5) * 40 + (deliveries / 100) * 30 + (priceScore / 100) * 30);
  };
  const scoredBids = [...bids].sort((a, b) => getScore(b) - getScore(a));
  const bestBid = scoredBids.length > 0 ? scoredBids[0] : null;
  const bidCount = bids.length;
  const competitionLevel = bidCount >= 5 ? 'alta' : bidCount >= 2 ? 'média' : 'baixa';
  const isUrgent = freight.urgency === 'urgente' || freight.isFlashDeal;
  const lowestBidValue = bids.length > 0 ? Math.min(...bids.map(b => b.amount || b.totalPrice)) : null;
  const isMyBidLowest = lowestBidValue && bids.some(b => b.driverId === currentUser?.id && (b.amount || b.totalPrice) === lowestBidValue);

  // Faixa de preço sugerida para o motorista (baseada no preço do cliente)
  const suggestedMin = Math.round(freight.price * 0.8);
  const suggestedMax = Math.round(freight.price * 1.3);

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-20 page-fade">
      {/* BANNER URGENTE */}
      {isUrgent && freight.status === 'aberto' && (
        <div className="bg-orange-500 text-white px-6 py-3 flex items-center justify-center gap-3 animate-pulse sticky top-0 z-[100] shadow-lg">
          <Zap size={18} fill="currentColor" />
          <p className="text-sm font-black uppercase tracking-widest text-center">
            🚀 FRETE URGENTE — Primeiro motorista a enviar proposta é aceito automaticamente!
          </p>
          <Zap size={18} fill="currentColor" />
        </div>
      )}

      {/* HEADER */}
      <div className="bg-[#0F172A] text-white pt-16 pb-24 px-6 rounded-b-[3rem] shadow-2xl relative overflow-hidden z-[50]">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/10 rounded-full blur-3xl -mr-32 -mt-32"></div>
        <div className="max-w-4xl mx-auto relative">
          <button onClick={() => navigate('/dashboard')} className="text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-white transition-colors mb-6 flex items-center gap-1">
            <ArrowLeft size={14} /> Voltar ao Painel
          </button>
          <div className="space-y-3">
            {/* Foto, nome e itemType */}
            <div className="flex items-center gap-3">
              {(() => {
                const otherPerson = isOwner 
                  ? freight.delivery?.driver || null 
                  : freight.client || null;
                const displayName = otherPerson?.name || (isOwner ? 'Motorista' : 'Cliente');
                const displayPhoto = otherPerson?.photoUrl;
                
                return (
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    {displayPhoto ? (
                      <img 
                        src={displayPhoto} 
                        alt={displayName}
                        className="w-14 h-14 rounded-full object-cover border-2 border-white/20 shadow-lg"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center font-black text-xl text-white border-2 border-white/20 shadow-lg">
                        {displayName[0]?.toUpperCase() || 'U'}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-black text-white/80 uppercase tracking-widest">
                        {isOwner ? 'Motorista' : 'Solicitante'}
                      </p>
                      <p className="text-lg font-black text-white truncate">
                        {displayName}
                      </p>
                      {isOwner && freight.delivery?.driver && (
                        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                          <span className="text-[8px] font-black bg-white/10 text-blue-200 px-2 py-0.5 rounded-md">
                            ⭐ {Number(freight.delivery.driver.avgRating || 0).toFixed(1)}
                          </span>
                          <span className="text-[8px] font-black bg-white/10 text-emerald-200 px-2 py-0.5 rounded-md">
                            {freight.delivery.driver.totalFreights || 0} entregas
                          </span>
                          {freight.delivery.driver.isVerified && (
                            <span className="text-[8px] font-black bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-md border border-emerald-400/30">
                              Apto via MP
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}
              <div className="text-right">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Preço</p>
                <p className="text-xl font-black italic tracking-tighter text-blue-400">
                  R$ {(freight.price / 100).toFixed(2)}
                </p>
              </div>
            </div>

            {/* Item e badges */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h1 className="text-2xl font-black italic tracking-tighter uppercase leading-none text-white">
                {freight.itemType}
              </h1>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="bg-blue-600/30 text-blue-400 text-[9px] font-black tracking-widest px-2.5 py-0.5 rounded-md uppercase">
                  {freight.vehicleType?.replace('_', ' ')}
                </span>
                <span className={`text-[9px] font-black tracking-widest px-2.5 py-0.5 rounded-md uppercase ${
                  freight.status === 'aberto' ? 'bg-green-500/20 text-green-400' :
                  freight.status === 'entregue' ? 'bg-blue-500/20 text-blue-400' :
                  freight.status === 'pago' ? 'bg-purple-500/20 text-purple-400' :
                  'bg-yellow-500/20 text-yellow-400'
                }`}>
                  {freight.status}
                </span>
                {countdown && freight.status === 'aberto' && (
                  <span className="bg-orange-500/20 text-orange-400 text-[9px] font-black tracking-widest px-2.5 py-0.5 rounded-md uppercase flex items-center gap-0.5">
                    <Clock size={8} /> {countdown}
                  </span>
                )}
              </div>
            </div>
            {isOwner && Array.isArray(driverPublicStats?.successfulFreights) && driverPublicStats.successfulFreights.length > 0 && (
              <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
                {driverPublicStats.successfulFreights.slice(0, 4).map((s) => (
                  <div key={s.id} className="min-w-[108px] bg-white/10 border border-white/10 rounded-lg px-2 py-1.5">
                    <p className="text-[8px] text-blue-100 font-black uppercase truncate">{s.itemType}</p>
                    <p className="text-[8px] text-emerald-200 font-bold">{(s.beforeCount || 0) + (s.afterCount || 0)} fotos</p>
                  </div>
                ))}
              </div>
            )}
            {freight.status === 'agendado' && freight.scheduleMeta && (
              <div className="mt-2 inline-flex items-center gap-2 bg-purple-500/20 text-purple-300 text-[10px] font-black tracking-widest px-3 py-1.5 rounded-xl uppercase border border-purple-400/30">
                <CalendarClockIcon />
                Abre para propostas em {freight.scheduleMeta.timeUntilOpenMinutes >= 60
                  ? `${Math.floor(freight.scheduleMeta.timeUntilOpenMinutes / 60)}h ${freight.scheduleMeta.timeUntilOpenMinutes % 60}m`
                  : `${freight.scheduleMeta.timeUntilOpenMinutes}m`}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 -mt-10">
        <div className="space-y-3">
            {/* MAPA DO TRAJETO */}
            <div id="mapa-section" className="bg-white rounded-[2.5rem] p-4 shadow-2xl border-2 border-blue-100 z-0">
              <MapComponent origin={freight.fromAddress} destination={freight.toAddress} height="450px" vehicleType={freight.vehicleType} />
            </div>

            {/* RESUMO COMPACTO — Rota + Carga em 1 bloco */}
            <div className="bg-white rounded-[2.5rem] p-5 shadow-xl border border-slate-100">
              <div className="flex items-center gap-3 mb-3">
                <div className="flex flex-col items-center gap-0.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-blue-500"></div>
                  <div className="w-0.5 h-5 bg-slate-200"></div>
                  <div className="w-2.5 h-2.5 rounded-full bg-green-500"></div>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">{freight.fromAddress}</p>
                  <p className="text-sm font-bold text-slate-900 truncate mt-1">{freight.toAddress}</p>
                </div>
              </div>

              {/* NAVEGAÇÃO GPS — Deep links Waze / Google Maps */}
              {!isOwner && freight.status !== 'aberto' && freight.delivery?.driverId === currentUser?.id && (
                <div className="flex gap-2 mb-4">
                  <a
                    href={`https://waze.com/ul?q=${encodeURIComponent(freight.status === 'em_transito' ? freight.toAddress : freight.fromAddress)}&navigate=yes`}
                    target="_blank" rel="noopener noreferrer"
                    className="flex-1 bg-[#33CCFF] text-white py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 hover:opacity-90 transition-all active:scale-95 shadow-lg"
                  >
                    <ExternalLink size={14} /> Navegar com Waze
                  </a>
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(freight.status === 'em_transito' ? freight.toAddress : freight.fromAddress)}`}
                    target="_blank" rel="noopener noreferrer"
                    className="flex-1 bg-[#4285F4] text-white py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 hover:opacity-90 transition-all active:scale-95 shadow-lg"
                  >
                    <MapPin size={14} /> Google Maps
                  </a>
                </div>
              )}

              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-[10px] font-black bg-slate-100 text-slate-600 px-2.5 py-1 rounded-lg uppercase">📦 {freight.weightKg ? `${freight.weightKg}kg` : 'N/I'}</span>
                <span className="text-[10px] font-black bg-slate-100 text-slate-600 px-2.5 py-1 rounded-lg uppercase">🚛 {freight.vehicleType?.replace('_', ' ')}</span>
                <span className="text-[10px] font-black bg-blue-50 text-blue-600 px-2.5 py-1 rounded-lg uppercase">💰 R$ {(freight.price / 100).toFixed(2)}</span>
                {freight.needsHelp && <span className="text-[10px] font-black bg-amber-50 text-amber-600 px-2.5 py-1 rounded-lg uppercase">👷 {freight.helpersNeeded > 0 ? `${freight.helpersNeeded} ` : ''}Ajudante(s)</span>}
                {freight.distanceKm && <span className="text-[10px] font-black bg-green-50 text-green-600 px-2.5 py-1 rounded-lg uppercase">📏 {freight.distanceKm} km</span>}
              </div>

              {freight.helpersNeeded > 0 && (
                <div className="mt-4 p-4 bg-blue-50 border-2 border-blue-100 rounded-2xl flex items-start gap-3">
                  <Users className="text-blue-600 mt-1 flex-shrink-0" size={20} />
                  <div>
                    <p className="text-sm font-black text-blue-700 uppercase tracking-tight">Este frete precisa de {freight.helpersNeeded} ajudante(s) para {freight.helpType || 'carregar/descarregar'}.</p>
                    <p className="text-xs font-bold text-blue-500 mt-1 italic">Motorista: Inclua o custo dos ajudantes na sua proposta final.</p>
                  </div>
                </div>
              )}

              {freight.description && (
                <p className="text-xs text-amber-700 font-bold mt-3 bg-amber-50 rounded-xl px-3 py-2 border border-amber-100">{freight.description}</p>
              )}
              {freight.notes && (
                <p className="text-xs text-indigo-700 font-bold mt-3 bg-indigo-50 rounded-xl px-3 py-2 border border-indigo-100 whitespace-pre-wrap">{freight.notes}</p>
              )}
              <button onClick={() => setShowDetails(!showDetails)}
                className="w-full mt-3 flex items-center justify-center gap-1 text-[10px] font-black text-blue-500 uppercase tracking-widest hover:text-blue-700 transition-colors py-2">
                {showDetails ? <><ChevronUp size={12} /> Ocultar detalhes</> : <><ChevronDown size={12} /> Ver detalhes completos</>}
              </button>
            </div>

            {/* 🛡️ SEGURANÇA DIGITAL & PIN (O coração da credibilidade) */}
            {freight.status !== 'aberto' && freight.status !== 'cancelado' && (
              <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-[2.5rem] p-5 text-white shadow-2xl relative overflow-hidden border border-blue-500/20">
                <div className="absolute -right-6 -bottom-6 opacity-10 rotate-12">
                  <ShieldCheck size={100} />
                </div>
                
                <div className="relative z-10">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-8 h-8 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-600/20">
                      <Lock size={16} className="text-white" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black italic uppercase tracking-tighter leading-none">Protocolo de Segurança</h3>
                      <p className="text-[9px] font-black text-blue-400 uppercase tracking-widest">Validação Digital via PIN</p>
                    </div>
                  </div>

                  {/* VISÃO DO CLIENTE (DONO) */}
                  {isOwner && (
                    <div className="space-y-4">
                      <div className="p-4 bg-white/5 rounded-2xl border border-white/10 backdrop-blur-sm">
                        <div className="flex items-center justify-between mb-3">
                          <p className="text-[9px] font-black uppercase tracking-widest text-blue-300">Seus Códigos</p>
                          <span className="text-[8px] font-bold bg-blue-500/20 px-2 py-0.5 rounded-full">Exclusivo</span>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="text-center p-3 bg-slate-900/50 rounded-xl border border-white/5">
                            <p className="text-[8px] font-black text-slate-400 uppercase mb-1">PIN de Coleta</p>
                            <p className="text-2xl font-black tracking-[0.2em] text-blue-400">{freight.delivery?.pickupCode || '****'}</p>
                            <p className="text-[7px] font-bold text-slate-500 mt-1">Dê ao motorista</p>
                          </div>
                          <div className="text-center p-3 bg-slate-900/50 rounded-xl border border-white/5">
                            <p className="text-[8px] font-black text-slate-400 uppercase mb-1">PIN de Entrega</p>
                            <p className="text-2xl font-black tracking-[0.2em] text-green-400">{freight.delivery?.deliveryCode || '****'}</p>
                            <p className="text-[7px] font-bold text-slate-500 mt-1">Dê ao receber</p>
                          </div>
                        </div>
                      </div>
                      
                    </div>
                  )}

                  {/* VISÃO DO MOTORISTA (ATRIBUÍDO) */}
                  {!isOwner && currentUser?.id === freight.delivery?.driverId && (
                    <div className="space-y-4">
                      <div className="p-4 bg-white/5 rounded-2xl border border-white/10 backdrop-blur-sm">
                        <p className="text-[9px] font-black uppercase tracking-widest text-blue-300 mb-3 text-center">Validação Obrigatória</p>
                        
                        <div className="space-y-3">
                          <div className="relative">
                            <input
                              type="text"
                              maxLength="4"
                              placeholder="0000"
                              value={pinInput}
                              onChange={e => setPinInput(e.target.value.replace(/\D/g, ''))}
                              className="w-full bg-slate-900/50 border border-white/10 rounded-xl py-4 text-center text-2xl font-black tracking-[0.4em] text-white focus:border-blue-500 focus:outline-none transition-all placeholder:text-slate-700"
                            />
                            <div className="absolute right-3 top-1/2 -translate-y-1/2">
                              {pinInput.length === 4 ? (
                                <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center animate-bounce">
                                  <ArrowRight size={16} className="text-white" />
                                </div>
                              ) : (
                                <div className="w-8 h-8 bg-slate-800 rounded-lg flex items-center justify-center opacity-30">
                                  <Lock size={14} className="text-slate-500" />
                                </div>
                              )}
                            </div>
                          </div>
                          
                          <button
                            disabled={pinInput.length !== 4 || submitting}
                            onClick={() => handleUpdateStatus(freight.delivery?.status === 'buscando' ? 'em_transito' : 'entregue', pinInput)}
                            className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-30 text-white py-3 rounded-xl font-black text-xs uppercase tracking-widest transition-all shadow-lg shadow-blue-600/20"
                          >
                            {submitting ? 'Validando...' : (freight.delivery?.status === 'buscando' ? 'Confirmar Coleta' : 'Confirmar Entrega')}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* DETALHES EXPANDÍVEIS */}
            {showDetails && (
              <div className="space-y-5" style={{animation: 'fadeIn 0.3s ease-out'}}>
                {/* Calculadora de rota */}
                {freight.fromAddress && freight.toAddress && (
                  <RouteCalculator fromAddress={freight.fromAddress} toAddress={freight.toAddress} />
                )}

                {/* Detalhes completos da carga */}
                <div className="bg-white rounded-[2.5rem] p-6 shadow-xl border border-slate-100">
                  <h2 className="text-lg font-black italic tracking-tighter uppercase mb-4 flex items-center gap-2">
                    <Package className="text-blue-600" size={18} /> Detalhes da Carga
                  </h2>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 text-center">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Peso</p>
                      <p className="text-base font-black text-slate-900">{freight.weightKg ? `${freight.weightKg}kg` : 'N/I'}</p>
                    </div>
                    <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 text-center">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Veículo</p>
                      <p className="text-base font-black text-slate-900">{freight.vehicleType?.replace('_', ' ')}</p>
                    </div>
                    <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 text-center">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Ajudante</p>
                      <p className="text-base font-black text-slate-900">{freight.needsHelp ? 'Sim' : 'Não'}</p>
                    </div>
                    <div className="bg-blue-50 p-3 rounded-2xl border border-blue-100 text-center">
                      <p className="text-[9px] font-black text-blue-400 uppercase tracking-widest">Sugerido</p>
                      <p className="text-base font-black text-blue-600">R$ {(freight.price / 100).toFixed(2)}</p>
                    </div>
                  </div>
                </div>

                {/* Solicitante */}
                {freight.client && (
                  <div className="bg-white rounded-[2.5rem] p-6 shadow-xl border border-slate-100">
                    <h3 className="text-lg font-black italic tracking-tighter uppercase mb-4">Solicitante</h3>
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center font-black text-lg text-white">
                        {freight.client.name?.[0]?.toUpperCase()}
                      </div>
                      <div>
                        <p className="font-bold text-slate-900">{freight.client.name}</p>
                        <div className="flex items-center gap-1 mt-0.5">
                          <Star size={12} className="text-yellow-500" fill="currentColor" />
                          <span className="text-xs font-bold text-slate-500">{freight.client.avgRating?.toFixed(1) || 'Novo'}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 🚀 MOTORISTAS INTERESSADOS (VISÍVEL PARA O DONO) */}
            {isOwner && freight.status === 'aberto' && (
              <div className="bg-white rounded-[2.5rem] p-8 shadow-xl border border-blue-100">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-black italic tracking-tighter uppercase flex items-center gap-2">
                    <Users className="text-blue-600" /> Motoristas Interessados
                  </h2>
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${bids.length > 0 ? 'bg-green-500 animate-pulse' : 'bg-slate-300'}`}></div>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      {bids.length} proposta{bids.length !== 1 ? 's' : ''}
                    </span>
                  </div>
                </div>

                {bids.length === 0 ? (
                  <div className="text-center py-10">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Clock className="text-slate-300" size={28} />
                    </div>
                    <p className="text-sm font-bold text-slate-500">Motoristas estão avaliando seu frete...</p>
                    <p className="text-[10px] text-slate-400 font-bold mt-2 uppercase tracking-widest">Você receberá uma notificação assim que alguém enviar um preço</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* DICA DE ESCOLHA PARA O CLIENTE */}
                    {bids.length >= 2 && freight.status === 'aberto' && (
                      <div className="p-3 bg-blue-50 rounded-2xl border border-blue-100 flex items-start gap-2" style={{animation: 'fadeIn 0.3s ease-out'}}>
                        <Info size={14} className="text-blue-500 mt-0.5 flex-shrink-0" />
                        <p className="text-[10px] font-bold text-blue-600">💡 Ordenamos por <b>melhor custo-benefício</b> (avaliação + experiência + preço) — não apenas pelo mais barato.</p>
                      </div>
                    )}

                    {/* MELHOR CUSTO-BENEFÍCIO DESTACADO */}
                    {bestBid && freight.status === 'aberto' && (
                      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-3xl p-6 text-white relative overflow-hidden mb-2">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full blur-2xl -mr-12 -mt-12"></div>
                        <div className="flex items-center gap-2 mb-3">
                          <Trophy size={16} className="text-yellow-300" />
                          <span className="text-[10px] font-black uppercase tracking-[0.3em] text-blue-200">Melhor Custo-Benefício</span>
                          <span className="text-[9px] font-black bg-white/20 px-2 py-0.5 rounded-full ml-auto">Score: {getScore(bestBid)}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center font-black text-xl">
                              {bestBid.driver?.name?.[0] || 'M'}
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <p className="font-bold text-lg">{bestBid.driver?.name || 'Motorista'}</p>
                                {favorites.includes(bestBid.driverId) && <Star size={14} className="text-yellow-400 fill-yellow-400" />}
                                <button 
                                  onClick={(e) => { e.stopPropagation(); handleToggleFavorite(bestBid.driverId); }}
                                  className="p-1 hover:scale-110 transition-transform"
                                >
                                  <Heart size={14} className={favorites.includes(bestBid.driverId) ? 'text-red-400 fill-red-400' : 'text-white/50'} />
                                </button>
                              </div>
                              <div className="flex items-center gap-2 mt-1 flex-wrap">
                                {bestBid.driver?.avgRating && (
                                  <span className="text-[10px] font-black text-yellow-300 flex items-center gap-0.5">
                                    <Star size={10} fill="currentColor" /> {bestBid.driver.avgRating}
                                  </span>
                                )}
                                {bestBid.driver?.totalFreights > 0 && (
                                  <span className="text-[10px] font-bold text-blue-200">{bestBid.driver.totalFreights} entregas</span>
                                )}
                                {bestBid.driver?.vehicle && (
                                  <span className="text-[10px] font-bold text-blue-200">{bestBid.driver.vehicle.model}</span>
                                )}
                              </div>
                              <div className="flex gap-1 mt-1.5 flex-wrap">
                                {getBadges(bestBid.driver).map(b => (
                                  <span key={b.label} className="text-[8px] font-black bg-white/20 text-white px-1.5 py-0.5 rounded-md">{b.icon} {b.label}</span>
                                ))}
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-3xl font-black italic tracking-tighter">
                              R$ {((bestBid.totalPrice || bestBid.amount) / 100).toFixed(2)}
                            </p>
                            {bestBid.breakdown?.serviceFee > 0 && (
                              <p className="text-[9px] font-bold text-blue-200 mt-0.5">
                                (inclui taxa {bestBid.breakdown.serviceFeePercent}%)
                              </p>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={() => setShowDriverTerms(bestBid.id)}
                          disabled={submitting}
                          className="w-full mt-4 py-4 rounded-2xl font-black text-sm uppercase tracking-widest transition-all disabled:opacity-50 flex items-center justify-center gap-2 active:scale-95 bg-green-500 text-white hover:bg-green-600 shadow-lg shadow-green-500/30"
                        >
                          {submitting ? <Loader2 className="animate-spin" size={16} /> :
                           <><CheckCircle2 size={16} /> ACEITAR PROPOSTA</>}
                        </button>
                      </div>
                    )}

                    {/* DEMAIS PROPOSTAS COM BADGES */}
                    {scoredBids.slice(bestBid && freight.status === 'aberto' ? 1 : 0).map((bid, i) => {
                      const badges = getBadges(bid.driver);
                      const score = getScore(bid);
                      const price = (bid.totalPrice || bid.amount);
                      const isFairPrice = price >= suggestedMin && price <= suggestedMax;
                      return (
                      <div key={bid.id || i} className={`p-4 rounded-2xl border transition-all ${
                        i === 0 && freight.status === 'aberto' ? 'bg-blue-50/50 border-blue-100' : 'bg-slate-50 border-slate-100 hover:border-blue-200'
                      }`}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="relative">
                              <div className="w-11 h-11 bg-blue-100 rounded-xl flex items-center justify-center font-black text-blue-600">
                                {bid.driver?.name?.[0] || 'M'}
                              </div>
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <p className="font-bold text-slate-900 text-sm">{bid.driver?.name || 'Motorista'}</p>
                                {favorites.includes(bid.driverId) && <Star size={12} className="text-yellow-500 fill-yellow-500" />}
                                <button 
                                  onClick={(e) => { e.stopPropagation(); handleToggleFavorite(bid.driverId); }}
                                  className="p-1 hover:scale-110 transition-transform"
                                >
                                  <Heart size={12} className={favorites.includes(bid.driverId) ? 'text-red-500 fill-red-500' : 'text-slate-300'} />
                                </button>
                              </div>
                              <div className="flex items-center gap-2 mt-0.5">
                                {bid.driver?.avgRating && (
                                  <span className="text-[9px] font-black text-yellow-600 flex items-center gap-0.5">
                                    <Star size={9} fill="currentColor" /> {bid.driver.avgRating}
                                  </span>
                                )}
                                {bid.driver?.totalFreights > 0 && (
                                  <span className="text-[9px] font-black text-slate-400">{bid.driver.totalFreights} entregas</span>
                                )}
                                <span className="text-[8px] font-black text-slate-300">Score: {score}</span>
                              </div>
                              {badges.length > 0 && (
                                <div className="flex gap-1 mt-1 flex-wrap">
                                  {badges.map(b => (
                                    <span key={b.label} className={`text-[8px] font-black px-1.5 py-0.5 rounded-md border ${b.color}`}>{b.icon} {b.label}</span>
                                  ))}
                                  {isFairPrice && <span className="text-[8px] font-black px-1.5 py-0.5 rounded-md border text-green-600 bg-green-50 border-green-200">💰 Preço Justo</span>}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="text-right">
                              <p className="text-lg font-black text-blue-600 italic">R$ {(price / 100).toFixed(2)}</p>
                              {bid.incentives?.xpEarned > 0 && (
                                <p className="text-[9px] font-black text-green-600 flex items-center gap-0.5 justify-end">
                                  <Zap size={8} fill="currentColor" /> +{bid.incentives.xpEarned} XP
                                </p>
                              )}
                            </div>
                            {freight.status === 'aberto' && (
                              <button
                                onClick={() => setShowDriverTerms(bid.id)}
                                disabled={submitting}
                                className="px-4 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all disabled:opacity-50 active:scale-95 bg-green-500 text-white hover:bg-green-600"
                              >
                                {submitting ? '...' : 'Aceitar'}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );})}
                  </div>
                )}
              </div>
            )}



            {/* CANCELAR FRETE ABERTO — dono pode cancelar antes de aceitar */}
            {isOwner && freight.status === 'aberto' && (
              <div className="mt-6">
                {!showCancelInput ? (
                  <button onClick={() => setShowCancelInput(true)}
                    className="w-full py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all active:scale-95 bg-red-50 text-red-500 border border-red-100 hover:bg-red-100">
                    ✕ Cancelar Frete
                  </button>
                ) : (
                  <div className="bg-red-50 rounded-2xl p-5 border border-red-100 space-y-3" style={{animation: 'fadeIn 0.3s ease-out'}}>
                    <p className="text-[10px] font-black uppercase tracking-widest text-red-400">Motivo do cancelamento</p>
                    <input
                      type="text" value={cancelReason} onChange={e => setCancelReason(e.target.value)}
                      placeholder="Ex: Mudei de ideia, não preciso mais..."
                      className="w-full bg-white border border-red-200 rounded-xl px-4 py-3 text-sm text-slate-700 placeholder-slate-300 outline-none focus:ring-2 focus:ring-red-300"
                    />
                    <div className="flex gap-2">
                      <button onClick={() => handleCancel()} disabled={submitting}
                        className="flex-1 bg-red-500 text-white py-3 rounded-xl font-black text-xs uppercase tracking-widest disabled:opacity-50 active:scale-95">
                        {submitting ? 'Cancelando...' : 'Confirmar Cancelamento'}
                      </button>
                      <button onClick={() => { setShowCancelInput(false); setCancelReason(''); }}
                        className="px-4 py-3 bg-slate-100 text-slate-500 rounded-xl font-bold text-xs hover:bg-slate-200">
                        Voltar
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* CARDS CONTEXTUAIS */}
          <div className="space-y-3">
            {/* INDICADOR DE COMPETIÇÃO (engenharia social) */}
            {freight.status === 'aberto' && (
              <div className="bg-white rounded-[2.5rem] p-6 shadow-xl border border-slate-100">
                <div className="flex items-center gap-2 mb-4">
                  <TrendingDown className="text-green-500" size={18} />
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Nível de Competição</span>
                </div>
                <div className={`text-center p-4 rounded-2xl ${
                  competitionLevel === 'alta' ? 'bg-red-50 border border-red-100' :
                  competitionLevel === 'média' ? 'bg-yellow-50 border border-yellow-100' :
                  'bg-green-50 border border-green-100'
                }`}>
                  <p className={`text-2xl font-black italic uppercase tracking-tighter ${
                    competitionLevel === 'alta' ? 'text-red-600' :
                    competitionLevel === 'média' ? 'text-yellow-600' :
                    'text-green-600'
                  }`}>{competitionLevel}</p>
                  <p className="text-[10px] font-bold text-slate-500 mt-1">
                    {competitionLevel === 'alta' ? '🔥 Muitos motoristas interessados!' :
                     competitionLevel === 'média' ? '🚀 Propostas chegando...' :
                     '🟢 Ideal para proposta — pouca competição'}
                  </p>
                </div>
              </div>
            )}

            {/* ENVIAR PROPOSTA (MOTORISTA) */}
            {isLoggedIn && !isOwner && freight.status === 'aberto' && (
              <div className="bg-white rounded-[2.5rem] p-8 shadow-xl border border-blue-100">
                <h3 className="text-lg font-black italic tracking-tighter uppercase mb-2 flex items-center gap-2">
                  <Wallet className="text-blue-600" /> Sua Proposta
                </h3>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-6">
                  Defina quanto você quer receber
                </p>

                {/* ARENA DO LEILÃO REVERSO */}
                {lowestBidValue ? (
                  <div className="mb-6 space-y-3">
                    <div className={`rounded-2xl p-4 border relative overflow-hidden ${
                      isMyBidLowest ? 'bg-gradient-to-r from-emerald-600 to-green-600 border-green-500' : 'bg-gradient-to-r from-red-600 to-orange-600 border-red-500'
                    }`}>
                      <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full blur-2xl -mr-10 -mt-10"></div>
                      <div className="relative z-10 flex items-center gap-3">
                        <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                          {isMyBidLowest ? <Crown size={20} className="text-yellow-300" /> : <Flame size={20} className="text-yellow-300" />}
                        </div>
                        <div className="text-white">
                          <p className="text-[9px] font-black uppercase tracking-widest text-white/80">
                            {isMyBidLowest ? 'Você está vencendo' : 'Menor lance atual'}
                          </p>
                          <p className="text-2xl font-black italic tracking-tighter">
                            R$ {(lowestBidValue / 100).toFixed(2)}
                          </p>
                        </div>
                      </div>
                      {!isMyBidLowest && (
                        <p className="relative z-10 text-[10px] font-bold text-white/90 mt-3 pt-3 border-t border-white/20">
                          Cubra essa oferta para ter vantagem na escolha do cliente!
                        </p>
                      )}
                    </div>

                    {/* BOTÕES RÁPIDOS DE COBERTURA */}
                    {!isMyBidLowest && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleBidReaisChange(((lowestBidValue * 0.95) / 100).toFixed(2).replace('.', ','))}
                          className="flex-1 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all active:scale-95 flex items-center justify-center gap-1"
                        >
                          <TrendingDown size={14} /> -5% (R$ {((lowestBidValue * 0.95) / 100).toFixed(2)})
                        </button>
                        <button
                          type="button"
                          onClick={() => handleBidReaisChange(((lowestBidValue * 0.90) / 100).toFixed(2).replace('.', ','))}
                          className="flex-1 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all active:scale-95 flex items-center justify-center gap-1"
                        >
                          <TrendingDown size={14} /> -10% (R$ {((lowestBidValue * 0.90) / 100).toFixed(2)})
                        </button>
                      </div>
                    )}
                  </div>
                ) : null}

                <form onSubmit={handleSubmitBid} className="space-y-4">
                  <div>
                    <div className="relative">
                      <span className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 font-black text-lg">R$</span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={bidReais}
                        onChange={e => handleBidReaisChange(e.target.value)}
                        placeholder="0,00"
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-5 pl-14 pr-5 font-black text-2xl text-slate-700 outline-none focus:ring-4 focus:ring-blue-600/10 focus:border-blue-600 transition-all"
                      />
                    </div>
                  </div>

                  {/* Faixa sugerida + referência (Ocultada se já houver disputa) */}
                  {!lowestBidValue && (
                    <>
                      {freight.marketRange ? (
                        <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100 space-y-2 mb-4">
                          <div className="flex items-center justify-between">
                            <p className="text-[10px] font-black text-blue-700 uppercase tracking-widest flex items-center gap-1">
                              <TrendingDown size={12} /> Faixa de Mercado
                            </p>
                            <span className="text-[9px] font-black bg-blue-600 text-white px-2 py-0.5 rounded-full uppercase">Sugerido</span>
                          </div>
                          
                          <div className="flex items-center justify-between gap-2 pt-1">
                            <div className="text-center flex-1">
                              <p className="text-[8px] font-bold text-slate-400 uppercase">Mínimo</p>
                              <p className="text-xs font-black text-slate-600">R$ {(freight.marketRange.min / 100).toFixed(2)}</p>
                            </div>
                            <div className="w-px h-6 bg-blue-200"></div>
                            <div className="text-center flex-1">
                              <p className="text-[8px] font-black text-blue-500 uppercase">Recomendado</p>
                              <p className="text-sm font-black text-blue-700">R$ {(freight.marketRange.recommended / 100).toFixed(2)}</p>
                            </div>
                            <div className="w-px h-6 bg-blue-200"></div>
                            <div className="text-center flex-1">
                              <p className="text-[8px] font-bold text-slate-400 uppercase">Máximo</p>
                              <p className="text-xs font-black text-slate-600">R$ {(freight.marketRange.max / 100).toFixed(2)}</p>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="p-3 bg-amber-50 rounded-xl border border-amber-100 space-y-1 mb-4">
                          <p className="text-[10px] font-black text-amber-700 uppercase tracking-widest flex items-center gap-1">
                            <Flame size={10} /> O cliente sugeriu R$ {(freight.price / 100).toFixed(2)}
                          </p>
                        </div>
                      )}
                    </>
                  )}

                  {/* Alerta inteligente de preço */}
                  {bidAmount && freight.marketRange ? (
                    <div className="transition-all duration-300">
                      {Number(bidAmount) < freight.marketRange.min ? (
                        <div className="p-3 bg-red-50 rounded-xl border border-red-100 mb-4">
                          <p className="text-[10px] font-black text-red-600 flex items-center gap-1">⚠️ Preço abaixo do mercado</p>
                          <p className="text-[9px] font-bold text-red-500 mt-0.5">Lances muito baixos podem ser recusados por segurança.</p>
                        </div>
                      ) : Number(bidAmount) > freight.marketRange.max ? (
                        <div className="p-3 bg-amber-50 rounded-xl border border-amber-100 mb-4">
                          <p className="text-[10px] font-black text-amber-700 uppercase tracking-widest flex items-center gap-1">📊 Preço acima da média</p>
                          <p className="text-[9px] font-bold text-amber-600 mt-0.5">Justifique seu valor no chat se for escolhido.</p>
                        </div>
                      ) : (
                        <div className="p-3 bg-green-50 rounded-xl border border-green-100 mb-4">
                          <p className="text-[10px] font-black text-green-600 flex items-center gap-1">✅ Preço justo — boa chance!</p>
                        </div>
                      )}
                    </div>
                  ) : bidAmount && (
                    <div className="p-3 bg-blue-50 rounded-xl border border-blue-100 mb-4">
                       <p className="text-[10px] font-black text-blue-600 flex items-center gap-1">Proposta de R$ {(Number(bidAmount)/100).toFixed(2)}</p>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting || !bidAmount}
                    className="w-full bg-blue-600 text-white py-4 rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-blue-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {submitting ? <Loader2 className="animate-spin" size={16} /> : <><ArrowRight size={16} /> Enviar Proposta</>}
                  </button>
                </form>
              </div>
            )}

            {/* FRETE URGENTE JÁ ACEITO */}
            {isUrgent && freight.status !== 'aberto' && !isOwner && freight.delivery?.driverId !== currentUser?.id && (
              <div className="bg-orange-50 rounded-[2.5rem] p-8 border border-orange-200 text-center shadow-lg">
                <AlertCircle className="text-orange-500 mx-auto mb-4" size={48} />
                <h3 className="text-lg font-black uppercase tracking-tighter text-orange-600 italic">
                  Frete Urgente Encerrado
                </h3>
                <p className="text-sm font-bold text-orange-500 mt-2">
                  Este frete urgente já foi aceito por outro motorista. 🚀
                </p>
                <button onClick={() => navigate('/buscar')} className="mt-6 text-[10px] font-black text-orange-600 uppercase tracking-widest hover:underline">
                  Ver outros fretes
                </button>
              </div>
            )}

            {/* CTA LOGIN */}
            {!isLoggedIn && (
              <div className="bg-blue-600 text-white rounded-[2.5rem] p-8 shadow-xl text-center">
                <h3 className="text-lg font-black italic uppercase mb-3">Quer participar do leilão?</h3>
                <p className="text-blue-100 text-xs font-medium mb-6">Faça login para enviar sua proposta.</p>
                <Link to="/login" className="bg-white text-blue-600 px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-blue-50 transition-all inline-block">
                  Entrar Agora
                </Link>
              </div>
            )}

            {/* CLIENTE — agora dentro do expandível, removido daqui */}

            {/* PAINEL DE ENTREGA EM ANDAMENTO (aceito / buscando / em_transito) */}
            {(freight.status === 'aceito' || freight.status === 'buscando' || freight.status === 'em_transito') && (
              <div className="bg-[#0F172A] rounded-[3rem] p-5 border border-blue-600/20 shadow-2xl relative overflow-hidden mb-8">
                {/* Efeito de fundo tecnológico */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/5 rounded-full blur-3xl -mr-32 -mt-32 animate-pulse"></div>
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-indigo-600/5 rounded-full blur-3xl -ml-24 -mb-24"></div>

                {/* PERFIL DA PESSOA (CLIENTE OU MOTORISTA) */}
                <div className="relative z-10 mb-4">
                  <div className="flex items-center gap-3">
                    {(() => {
                      const otherPerson = isOwner ? freight.delivery?.driver : freight.client;
                      if (!otherPerson) return null;
                      return (
                        <>
                          <div className="relative">
                            {otherPerson.photoUrl ? (
                              <img 
                                src={otherPerson.photoUrl} 
                                alt="Foto de perfil" 
                                className="w-12 h-12 rounded-full object-cover border-2 border-white/20"
                              />
                            ) : (
                              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center font-black text-lg text-white border-2 border-white/20">
                                {otherPerson.name?.[0]?.toUpperCase() || 'U'}
                              </div>
                            )}
                            <div className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-green-500 border-2 border-[#0F172A]"></div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-black text-white leading-none truncate">
                              {otherPerson.name}
                            </p>
                            <div className="flex items-center gap-1 mt-1">
                              {otherPerson.avgRating && (
                                <span className="text-[9px] font-black text-yellow-400 flex items-center gap-0.5">
                                  <Star size={8} fill="currentColor" /> {otherPerson.avgRating.toFixed(1)}
                                </span>
                              )}
                              <span className="text-[8px] font-black text-blue-300 uppercase tracking-widest">
                                {isOwner ? 'Motorista' : 'Cliente'}
                              </span>
                            </div>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                </div>

                {/* STATUS DA OPERAÇÃO */}
                <div className="relative z-10 mb-3">
                  <div className="flex items-center gap-1">
                    {[
                      { key: 'aceito', label: 'Aceito', icon: '✅' },
                      { key: 'buscando', label: 'Buscando', icon: '🚗' },
                      { key: 'em_transito', label: 'Trânsito', icon: '🚚' },
                      { key: 'entregue', label: 'Entregue', icon: '📦' },
                    ].map((step, i, arr) => {
                      const steps = arr.map(s => s.key);
                      const currentIdx = steps.indexOf(freight.delivery?.status || freight.status);
                      const stepIdx = steps.indexOf(step.key);
                      const isDone = stepIdx <= currentIdx;
                      const isCurrent = stepIdx === currentIdx;
                      return (
                        <div key={step.key} className="flex items-center gap-0.5 flex-1">
                          <div className={`flex flex-col items-center ${isCurrent ? 'scale-100' : ''} transition-transform`}>
                            <div className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${isDone ? 'bg-white text-blue-600' : 'bg-white/20 text-white/50'} ${isCurrent ? 'ring-1 ring-white/30 animate-pulse' : ''}`}>
                              {step.icon}
                            </div>
                            <span className={`text-[6px] font-black mt-0.5 uppercase tracking-wider ${isDone ? 'text-white' : 'text-white/40'}`}>{step.label}</span>
                          </div>
                          {i < arr.length - 1 && (
                            <div className={`flex-1 h-0.5 rounded-full ${isDone && stepIdx < currentIdx ? 'bg-white' : 'bg-white/20'}`}></div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 🚨 BOTÃO DE EMERGÊNCIA — durante entrega ativa */}
                <div className="mb-2">
                  <button
                    onClick={() => {
                      if (confirm('Isso irá ligar para o 190 (Polícia). Deseja continuar?')) {
                        window.open('tel:190', '_self');
                        toast.error('🚨 Emergência registrada no sistema');
                      }
                    }}
                    className="w-full flex items-center justify-center gap-1 bg-red-500/10 text-red-300 py-1.5 rounded-lg font-black text-[8px] uppercase tracking-widest hover:bg-red-500/20 transition-all border border-red-500/20"
                  >
                    <Phone size={10} /> 🚨 Emergência
                  </button>
                </div>

                {/* MOTORISTA: BOTÕES DE AÇÃO PARA AVANÇAR STATUS */}
                {freight.delivery?.driverId === currentUser?.id && (
                  <div className="space-y-3 mb-3">
                    {/* ACEITO → BUSCANDO (livre, sem PIN) */}
                    {freight.delivery?.status === 'aceito' && (
                      <button onClick={() => handleUpdateStatus('buscando')} disabled={submitting}
                        className="w-full bg-white text-blue-600 py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-blue-50 transition-all disabled:opacity-50 flex items-center justify-center gap-2 active:scale-95 shadow-lg">
                        {submitting ? <Loader2 className="animate-spin" size={14}/> : <>🚗 ESTOU A CAMINHO</>}
                      </button>
                    )}

                    {/* BUSCANDO → EM_TRANSITO (exige PIN de coleta) */}
                    {freight.delivery?.status === 'buscando' && (
                      <div className="bg-white/10 rounded-xl p-3 border border-white/20 space-y-2">
                        <p className="text-[9px] font-black uppercase tracking-widest text-blue-200">🔐 Código de Coleta</p>
                        <p className="text-[10px] text-blue-100">Peça o código ao cliente</p>
                        {/* 📸 FOTO DA CARGA NA COLETA */}
                        <button onClick={() => handleCargoPhoto('before')} disabled={cargoPhotoUploading}
                          className="w-full flex items-center justify-center gap-1.5 bg-white/10 text-blue-200 py-2 rounded-lg font-bold text-[9px] uppercase tracking-widest hover:bg-white/20 transition-all border border-white/10 disabled:opacity-50">
                          {cargoPhotoUploading ? <Loader2 className="animate-spin" size={12} /> : <><Camera size={12} /> Adicionar fotos</>}
                        </button>
                        <div className="flex items-center gap-1.5 bg-green-500/20 text-green-300 px-2 py-1.5 rounded-lg text-[9px] font-bold">
                          <CheckCircle2 size={10} /> {(Array.isArray(freight.photoBeforeList) ? freight.photoBeforeList.length : (freight.photoBefore ? 1 : 0))} foto(s) ANTES
                        </div>
                        {getPhotoList(freight.photoBeforeList, freight.photoBefore).length > 0 && (
                          <div className="flex gap-1 overflow-x-auto pb-1">
                            {getPhotoList(freight.photoBeforeList, freight.photoBefore).slice(0, 6).map((url, idx) => (
                              <img key={`before-${idx}`} src={url} alt="Foto antes" className="w-12 h-12 rounded-md object-cover border border-white/20 flex-shrink-0" />
                            ))}
                          </div>
                        )}
                        <div className="flex gap-2">
                          <input
                            type="text" inputMode="numeric" maxLength={4}
                            value={pinInput} onChange={e => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                            placeholder="0000"
                            className="flex-1 bg-white text-blue-600 text-center text-xl font-black py-4 px-6 rounded-xl tracking-[0.4em] outline-none w-full"
                          />
                          <button 
                            onClick={() => handleUpdateStatus('em_transito', pinInput)} 
                            disabled={submitting || pinInput.length !== 4}
                            className="px-5 bg-green-500 text-white rounded-xl font-black text-[10px] uppercase tracking-widest disabled:opacity-30 active:scale-95 transition-all flex-shrink-0">
                            {submitting ? <Loader2 className="animate-spin" size={16}/> : '✓'}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* EM_TRANSITO → ENTREGUE (exige PIN de entrega) */}
                    {freight.delivery?.status === 'em_transito' && (
                      <div className="bg-white/10 rounded-xl p-3 border border-white/20 space-y-2">
                        <p className="text-[9px] font-black uppercase tracking-widest text-green-200">🔐 Código de Entrega</p>
                        <p className="text-[10px] text-green-100">Peça o código ao cliente</p>
                        {/* 📸 FOTO DA CARGA NA ENTREGA */}
                        <button onClick={() => handleCargoPhoto('after')} disabled={cargoPhotoUploading}
                          className="w-full flex items-center justify-center gap-1.5 bg-white/10 text-green-200 py-2 rounded-lg font-bold text-[9px] uppercase tracking-widest hover:bg-white/20 transition-all border border-white/10 disabled:opacity-50">
                          {cargoPhotoUploading ? <Loader2 className="animate-spin" size={12} /> : <><Camera size={12} /> Adicionar fotos</>}
                        </button>
                        <div className="flex items-center gap-1.5 bg-green-500/20 text-green-300 px-2 py-1.5 rounded-lg text-[9px] font-bold">
                          <CheckCircle2 size={10} /> {(Array.isArray(freight.photoAfterList) ? freight.photoAfterList.length : (freight.photoAfter ? 1 : 0))} foto(s) DEPOIS
                        </div>
                        {getPhotoList(freight.photoAfterList, freight.photoAfter).length > 0 && (
                          <div className="flex gap-1 overflow-x-auto pb-1">
                            {getPhotoList(freight.photoAfterList, freight.photoAfter).slice(0, 6).map((url, idx) => (
                              <img key={`after-${idx}`} src={url} alt="Foto depois" className="w-12 h-12 rounded-md object-cover border border-white/20 flex-shrink-0" />
                            ))}
                          </div>
                        )}
                        <div className="flex gap-2">
                          <input
                            type="text" inputMode="numeric" maxLength={4}
                            value={pinInput} onChange={e => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                            placeholder="0000"
                            className="flex-1 bg-white text-green-600 text-center text-xl font-black py-4 px-6 rounded-xl tracking-[0.4em] outline-none w-full"
                          />
                          <button 
                            onClick={() => handleUpdateStatus('entregue', pinInput)} 
                            disabled={submitting || pinInput.length !== 4}
                            className="px-5 bg-green-500 text-white rounded-xl font-black text-[10px] uppercase tracking-widest disabled:opacity-30 active:scale-95 transition-all flex-shrink-0">
                            {submitting ? <Loader2 className="animate-spin" size={16}/> : '✓'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}



                {/* AÇÕES DO CLIENTE/MOTORISTA */}
                <div className="space-y-3">
                  <div className="flex gap-3 justify-center flex-wrap">
                    <button onClick={() => document.getElementById('mapa-section')?.scrollIntoView({ behavior: 'smooth' })}
                      className="bg-white text-blue-600 px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-blue-50 transition-all inline-flex items-center gap-2 active:scale-95">
                      📍 Mapa
                    </button>
                    <button onClick={() => { setShowChat(!showChat); }}
                      className={`${showChat ? 'bg-white text-blue-600' : 'bg-white/20 text-white border border-white/20'} px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-white/30 transition-all inline-flex items-center gap-2 active:scale-95`}>
                      💬 {showChat ? 'Fechar Chat' : 'Chat'}
                    </button>
                    <button onClick={() => handleCancel()}
                      className="bg-red-500/20 text-red-200 px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-red-500/40 transition-all inline-flex items-center gap-2 active:scale-95 border border-red-400/20">
                      ✕ {showCancelInput ? 'Confirmar' : 'Cancelar'}
                    </button>
                  </div>
                  {showCancelInput && (
                    <div className="bg-red-500/10 rounded-2xl p-4 border border-red-400/20 space-y-3" style={{animation: 'fadeIn 0.3s ease-out'}}>
                      <p className="text-[10px] font-black uppercase tracking-widest text-red-200">Motivo do cancelamento</p>
                      <input
                        type="text"
                        value={cancelReason}
                        onChange={e => setCancelReason(e.target.value)}
                        placeholder="Ex: Mudei de ideia, encontrei outro motorista..."
                        className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-sm text-white placeholder-white/40 outline-none focus:ring-2 focus:ring-red-400/50"
                      />
                      <div className="flex gap-2">
                        <button onClick={() => handleCancel()} disabled={submitting}
                          className="flex-1 bg-red-500 text-white py-3 rounded-xl font-black text-xs uppercase tracking-widest disabled:opacity-50 active:scale-95">
                          {submitting ? 'Cancelando...' : 'Confirmar Cancelamento'}
                        </button>
                        <button onClick={() => { setShowCancelInput(false); setCancelReason(''); }}
                          className="px-4 py-3 bg-white/10 text-white rounded-xl font-bold text-xs hover:bg-white/20">
                          Voltar
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 💬 CHAT INLINE */}
            {showChat && (freight.status === 'aceito' || freight.status === 'buscando' || freight.status === 'em_transito') && (
              <div className="bg-white rounded-[2.5rem] shadow-xl border border-slate-100 overflow-hidden" style={{animation: 'fadeIn 0.3s ease-out'}}>
                <div className="bg-[#0F172A] text-white px-6 py-4 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-black italic uppercase tracking-tighter flex items-center gap-2"><MessageSquare size={14} /> Chat do Frete</h3>
                    <p className="text-[9px] text-blue-400 font-bold uppercase tracking-widest mt-0.5">Mensagens em tempo real</p>
                  </div>
                  <button onClick={() => setShowChat(false)} className="text-white/50 hover:text-white text-xs font-black px-2 py-1 rounded hover:bg-white/10">✕</button>
                </div>
                <div className="h-64 overflow-y-auto px-5 py-4 space-y-3 bg-slate-50">
                  {chatMessages.length === 0 ? (
                    <div className="text-center py-10">
                      <MessageSquare size={32} className="text-slate-200 mx-auto mb-2" />
                      <p className="text-slate-400 text-xs font-bold">Inicie a conversa</p>
                    </div>
                  ) : (
                    chatMessages.map((msg, i) => {
                      const isMine = msg.senderId === currentUser?.id;
                      return (
                        <div key={msg.id || i} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm ${isMine ? 'bg-blue-600 text-white rounded-br-md' : 'bg-white text-slate-800 border border-slate-200 rounded-bl-md shadow-sm'}`}>
                            {!isMine && msg.sender?.name && (
                              <p className="text-[9px] font-black text-blue-500 uppercase tracking-widest mb-0.5">{msg.sender.name}</p>
                            )}
                            <p className="font-medium">{msg.text}</p>
                            <p className={`text-[8px] mt-1 ${isMine ? 'text-blue-200' : 'text-slate-400'}`}>
                              {new Date(msg.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={chatEndRef} />
                </div>
                <form onSubmit={sendChat} className="flex gap-2 p-4 border-t border-slate-100 bg-white">
                  <input ref={chatInputRef} type="text" value={chatText} onChange={e => setChatText(e.target.value)}
                    placeholder="Digite sua mensagem..." disabled={chatSending}
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 transition-all" />
                  <button type="submit" disabled={chatSending || !chatText.trim()}
                    className="bg-blue-600 text-white px-5 py-3 rounded-xl font-black hover:bg-blue-700 transition-all active:scale-95 disabled:opacity-50">
                    {chatSending ? <Loader2 className="animate-spin" size={16} /> : <Send size={16} />}
                  </button>
                </form>
              </div>
            )}

            {/* 📋 MODAL TERMO DE ACEITE */}
            {showDriverTerms && (
              <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" style={{animation: 'fadeIn 0.2s ease-out'}}>
                <div className="bg-white rounded-[2.5rem] p-7 max-w-md w-full shadow-2xl">
                  <div className="text-center mb-5">
                    <div className="text-4xl mb-2">🛡️</div>
                    <h3 className="text-lg font-black italic uppercase tracking-tighter text-slate-900">Confirmar Aceite</h3>
                  </div>

                  <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3 mb-5 text-xs text-slate-600 font-medium leading-relaxed">
                    <p>• O <strong>motorista</strong> é um prestador independente e assume <strong>responsabilidade pela carga</strong> durante o transporte.</p>
                    <p>• O <strong>TRAZZ</strong> atua como <strong>intermediário</strong> e não se responsabiliza por danos ou prejuízos entre as partes.</p>
                  </div>

                  <label className="flex items-center gap-3 mb-5 cursor-pointer">
                    <input type="checkbox" checked={driverTermsAccepted} onChange={(e) => setDriverTermsAccepted(e.target.checked)}
                      className="w-5 h-5 rounded border-2 border-slate-300 text-blue-600 focus:ring-blue-500 shrink-0" />
                    <span className="text-xs font-bold text-slate-700">Li e concordo com os termos</span>
                  </label>

                  <div className="flex gap-3">
                    <button onClick={() => { setShowDriverTerms(null); setDriverTermsAccepted(false); }}
                      className="flex-1 py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest bg-slate-100 text-slate-500 hover:bg-slate-200 transition-all active:scale-95">Voltar</button>
                    <button onClick={() => handleAcceptBid(showDriverTerms)} disabled={!driverTermsAccepted || submitting}
                      className="flex-1 py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest bg-green-500 text-white hover:bg-green-600 transition-all active:scale-95 disabled:opacity-30 flex items-center justify-center gap-2">
                      {submitting ? <Loader2 className="animate-spin" size={14} /> : <><CheckCircle2 size={14} /> Confirmar</>}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* FRETE CANCELADO */}
            {freight.status === 'cancelado' && (
              <div className="bg-white rounded-[2.5rem] p-8 shadow-xl border border-red-100 text-center">
                <div className="text-5xl mb-4">❌</div>
                <h3 className="text-xl font-black italic uppercase mb-2 text-red-600">Frete Cancelado</h3>
                <p className="text-slate-400 text-sm mb-6">Este frete foi cancelado</p>
                <button onClick={() => navigate('/dashboard')}
                  className="bg-slate-900 text-white px-8 py-4 rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-slate-800 transition-all">
                  Voltar ao Painel
                </button>
              </div>
            )}

            {/* 💳 PAINEL DE PAGAMENTO — FLUXO COMPLETO */}
            {(freight.status === 'aceito' || freight.status === 'buscando' || freight.status === 'em_transito' || freight.status === 'entregue') && (
              <>
                {/* STATUS: PENDENTE — Cliente escolhe como pagar */}
                {freight.paymentStatus === 'pendente' && isOwner && (
                  <div className="bg-white rounded-[2.5rem] shadow-xl border border-green-100 overflow-hidden" style={{animation: 'fadeIn 0.3s ease-out'}}>
                    <div className="bg-gradient-to-r from-green-600 to-emerald-600 text-white px-3 py-2">
                      <div className="flex items-center gap-2">
                        <Wallet size={14} />
                        <div>
                          <h3 className="font-black text-[10px] uppercase tracking-widest">Hora de Pagar</h3>
                          <p className="text-green-200 text-[7px] font-bold">Escolha como pagar</p>
                        </div>
                      </div>
                    </div>
                    <div className="p-3 space-y-2">
                      <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100 flex items-center justify-between">
                        <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Valor Total</span>
                        <span className="text-base font-black text-slate-900">R$ {(freight.price / 100).toFixed(2)}</span>
                      </div>

                      <div className="space-y-1.5">
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Forma de pagamento</p>
                        
                        {ALLOW_MANUAL_PAYMENT_CONFIRMATION && (
                          <button onClick={() => setPaymentMethod(paymentMethod === 'pix_manual' ? null : 'pix_manual')}
                            className={`w-full flex items-center gap-2 p-2.5 rounded-lg border-2 transition-all ${paymentMethod === 'pix_manual' ? 'border-green-500 bg-green-50' : 'border-slate-200 hover:border-green-300'}`}>
                            <div className="w-6 h-6 bg-green-100 rounded-md flex items-center justify-center">
                              <Banknote size={12} className="text-green-600" />
                            </div>
                            <div className="text-left flex-1">
                              <p className="font-black text-[10px] text-slate-900">PIX Manual</p>
                              <p className="text-[8px] text-slate-500 font-bold">Cliente paga fora e confirma no app</p>
                            </div>
                            {paymentMethod === 'pix_manual' && <CheckCircle2 size={12} className="text-green-500" />}
                          </button>
                        )}

                        <button onClick={() => setPaymentMethod(paymentMethod === 'mp_pix' ? null : 'mp_pix')}
                          className={`w-full flex items-center gap-2 p-2.5 rounded-lg border-2 transition-all ${paymentMethod === 'mp_pix' ? 'border-cyan-500 bg-cyan-50' : 'border-slate-200 hover:border-cyan-300'}`}>
                          <div className="w-6 h-6 bg-cyan-100 rounded-md flex items-center justify-center">
                            <Wallet size={12} className="text-cyan-700" />
                          </div>
                          <div className="text-left flex-1">
                            <p className="font-black text-[10px] text-slate-900">PIX Mercado Pago</p>
                          </div>
                          {paymentMethod === 'mp_pix' && <CheckCircle2 size={12} className="text-cyan-600" />}
                        </button>

                        <button onClick={() => setPaymentMethod(paymentMethod === 'mp_credit' ? null : 'mp_credit')}
                          className={`w-full flex items-center gap-2 p-2.5 rounded-lg border-2 transition-all ${paymentMethod === 'mp_credit' ? 'border-blue-500 bg-blue-50' : 'border-slate-200 hover:border-blue-300'}`}>
                          <div className="w-6 h-6 bg-blue-100 rounded-md flex items-center justify-center">
                            <CreditCard size={12} className="text-blue-600" />
                          </div>
                          <div className="text-left flex-1">
                            <p className="font-black text-[10px] text-slate-900">Cartão de Crédito</p>
                          </div>
                          {paymentMethod === 'mp_credit' && <CheckCircle2 size={12} className="text-blue-500" />}
                        </button>

                        <button onClick={() => setPaymentMethod(paymentMethod === 'mp_debit' ? null : 'mp_debit')}
                          className={`w-full flex items-center gap-2 p-2.5 rounded-lg border-2 transition-all ${paymentMethod === 'mp_debit' ? 'border-indigo-500 bg-indigo-50' : 'border-slate-200 hover:border-indigo-300'}`}>
                          <div className="w-6 h-6 bg-indigo-100 rounded-md flex items-center justify-center">
                            <CreditCard size={12} className="text-indigo-600" />
                          </div>
                          <div className="text-left flex-1">
                            <p className="font-black text-[10px] text-slate-900">Cartão de Débito</p>
                          </div>
                          {paymentMethod === 'mp_debit' && <CheckCircle2 size={12} className="text-indigo-500" />}
                        </button>
                      </div>

                      {/* PIX manual: Chat + Confirmar envio */}
                      {ALLOW_MANUAL_PAYMENT_CONFIRMATION && paymentMethod === 'pix_manual' && (
                        <div className="bg-green-50 rounded-lg p-2.5 border border-green-100 space-y-1.5" style={{animation: 'fadeIn 0.3s ease-out'}}>
                          <p className="text-[9px] font-bold text-green-800">💡 Pague via PIX:</p>
                          <div className="flex gap-1.5">
                            <button onClick={() => { setShowChat(true); }}
                              className="flex-1 bg-white text-green-600 py-1.5 rounded-md font-black text-[9px] uppercase tracking-widest border border-green-200 hover:bg-green-100 transition-all active:scale-95 flex items-center justify-center gap-1">
                              <MessageSquare size={10} /> Chat
                            </button>
                            <button
                              onClick={async () => {
                                try {
                                  setPaymentLoading(true);
                                  await PaymentService.confirmSent(freight.id);
                                  toast.success('Pagamento marcado como enviado!');
                                  const data = await FreightService.getById(id);
                                  setFreight(data);
                                } catch (err) {
                                  toast.error(err.response?.data?.error || 'Erro');
                                } finally {
                                  setPaymentLoading(false);
                                }
                              }}
                              disabled={paymentLoading}
                              className="flex-1 bg-green-600 text-white py-1.5 rounded-md font-black text-[9px] uppercase tracking-widest hover:bg-green-700 transition-all active:scale-95 flex items-center justify-center gap-1 disabled:opacity-50">
                              {paymentLoading ? <Loader2 className="animate-spin" size={10} /> : <>✅ Já Paguei</>}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Mercado Pago por tipo */}
                      {(paymentMethod === 'mp_pix' || paymentMethod === 'mp_credit' || paymentMethod === 'mp_debit') && (
                        <div className="bg-blue-50 rounded-lg p-2.5 border border-blue-100 space-y-1.5" style={{animation: 'fadeIn 0.3s ease-out'}}>
                          <p className="text-[9px] font-bold text-blue-800">
                            {paymentMethod === 'mp_pix' && 'Checkout PIX no Mercado Pago'}
                            {paymentMethod === 'mp_credit' && 'Checkout Cartão de Crédito no Mercado Pago'}
                            {paymentMethod === 'mp_debit' && 'Checkout Cartão de Débito no Mercado Pago'}
                          </p>
                          <button
                            onClick={handleMercadoPagoCheckout}
                            disabled={paymentLoading}
                            className="w-full bg-blue-600 text-white py-2 rounded-md font-black text-[9px] uppercase tracking-widest hover:bg-blue-700 transition-all active:scale-95 flex items-center justify-center gap-1 disabled:opacity-50">
                            {paymentLoading ? <Loader2 className="animate-spin" size={10} /> : <><ExternalLink size={10} /> Abrir checkout MP</>}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* STATUS: PENDENTE — Motorista vê aviso */}
                {freight.paymentStatus === 'pendente' && !isOwner && freight.delivery?.driverId === currentUser?.id && (
                  <div className="bg-amber-50 rounded-[2.5rem] p-3 shadow-xl border border-amber-200">
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <Clock size={12} className="text-amber-600" />
                      <h3 className="font-black text-[10px] uppercase tracking-widest text-amber-700">Aguardando Pagamento</h3>
                    </div>
                    <p className="text-[9px] text-amber-600 font-bold">O cliente ainda não pagou.</p>
                    <div className="mt-2 bg-white rounded-md p-2 border border-amber-100">
                      <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Valor a receber</p>
                      <p className="text-base font-black text-slate-900">R$ {(freight.price / 100).toFixed(2)}</p>
                    </div>
                  </div>
                )}

                {/* STATUS: AGUARDANDO CONFIRMAÇÃO — Cliente esperando motorista */}
                {freight.paymentStatus === 'aguardando_confirmacao' && isOwner && (
                  <div className="bg-blue-50 rounded-[2.5rem] p-3 shadow-xl border border-blue-200" style={{animation: 'fadeIn 0.3s ease-out'}}>
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
                        <Loader2 size={12} className="text-blue-600 animate-spin" />
                      </div>
                      <div>
                        <h3 className="font-black text-[10px] uppercase tracking-widest text-blue-700">Pagamento Enviado</h3>
                        <p className="text-[7px] text-blue-500 font-bold uppercase tracking-widest">Aguardando confirmação</p>
                      </div>
                    </div>
                    <p className="text-[9px] text-blue-600 font-bold">O motorista precisa confirmar.</p>
                  </div>
                )}

                {/* STATUS: AGUARDANDO CONFIRMAÇÃO — Motorista confirma recebimento */}
                {freight.paymentStatus === 'aguardando_confirmacao' && !isOwner && freight.delivery?.driverId === currentUser?.id && (
                  <div className="bg-amber-50 rounded-[2.5rem] p-3 shadow-xl border border-amber-200" style={{animation: 'fadeIn 0.3s ease-out'}}>
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <div className="w-6 h-6 bg-amber-200 rounded-full flex items-center justify-center text-sm">💰</div>
                      <div>
                        <h3 className="font-black text-[10px] uppercase tracking-widest text-amber-700">Cliente Enviou Pagamento</h3>
                        <p className="text-[7px] text-amber-500 font-bold uppercase tracking-widest">Verifique e confirme</p>
                      </div>
                    </div>
                    <p className="text-[9px] text-amber-600 font-bold mb-1.5">O cliente pagou R$ {(freight.price / 100).toFixed(2)}.</p>
                    <div className="flex gap-1.5">
                      <button onClick={() => setShowChat(true)}
                        className="flex-1 bg-white text-amber-600 py-2 rounded-md font-black text-[9px] uppercase tracking-widest border border-amber-200 hover:bg-amber-100 transition-all active:scale-95 flex items-center justify-center gap-1">
                        <MessageSquare size={10} /> Chat
                      </button>
                      <button
                        onClick={async () => {
                          try {
                            setPaymentLoading(true);
                            await PaymentService.confirmReceived(freight.id);
                            toast.success('Pagamento confirmado!');
                            const data = await FreightService.getById(id);
                            setFreight(data);
                          } catch (err) {
                            toast.error(err.response?.data?.error || 'Erro');
                          } finally {
                            setPaymentLoading(false);
                          }
                        }}
                        disabled={paymentLoading}
                        className="flex-1 bg-green-600 text-white py-2 rounded-md font-black text-[9px] uppercase tracking-widest hover:bg-green-700 transition-all active:scale-95 flex items-center justify-center gap-1 disabled:opacity-50">
                        {paymentLoading ? <Loader2 className="animate-spin" size={10} /> : <>✅ Confirmo</>}
                      </button>
                    </div>
                  </div>
                )}

                {/* STATUS: PAGO ✅ */}
                {freight.paymentStatus === 'pago' && (
                  <div className="bg-green-50 rounded-[2.5rem] p-3 shadow-xl border border-green-200 text-center">
                    <CheckCircle2 size={20} className="text-green-500 mx-auto mb-1" />
                    <h3 className="text-[10px] font-black italic uppercase text-green-700">Pagamento Confirmado</h3>
                    <p className="text-[8px] text-green-500 font-bold uppercase tracking-widest mt-0.5">R$ {(freight.price / 100).toFixed(2)}</p>
                  </div>
                )}
              </>
            )}

            {/* 🧾 RECIBO TRANSPARENTE — visível após entrega */}
            {(getPhotoList(freight.photoBeforeList, freight.photoBefore).length > 0 || getPhotoList(freight.photoAfterList, freight.photoAfter).length > 0) && (
              <div className="bg-white rounded-[2.5rem] p-4 shadow-xl border border-slate-100">
                <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">Comprovantes da Entrega</h3>

                {getPhotoList(freight.photoBeforeList, freight.photoBefore).length > 0 && (
                  <div className="mb-3">
                    <p className="text-[9px] font-black text-blue-600 uppercase tracking-widest mb-1.5">Coleta (Antes)</p>
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {getPhotoList(freight.photoBeforeList, freight.photoBefore).map((url, idx) => (
                        <img
                          key={`proof-before-${idx}`}
                          src={url}
                          alt={`Coleta ${idx + 1}`}
                          className="w-16 h-16 rounded-lg object-cover border border-blue-100 flex-shrink-0"
                        />
                      ))}
                    </div>
                  </div>
                )}

                {getPhotoList(freight.photoAfterList, freight.photoAfter).length > 0 && (
                  <div>
                    <p className="text-[9px] font-black text-emerald-600 uppercase tracking-widest mb-1.5">Entrega (Depois)</p>
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {getPhotoList(freight.photoAfterList, freight.photoAfter).map((url, idx) => (
                        <img
                          key={`proof-after-${idx}`}
                          src={url}
                          alt={`Entrega ${idx + 1}`}
                          className="w-16 h-16 rounded-lg object-cover border border-emerald-100 flex-shrink-0"
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {freight.status === 'entregue' && (() => {
              const acceptedBid = bids.find(b => b.status === 'aceito') || bestBid;
              const bidValue = acceptedBid?.amount || acceptedBid?.totalPrice || freight.price;
              const driverCommission = Math.ceil(bidValue * DRIVER_COMMISSION);
              const clientFee = Math.ceil(bidValue * PLATFORM_FEE);
              const driverReceives = bidValue - driverCommission;
              const clientPays = bidValue + clientFee;
              const isDriver = freight.delivery?.driverId === currentUser?.id;
              const deliveryDate = freight.delivery?.updatedAt || freight.updatedAt;

              return (
                <div className="bg-white rounded-[2.5rem] p-6 shadow-xl border border-slate-200 relative overflow-hidden">
                  {/* Header do recibo */}
                  <div className="flex items-center justify-between mb-5">
                    <div>
                      <h3 className="text-lg font-black italic uppercase tracking-tighter text-slate-900 flex items-center gap-2">
                        🧾 Resumo da Transação
                      </h3>
                      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Transparência total — sem surpresas</p>
                    </div>
                    <div className="bg-green-50 border border-green-200 rounded-xl px-3 py-1.5">
                      <p className="text-[9px] font-black text-green-600 uppercase tracking-widest">✅ Concluído</p>
                    </div>
                  </div>

                  {/* Info da entrega */}
                  <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 mb-4 space-y-2">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                      <p className="text-xs font-bold text-slate-700 truncate flex-1">{freight.fromAddress}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-green-500"></div>
                      <p className="text-xs font-bold text-slate-700 truncate flex-1">{freight.toAddress}</p>
                    </div>
                    <div className="flex items-center gap-3 pt-1 border-t border-slate-200 mt-2 flex-wrap">
                      <span className="text-[9px] font-black text-slate-400 uppercase">📦 {freight.itemType}</span>
                      <span className="text-[9px] font-black text-slate-400 uppercase">🚛 {freight.vehicleType?.replace('_',' ')}</span>
                      {deliveryDate && <span className="text-[9px] font-black text-slate-400 uppercase">📅 {new Date(deliveryDate).toLocaleDateString('pt-BR')}</span>}
                    </div>
                  </div>

                  {/* BREAKDOWN FINANCEIRO */}
                  <div className="space-y-0 rounded-2xl border border-slate-200 overflow-hidden">
                    {/* VERSÃO CLIENTE */}
                    {isOwner && (
                      <>
                        <div className="flex justify-between items-center px-4 py-3 bg-white">
                          <span className="text-xs font-bold text-slate-600">Lance do motorista</span>
                          <span className="text-sm font-black text-slate-900">R$ {(bidValue / 100).toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between items-center px-4 py-3 bg-slate-50 border-t border-slate-100">
                          <span className="text-xs font-bold text-slate-500">Taxa de servico ({PLATFORM_FEE_PERCENT}%)</span>
                          <span className="text-sm font-bold text-slate-500">+ R$ {(clientFee / 100).toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between items-center px-4 py-4 bg-blue-50 border-t-2 border-blue-200">
                          <span className="text-xs font-black text-blue-700 uppercase">Você pagou</span>
                          <span className="text-xl font-black text-blue-700">R$ {(clientPays / 100).toFixed(2)}</span>
                        </div>
                      </>
                    )}

                    {/* VERSÃO MOTORISTA */}
                    {isDriver && (
                      <>
                        <div className="flex justify-between items-center px-4 py-3 bg-white">
                          <span className="text-xs font-bold text-slate-600">Seu lance</span>
                          <span className="text-sm font-black text-slate-900">R$ {(bidValue / 100).toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between items-center px-4 py-3 bg-slate-50 border-t border-slate-100">
                          <span className="text-xs font-bold text-slate-500">Comissao da plataforma ({DRIVER_COMMISSION_PERCENT}%)</span>
                          <span className="text-sm font-bold text-red-500">- R$ {(driverCommission / 100).toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between items-center px-4 py-4 bg-green-50 border-t-2 border-green-200">
                          <span className="text-xs font-black text-green-700 uppercase">Você recebeu</span>
                          <span className="text-xl font-black text-green-700">R$ {(driverReceives / 100).toFixed(2)}</span>
                        </div>
                      </>
                    )}

                    {/* VISITANTE (não é dono nem motorista) */}
                    {!isOwner && !isDriver && (
                      <div className="flex justify-between items-center px-4 py-4 bg-slate-50">
                        <span className="text-xs font-black text-slate-600 uppercase">Valor do frete</span>
                        <span className="text-xl font-black text-slate-900">R$ {(bidValue / 100).toFixed(2)}</span>
                      </div>
                    )}
                  </div>

                  {/* Selo de transparência */}
                  <div className="mt-4 flex items-center gap-2 justify-center">
                    <ShieldCheck size={14} className="text-blue-500" />
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">TRAZZ — Transparência em cada entrega</p>
                  </div>
                </div>
              );
            })()}

            {/* ENTREGA CONCLUÍDA */}
            {freight.status === 'entregue' && (
              <div className="bg-white rounded-[2.5rem] p-8 shadow-xl border border-green-100">
                {ratingDone ? (
                  /* AVALIAÇÃO CONCLUÍDA */
                  <div className="text-center">
                    <div className="text-5xl mb-4">✅</div>
                    <h3 className="text-xl font-black italic uppercase mb-2 text-green-600">Avaliação Enviada!</h3>
                    <div className="flex justify-center gap-1 my-4">
                      {[1,2,3,4,5].map(s => (
                        <Star key={s} size={24} className={s <= ratingScore ? 'text-yellow-500' : 'text-slate-200'} fill={s <= ratingScore ? 'currentColor' : 'none'} />
                      ))}
                    </div>
                    <p className="text-slate-400 text-sm mb-6">Obrigado por usar o TRAZZ!</p>
                    <button onClick={() => navigate('/dashboard')}
                      className="bg-blue-600 text-white px-8 py-4 rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-blue-700 transition-all active:scale-95">
                      Voltar ao Painel
                    </button>
                  </div>
                ) : (
                  /* FORMULÁRIO DE AVALIAÇÃO INLINE */
                  <div>
                    <div className="text-center mb-6">
                      <div className="text-4xl mb-2">⭐</div>
                      <h3 className="text-xl font-black italic uppercase tracking-tighter text-slate-900">Avalie a Entrega</h3>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Sua opinião ajuda a comunidade</p>
                    </div>

                    {/* Estrelas */}
                    <div className="flex justify-center gap-2 mb-6">
                      {[1, 2, 3, 4, 5].map(s => (
                        <button key={s}
                          onMouseEnter={() => setRatingHover(s)}
                          onMouseLeave={() => setRatingHover(0)}
                          onClick={() => setRatingScore(s)}
                          className="transition-transform hover:scale-125 active:scale-90"
                        >
                          <Star size={36}
                            className={s <= (ratingHover || ratingScore) ? 'text-yellow-500' : 'text-slate-200'}
                            fill={s <= (ratingHover || ratingScore) ? 'currentColor' : 'none'}
                          />
                        </button>
                      ))}
                    </div>
                    <p className="text-center text-sm font-black text-slate-600 mb-6">
                      {ratingScore === 0 ? 'Toque nas estrelas' : ratingScore === 1 ? 'Ruim' : ratingScore === 2 ? 'Regular' : ratingScore === 3 ? 'Bom' : ratingScore === 4 ? 'Muito Bom' : 'Excelente!'}
                    </p>

                    {/* Tags */}
                    <div className="flex flex-wrap gap-2 mb-6">
                      {TAGS_OPTIONS.map(tag => (
                        <button key={tag}
                          onClick={() => setRatingTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag])}
                          className={`px-3 py-1.5 rounded-xl text-[10px] font-bold transition-all active:scale-95 ${
                            ratingTags.includes(tag) ? 'bg-blue-600 text-white' : 'bg-slate-50 text-slate-500 border border-slate-200'
                          }`}
                        >
                          {tag}
                        </button>
                      ))}
                    </div>

                    {/* Comentário */}
                    <textarea
                      value={ratingComment}
                      onChange={e => setRatingComment(e.target.value)}
                      placeholder="Como foi a experiência? (opcional)"
                      rows={2}
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all resize-none mb-4"
                    />

                    {/* Botão enviar */}
                    <button
                      onClick={async () => {
                        if (ratingScore === 0) { toast.error('Selecione uma nota'); return; }
                        const isDriver = currentUser?.isDriver;
                        const toUserId = isDriver ? freight.clientId : freight.delivery?.driverId;
                        if (!toUserId) { toast.error('Erro ao identificar usuário'); return; }
                        try {
                          setSubmitting(true);
                          await RatingService.create({ freightId: id, toUserId, score: ratingScore, tags: ratingTags, comment: ratingComment.trim() || undefined });
                          setRatingDone(true);
                          toast.success('Avaliação enviada! ⭐');
                        } catch (err) {
                          const msg = err.response?.data?.error || 'Erro ao enviar';
                          if (msg.includes('already') || msg.includes('ja')) { setRatingDone(true); toast.success('Você já avaliou este frete.'); }
                          else toast.error(msg);
                        } finally { setSubmitting(false); }
                      }}
                      disabled={submitting || ratingScore === 0}
                      className="w-full bg-blue-600 text-white py-4 rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-blue-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2 active:scale-95"
                    >
                      {submitting ? <Loader2 className="animate-spin" size={16} /> : <><ThumbsUp size={16} /> Enviar Avaliação</>}
                    </button>
                  </div>
                )}
              </div>
            )}

        </div>
      </div>
    </div>
  );
}

function CalendarClockIcon() {
  return <Clock size={12} />;
}
