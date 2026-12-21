import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Star, MapPin, Truck, CheckCircle, ArrowLeft, 
  Package, Shield, Loader2, Heart, MessageSquare,
  Award, Clock, TrendingUp, Navigation, Trophy, Zap, Camera
} from 'lucide-react';
import { ProfileService, AuthService, RatingService } from '../services/api';
import { useToast } from '../components/Toast';

export default function PerfilMotorista() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [driver, setDriver] = useState(null);
  const [ratings, setRatings] = useState([]);
  const [successfulFreights, setSuccessfulFreights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isFavorite, setIsFavorite] = useState(false);
  const [toggling, setToggling] = useState(false);
  const currentUser = AuthService.getUser();

  const loadDriver = useCallback(async () => {
    try {
      setLoading(true);
      // Busca perfil público do motorista via ratings (que tem dados do motorista)
      const ratingsData = await RatingService.getUserRatings(id);
      const ratingsList = Array.isArray(ratingsData?.ratings)
        ? ratingsData.ratings
        : (Array.isArray(ratingsData) ? ratingsData : []);
      setRatings(ratingsList);
      setSuccessfulFreights(Array.isArray(ratingsData?.successfulFreights) ? ratingsData.successfulFreights : []);
      
      // O driver info vem das ratings ou do próprio endpoint
      if (ratingsData?.user) {
        setDriver(ratingsData.user);
      }

      // Verifica se é favorito (se o usuário atual for cliente)
      if (currentUser && !currentUser.isDriver) {
        try {
          const favs = await ProfileService.listFavorites();
          setIsFavorite(favs.some(f => f.driverId === id));
        } catch { /* ignore non-critical fallback */ }
      }
    } catch {
      toast.error('Erro ao carregar perfil');
    } finally {
      setLoading(false);
    }
  }, [id, currentUser, toast]);

  useEffect(() => {
    loadDriver();
  }, [loadDriver]);

  const toggleFavorite = async () => {
    if (toggling || !currentUser) return;
    setToggling(true);
    try {
      if (isFavorite) {
        await ProfileService.removeFavorite(id);
        setIsFavorite(false);
        toast.success('Motorista removido dos favoritos');
      } else {
        await ProfileService.addFavorite(id);
        setIsFavorite(true);
        toast.success('⭐ Motorista adicionado aos favoritos!');
      }
    } catch {
      toast.error('Erro ao atualizar favorito');
    } finally {
      setToggling(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0A0F1A]">
        <Loader2 className="animate-spin text-orange-500" size={40} />
      </div>
    );
  }

  // Fallback se não tiver dados completos
  const driverData = driver || {};
  const name = driverData.name || 'Motorista';
  const photo = driverData.photoUrl;
  const avgRating = driverData.avgRating || 0;
  const totalFreights = driverData.totalFreights || 0;
  const totalKmDriven = driverData.totalKmDriven || 0;
  const isVerified = driverData.isVerified || false;
  const vehicle = driverData.vehicle;

  return (
    <div className="min-h-screen bg-[#0A0F1A] text-white pb-24">
      
      {/* HEADER com gradiente */}
      <div className="relative bg-gradient-to-br from-blue-600 to-indigo-800 pt-12 pb-32 px-6 overflow-hidden">
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='52' viewBox='0 0 60 52' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M30 0L58 15v22L30 52 2 37V15L30 0z' fill='none' stroke='%23FFF' stroke-width='1'/%3E%3C/svg%3E")`,
          backgroundSize: '40px 35px',
          backgroundRepeat: 'repeat'
        }} />
        
        <div className="max-w-4xl mx-auto relative z-10">
          <button 
            onClick={() => navigate(-1)} 
            className="p-2 bg-white/10 rounded-xl hover:bg-white/20 transition-all mb-6 text-white"
          >
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-xs font-black uppercase tracking-[0.3em] text-blue-200">
            PERFIL DO MOTORISTA
          </h1>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 -mt-24 relative z-10">
        
        {/* CARD DO PERFIL */}
        <div className="bg-[#0F172A] rounded-[3rem] p-10 border border-blue-600/20 shadow-2xl mb-8">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            {/* Avatar */}
            <div className="w-28 h-28 rounded-[2rem] p-[3px] bg-gradient-to-br from-blue-500 to-indigo-700 shadow-xl shadow-blue-600/20 flex-shrink-0">
              <div className="w-full h-full rounded-[1.8rem] overflow-hidden bg-[#1E293B] flex items-center justify-center">
                {photo ? (
                  <img src={photo} alt={name} className="w-full h-full object-cover" />
                ) : (
                  <span className="font-black text-4xl text-blue-500">{name[0]}</span>
                )}
              </div>
            </div>

            {/* Info */}
            <div className="flex-1 text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start gap-3 mb-2">
                <h2 className="text-3xl font-black italic tracking-tighter">{name}</h2>
                {isVerified && (
                  <div className="bg-blue-500/20 p-1.5 rounded-lg" title="Apto operacionalmente">
                    <Shield size={16} className="text-blue-400" />
                  </div>
                )}
              </div>

              {/* Rating e stats */}
              <div className="flex items-center justify-center sm:justify-start gap-4 mt-3">
                <div className="flex items-center gap-1.5 bg-blue-600/10 px-4 py-2 rounded-xl border border-blue-600/20">
                  <Star size={16} className="text-yellow-500" fill="currentColor" />
                  <span className="font-black text-lg">{avgRating.toFixed(1)}</span>
                </div>
                <div className="flex items-center gap-1.5 bg-[#1E293B] px-4 py-2 rounded-xl border border-white/5">
                  <Package size={14} className="text-blue-400" />
                  <span className="font-bold text-sm">{totalFreights} clientes</span>
                </div>
                <div className="flex items-center gap-1.5 bg-[#1E293B] px-4 py-2 rounded-xl border border-white/5">
                  <Navigation size={14} className="text-indigo-400" />
                  <span className="font-bold text-sm">{totalKmDriven.toFixed(0)} km rodados</span>
                </div>
              </div>

              {/* Ações */}
              <div className="flex items-center justify-center sm:justify-start gap-3 mt-6">
                {currentUser && !currentUser.isDriver && (
                  <button
                    onClick={toggleFavorite}
                    disabled={toggling}
                    className={`px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-all active:scale-95 flex items-center gap-2 ${
                      isFavorite 
                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' 
                        : 'bg-[#1E293B] text-blue-400 border border-blue-600/30 hover:bg-blue-600/10'
                    }`}
                  >
                    <Heart size={14} fill={isFavorite ? 'currentColor' : 'none'} />
                    {isFavorite ? 'FAVORITO' : 'FAVORITAR'}
                  </button>
                )}
                {currentUser && (
                  <button
                    onClick={() => navigate('/publicar', { state: { preferredDriverId: id, driverName: name } })}
                    className="bg-blue-600 text-white px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-blue-500 transition-all active:scale-95 flex items-center gap-2 shadow-lg shadow-blue-600/20"
                  >
                    <Truck size={14} /> SOLICITAR FRETE
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* BADGES DE EXPERIÊNCIA (O Segredo do Engajamento) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* Badge: Veterano */}
          <div className="bg-[#0F172A] p-8 rounded-[2.5rem] border border-blue-500/20 shadow-xl relative overflow-hidden group hover:border-blue-400 transition-all">
            <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 group-hover:opacity-10 transition-all">
              <Trophy size={100} />
            </div>
            <div className="w-14 h-14 bg-blue-600/20 rounded-2xl flex items-center justify-center mb-6">
              <Award size={28} className="text-blue-400" />
            </div>
            <h4 className="text-lg font-black italic uppercase tracking-tighter text-white mb-2">Estrada de Sucesso</h4>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Distância Total</span>
                <span className="text-sm font-black text-blue-400">{totalKmDriven.toFixed(0)} KM</span>
              </div>
              <p className="text-xs font-bold text-slate-400 leading-relaxed">
                {totalKmDriven > 1000 ? 'Motorista de Longa Distância: Já atravessou estados entregando confiança.' : 
                 totalKmDriven > 100 ? 'Especialista Regional: Conhece cada atalho da sua cidade.' : 
                 'Iniciando sua jornada: Focado em construir sua reputação.'}
              </p>
            </div>
          </div>

          {/* Badge: Popularidade */}
          <div className="bg-[#0F172A] p-8 rounded-[2.5rem] border border-indigo-500/20 shadow-xl relative overflow-hidden group hover:border-indigo-400 transition-all">
            <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 group-hover:opacity-10 transition-all">
              <Users size={100} />
            </div>
            <div className="w-14 h-14 bg-indigo-600/20 rounded-2xl flex items-center justify-center mb-6">
              <Heart size={28} className="text-indigo-400" />
            </div>
            <h4 className="text-lg font-black italic uppercase tracking-tighter text-white mb-2">Pilar da Comunidade</h4>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Atendimento</span>
                <span className="text-sm font-black text-indigo-400">{totalFreights} CLIENTES</span>
              </div>
              <p className="text-xs font-bold text-slate-400 leading-relaxed">
                {totalFreights > 50 ? 'Favorito do Público: Dezenas de famílias e empresas confiam neste serviço.' : 
                 totalFreights > 10 ? 'Atendimento Premium: Histórico consistente de satisfação total.' : 
                 'Novo no Mural: Começando a conectar-se com novos clientes.'}
              </p>
            </div>
          </div>

          {/* Badge: Precisão */}
          <div className="bg-[#0F172A] p-8 rounded-[2.5rem] border border-green-500/20 shadow-xl relative overflow-hidden group hover:border-green-400 transition-all">
            <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 group-hover:opacity-10 transition-all">
              <Zap size={100} />
            </div>
            <div className="w-14 h-14 bg-green-600/20 rounded-2xl flex items-center justify-center mb-6">
              <Clock size={28} className="text-green-400" />
            </div>
            <h4 className="text-lg font-black italic uppercase tracking-tighter text-white mb-2">Pontualidade Elite</h4>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Avaliação</span>
                <span className="text-sm font-black text-green-400">{avgRating.toFixed(1)} / 5.0</span>
              </div>
              <p className="text-xs font-bold text-slate-400 leading-relaxed">
                {avgRating >= 4.8 ? 'Nota Máxima: Reconhecido pela precisão e cuidado com a mercadoria.' : 
                 avgRating >= 4.0 ? 'Altamente Recomendado: Serviço de qualidade garantida.' : 
                 'Perfil em Validação: Construindo nota através do trabalho diário.'}
              </p>
            </div>
          </div>
        </div>

        {/* VEÍCULO */}
        {vehicle && (
          <div className="bg-[#0F172A] rounded-[3rem] p-10 border border-orange-600/20 shadow-xl mb-8">
            <h3 className="text-lg font-black uppercase tracking-tighter flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-orange-600/10 rounded-xl flex items-center justify-center">
                <Truck size={20} className="text-orange-500" />
              </div>
              Veículo
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-[#1E293B] p-5 rounded-2xl border border-white/5">
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-1">Tipo</p>
                <p className="font-black text-sm">{vehicle.type}</p>
              </div>
              <div className="bg-[#1E293B] p-5 rounded-2xl border border-white/5">
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-1">Modelo</p>
                <p className="font-black text-sm">{vehicle.model}</p>
              </div>
              <div className="bg-[#1E293B] p-5 rounded-2xl border border-white/5">
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-1">Cor</p>
                <p className="font-black text-sm">{vehicle.color}</p>
              </div>
              <div className="bg-[#1E293B] p-5 rounded-2xl border border-white/5">
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-1">Status</p>
                <p className="font-black text-sm flex items-center gap-1">
                  {vehicle.verified ? (
                    <><CheckCircle size={14} className="text-green-500" /> Cadastrado</>
                  ) : (
                    <><Clock size={14} className="text-amber-500" /> Informado</>
                  )}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* AVALIAÇÕES */}
        {successfulFreights.length > 0 && (
          <div className="bg-[#0F172A] rounded-[3rem] p-10 border border-emerald-600/20 shadow-xl mb-8">
            <h3 className="text-lg font-black uppercase tracking-tighter flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-emerald-600/10 rounded-xl flex items-center justify-center">
                <Camera size={20} className="text-emerald-500" />
              </div>
              Entregas de Sucesso ({successfulFreights.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {successfulFreights.slice(0, 8).map((freight) => {
                const thumbs = Array.isArray(freight.thumbs) ? freight.thumbs : [];
                return (
                  <div key={freight.id} className="bg-[#1E293B] p-5 rounded-2xl border border-white/5">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-black text-white uppercase truncate">{freight.itemType || 'Entrega'}</p>
                      <span className="text-[10px] text-emerald-400 font-black whitespace-nowrap">
                        {(freight.beforeCount || 0) + (freight.afterCount || 0)} foto(s)
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 font-bold mt-1">
                      {freight.deliveredAt ? new Date(freight.deliveredAt).toLocaleDateString('pt-BR') : 'Data não informada'}
                    </p>

                    {thumbs.length > 0 ? (
                      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                        {thumbs.map((url, idx) => (
                          <img
                            key={`${freight.id}-${idx}`}
                            src={url}
                            alt={`Comprovante ${idx + 1}`}
                            className="w-16 h-16 rounded-lg object-cover border border-emerald-500/20 flex-shrink-0"
                          />
                        ))}
                      </div>
                    ) : (
                      <p className="text-[10px] text-slate-500 mt-3">Sem miniatura disponível.</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="bg-[#0F172A] rounded-[3rem] p-10 border border-orange-600/20 shadow-xl">
          <h3 className="text-lg font-black uppercase tracking-tighter flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-orange-600/10 rounded-xl flex items-center justify-center">
              <Star size={20} className="text-orange-500" />
            </div>
            Avaliações ({ratings.length})
          </h3>

          {ratings.length > 0 ? (
            <div className="space-y-4">
              {ratings.slice(0, 10).map((r, i) => (
                <div key={r.id || i} className="bg-[#1E293B] p-6 rounded-2xl border border-white/5 hover:border-orange-600/20 transition-all">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center">
                        {[...Array(5)].map((_, si) => (
                          <Star key={si} size={14} className={si < r.score ? 'text-yellow-500' : 'text-slate-700'} fill={si < r.score ? 'currentColor' : 'none'} />
                        ))}
                      </div>
                      <span className="font-black text-sm">{r.score}/5</span>
                    </div>
                    <span className="text-[10px] text-slate-500 font-bold">
                      {new Date(r.createdAt).toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                  {r.comment && <p className="text-sm text-slate-300">{r.comment}</p>}
                  {r.tags && r.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      {r.tags.map((tag, ti) => (
                        <span key={ti} className="bg-orange-600/10 text-orange-400 text-[10px] font-bold px-3 py-1 rounded-full border border-orange-600/20">
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 opacity-30">
              <Award size={48} className="mx-auto mb-3" />
              <p className="font-bold">Nenhuma avaliação ainda</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
