import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { FreightService, AuthService, ProfileService } from '../services/api';
import { useToast } from '../components/Toast';
import { Camera, X, CheckCircle2, Users, Building, ArrowUpDown, Clock, Shield, ChevronDown, Crosshair, Loader2, TrendingDown, TrendingUp, Info, Zap, Star, Package, ArrowRight, Trophy, CalendarPlus } from 'lucide-react';
import AddressInput from '../components/AddressInput';
import { addSecurityWatermark } from '../utils/watermark';

export default function PublicarFrete() {
  const navigate = useNavigate();
  const location = useLocation();
  const preferredDriver = location.state?.preferredDriverId;
  const driverName = location.state?.driverName;
  const sharedRouteId = new URLSearchParams(location.search).get('sharedRouteId');
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [photos, setPhotos] = useState([]);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [estimate, setEstimate] = useState(null);
  const [nearbyDrivers, setNearbyDrivers] = useState(12);
  const [favoriteAddresses, setFavoriteAddresses] = useState([]);
  const fileRef = useRef(null);
  const aiFileRef = useRef(null);
  const [form, setForm] = useState({
    itemType: '',
    fromAddress: '',
    toAddress: '',
    description: '',
    vehicleType: 'CARRO',
    price: '',
    weightKg: '',
    needsHelper: false,
    helpersCount: 1,
    helpType: 'Carregar e descarregar',
    hasElevator: false,
    hasLoadingZone: true,
    floors: '',
    scheduledDate: '',
    urgency: 'normal',
    isRoundTrip: false,
  });
  const [step, setStep] = useState(1);

  const loadFavoriteAddresses = async () => {
    try {
      if (AuthService.isLoggedIn()) {
        const addresses = await ProfileService.listFavoriteAddresses();
        setFavoriteAddresses(addresses);
      }
    } catch (err) {
      console.error('Erro ao carregar endereços favoritos:', err);
    }
  };

  useEffect(() => {
    loadFavoriteAddresses();
    const interval = setInterval(() => {
      setNearbyDrivers(prev => Math.max(8, Math.min(25, prev + (Math.random() > 0.5 ? 1 : -1))));
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const toggle = (k) => () => setForm({ ...form, [k]: !form[k] });

  const getAcceptanceProbability = () => {
    if (!form.price || !estimate) return { label: 'Aguardando Valor', color: 'text-slate-400', percent: 10, wait: '--' };
    const p = parseFloat(form.price);
    const min = estimate.marketRange.min / 100;
    const rec = estimate.marketRange.recommended / 100;
    
    if (p < min * 0.8) return { label: 'Crítico', color: 'text-red-600', percent: 15, wait: 'Pode não ser aceito' };
    if (p < min) return { label: 'Baixa', color: 'text-orange-500', percent: 35, wait: '30m+' };
    if (p < rec) return { label: 'Média', color: 'text-blue-500', percent: 70, wait: '10-15m' };
    if (p >= rec) return { label: 'Alta', color: 'text-green-500', percent: 98, wait: '2-5m' };
    return { label: 'Média', color: 'text-blue-500', percent: 50, wait: '15m' };
  };

  const prob = getAcceptanceProbability();

  const getCompletionScore = () => {
    let score = 0;
    if (form.itemType) score += 30;
    if (form.fromAddress && form.toAddress) score += 30;
    if (form.price) score += 20;
    if (form.description) score += 10;
    if (photos.length > 0) score += 10;
    return Math.min(100, score);
  };
  const completionScore = getCompletionScore();

  const getLocalBaseEstimate = (vehicleType) => {
    const baseByVehicle = {
      MOTO: { min: 1000, max: 2000 },
      CARRO: { min: 3500, max: 8000 },
      CAMINHAO_P: { min: 10000, max: 22000 },
      CAMINHAO_M: { min: 20000, max: 45000 },
      CAMINHAO_G: { min: 35000, max: 80000 },
    };

    const base = baseByVehicle[vehicleType] || baseByVehicle.CARRO;
    return {
      distanceKm: 0,
      marketRange: {
        min: base.min,
        recommended: Math.floor((base.min + base.max) / 2),
        max: base.max,
      },
      basedOnHistory: false,
      samplesFound: 0,
      origin: { lat: 0, lng: 0 },
      destination: { lat: 0, lng: 0 },
      dynamicPricing: {
        multiplier: 1,
        reason: 'Faixa base (fallback local)',
      },
    };
  };

  const handleEstimate = useCallback(async () => {
    console.log('[PublicarFrete] handleEstimate called with:', {
      fromAddress: form.fromAddress,
      toAddress: form.toAddress,
      vehicleType: form.vehicleType
    });
    try {
      const data = await FreightService.estimate({
        fromAddress: form.fromAddress,
        toAddress: form.toAddress,
        vehicleType: form.vehicleType
      });
      console.log('[PublicarFrete] Estimativa recebida:', data);
      setEstimate(data);
    } catch (err) {
      console.error('[PublicarFrete] Erro na estimativa:', err);
      console.error('[PublicarFrete] Erro details:', err.response?.data || err.message);
      setEstimate(getLocalBaseEstimate(form.vehicleType));
    }
  }, [form.fromAddress, form.toAddress, form.vehicleType]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (form.fromAddress.length > 5 && form.toAddress.length > 5) {
        handleEstimate();
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [form.fromAddress, form.toAddress, form.vehicleType, handleEstimate]);

  const applyRecommendedPrice = () => {
    if (estimate?.marketRange) {
      setForm(prev => ({ ...prev, price: (estimate.marketRange.recommended / 100).toFixed(2) }));
      toast.success('Preço recomendado aplicado! 💰');
    }
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      toast.error('GPS não suportado neste navegador');
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1`,
            { headers: { 'Accept-Language': 'pt-BR' } }
          );
          const data = await res.json();
          const a = data.address || {};
          const parts = [];
          if (a.road) parts.push(a.road);
          if (a.house_number) parts[parts.length - 1] += `, ${a.house_number}`;
          if (a.suburb || a.neighbourhood) parts.push(a.suburb || a.neighbourhood);
          if (a.city || a.town || a.village) parts.push(a.city || a.town || a.village);
          if (a.state) parts.push(a.state);
          const address = parts.join(' - ') || data.display_name;
          setForm(prev => ({ ...prev, fromAddress: address }));
          toast.success('📍 Localização detectada!');
        } catch {
          toast.error('Não foi possível obter o endereço');
        } finally {
          setGpsLoading(false);
        }
      },
      () => { toast.error('Permissão de localização negada'); setGpsLoading(false); },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handlePhotoUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (photos.length + files.length > 5) { toast.error('Máximo 5 fotos'); return; }
    
    // Obtém localização para a marca d'água de segurança
    let loc = null;
    if (navigator.geolocation) {
      try {
        const pos = await new Promise((res, rej) => navigator.geolocation.getCurrentPosition(res, rej, { timeout: 3000 }));
        loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      } catch (err) {
        console.warn('GPS indisponível para marca d água');
      }
    }

    toast.info('Aplicando marca d\'água de segurança irrefutável...');
    
    for (const file of files) {
      try {
        const secureFile = await addSecurityWatermark(file, loc);
        const reader = new FileReader();
        reader.onload = (ev) => setPhotos(prev => [...prev, { url: ev.target.result, name: secureFile.name, file: secureFile }]);
        reader.readAsDataURL(secureFile);
      } catch (err) {
        toast.error('Erro ao processar foto: ' + file.name);
      }
    }
  };

  const handleAiAnalysis = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsAiLoading(true);
      toast.info('🪄 IA analisando a imagem...', { duration: 3000 });
      
      const data = await FreightService.analyzePhoto(file);
      
      setForm(prev => ({
        ...prev,
        itemType: data.itemType || prev.itemType,
        weightKg: data.weightKg || prev.weightKg,
        vehicleType: data.vehicleType || prev.vehicleType,
        needsHelper: data.needsHelper !== undefined ? data.needsHelper : prev.needsHelper,
        helpersCount: data.helpersCount || prev.helpersCount,
      }));
      
      toast.success('✨ Formulário preenchido pela IA! Revise as informações.');
      
      // Salvar a foto também nas fotos principais do frete se houver espaço
      if (photos.length < 5) {
        let loc = null;
        if (navigator.geolocation) {
          try {
            const pos = await new Promise((res, rej) => navigator.geolocation.getCurrentPosition(res, rej, { timeout: 3000 }));
            loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          } catch (err) {
            console.warn('GPS indisponível para marca d água');
          }
        }
        const secureFile = await addSecurityWatermark(file, loc);
        const reader = new FileReader();
        reader.onload = (ev) => setPhotos(prev => [...prev, { url: ev.target.result, name: secureFile.name, file: secureFile }]);
        reader.readAsDataURL(secureFile);
      }

    } catch (err) {
      console.error('[PublicarFrete] Erro na IA:', err);
      toast.error('Erro ao analisar imagem. Tente preencher manualmente.');
    } finally {
      setIsAiLoading(false);
    }
  };

  const removePhoto = (i) => setPhotos(prev => prev.filter((_, idx) => idx !== i));

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!AuthService.isLoggedIn()) {
      toast.error('Você precisa estar logado para publicar um frete');
      navigate('/login');
      return;
    }

    if (!form.fromAddress || !form.toAddress || !form.itemType) {
      toast.error('Preencha: item, origem e destino');
      return;
    }
    if (!form.price || parseFloat(form.price) < 5) {
      toast.error('Valor mínimo: R$ 5,00');
      return;
    }
    if (form.urgency === 'agendar' && !form.scheduledDate) {
      toast.error('Selecione data e hora para frete agendado');
      return;
    }
    try {
      setLoading(true);
      let desc = form.description || '';
      if (form.needsHelper) desc += ` | Precisa de ${form.helpersCount} ajudante(s)`;
      if (form.floors) desc += ` | ${form.floors}º andar`;
      if (form.hasElevator) desc += ' | Com elevador';
      else if (form.floors && parseInt(form.floors) > 0) desc += ' | Sem elevador (escadas)';
      if (!form.hasLoadingZone) desc += ' | ⚠️ SEM VAGA para carga/descarga';
      if (form.urgency === 'urgente') desc += ' | 🚀 URGENTE';
      if (form.scheduledDate) desc += ` | Agendado: ${form.scheduledDate}`;

      const cleanPrice = form.price.toString().replace(',', '.');
      const parsedPrice = parseFloat(cleanPrice);

      const payload = {
        itemType: form.itemType,
        fromAddress: form.fromAddress,
        toAddress: form.toAddress,
        description: desc.trim() || undefined,
        vehicleType: form.vehicleType,
        price: Math.round((parsedPrice || 100) * 100),
        weightKg: Math.max(1, parseInt(form.weightKg) || 10),
        needsHelp: form.needsHelper,
        ...(form.needsHelper ? { helpersNeeded: form.helpersCount, helpType: form.helpType } : {}),
        floors: form.floors ? parseInt(form.floors) : undefined,
        hasElevator: form.hasElevator,
        urgency: form.urgency === 'urgente' ? 'urgente' : form.urgency === 'agendar' ? 'agendar' : 'normal',
        isFlashDeal: form.urgency === 'urgente',
        isRoundTrip: form.isRoundTrip,
        ...(preferredDriver ? { preferredDriverId: preferredDriver } : {}),
        ...(sharedRouteId ? { sharedRouteId } : {}),
        ...(form.scheduledDate ? { scheduledDate: new Date(form.scheduledDate).toISOString() } : {}),
      };

      console.log('[PublicarFrete] Enviando payload:', JSON.stringify(payload, null, 2));
      
      const result = await FreightService.create(payload);
      const primaryPhoto = photos.find(photo => photo.file)?.file;
      if (primaryPhoto) {
        try {
          await FreightService.uploadFreightPhoto(result.id, primaryPhoto);
        } catch (photoErr) {
          console.error('[PublicarFrete] Erro ao enviar foto do frete:', photoErr);
          toast.info('Frete publicado, mas a foto principal nao subiu. Tente adicionar a foto novamente depois.');
        }
      }
      console.log('[PublicarFrete] Sucesso:', result);
      
      // Limpa o cache local para forçar o Dashboard a buscar dados novos imediatamente
      localStorage.removeItem('trazz_freights');
      
      setSuccess(true);
      toast.success('Frete publicado com sucesso!');
    } catch (err) {
      console.error('[PublicarFrete] Erro completo:', err);
      console.error('[PublicarFrete] Response data:', err.response?.data);
      console.error('[PublicarFrete] Status:', err.response?.status);

      if (!err.response) {
        toast.error('Sem conexão com a API. Verifique o backend e tente novamente.');
        return;
      }
      
      const errorData = err.response?.data;
      const errorMsg = (errorData?.details && errorData.details.length > 0)
        ? errorData.details.map(e => e.mensagem || e.message).join(', ')
        : errorData?.errors?.map(e => e.message).join(', ')
        || errorData?.error
        || err.message 
        || 'Erro ao publicar frete';
      
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4 page-fade">
        <div className="max-w-sm w-full text-center">
          <div className="bg-white p-8 rounded-[2rem] shadow-xl border border-slate-100">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-5 shadow-md shadow-green-500/20">
              <CheckCircle2 size={32} className="text-green-600" />
            </div>
            <h1 className="text-2xl font-black italic uppercase tracking-tighter text-slate-900 mb-3">Frete Publicado!</h1>
            <p className="text-slate-500 font-bold text-xs mb-6">Seu anúncio já está visível no mural. Motoristas próximos serão notificados e poderão enviar propostas.</p>
            <div className="space-y-2.5">
              <button onClick={() => navigate('/dashboard')} className="w-full bg-blue-600 text-white py-3.5 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-blue-700 transition-all active:scale-95 shadow-md shadow-blue-500/20">
                Ver no Dashboard
              </button>
              <button onClick={() => { setSuccess(false); setStep(1); setForm({ itemType: '', fromAddress: '', toAddress: '', description: '', vehicleType: 'CARRO', price: '', weightKg: '', needsHelper: false, helpersCount: 1, helpType: 'Carregar e descarregar', hasElevator: false, hasLoadingZone: true, floors: '', scheduledDate: '', urgency: 'normal', isRoundTrip: false }); setPhotos([]); setEstimate(null); }} className="w-full bg-slate-100 text-slate-700 py-3.5 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-slate-200 transition-all active:scale-95">
                Publicar Outro Frete
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-6 px-4 page-fade">
      <div className="max-w-xl mx-auto">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 bg-white border border-slate-100 px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest mb-4 shadow-sm">
             <div className="relative">
               <div className="w-2 h-2 bg-green-500 rounded-full animate-ping absolute inset-0"></div>
               <div className="w-2 h-2 bg-green-500 rounded-full relative"></div>
             </div>
             <span className="text-slate-600">{nearbyDrivers} motoristas na região</span>
          </div>
          <h1 className="text-3xl font-black italic tracking-tighter uppercase leading-none text-slate-900">Anunciar Frete</h1>
          <p className="text-slate-400 text-[10px] font-bold mt-2 uppercase tracking-[0.2em]">Receba propostas em menos de 10 minutos</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {preferredDriver && (
            <div className="bg-orange-50 border-2 border-orange-200 rounded-[1.5rem] p-4 flex items-center justify-between shadow-lg">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-orange-500 rounded-xl flex items-center justify-center text-white shadow-md">
                  <Star fill="currentColor" size={20} />
                </div>
                <div>
                  <p className="text-[9px] font-black text-orange-400 uppercase tracking-widest">Chamando seu favorito</p>
                  <h3 className="text-lg font-black italic text-orange-600 uppercase tracking-tighter">{driverName || 'Motorista'}</h3>
                </div>
              </div>
              <button type="button" onClick={() => navigate('.', { replace: true, state: {} })} className="w-8 h-8 bg-white rounded-full flex items-center justify-center text-orange-400 hover:text-orange-600 shadow-sm transition-all">
                <X size={16} />
              </button>
            </div>
          )}

          <div className="flex items-center justify-between px-1 mb-5 relative">
            {[1, 2, 3].map(s => (
              <div key={s} className="flex flex-col items-center gap-1 flex-1">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-black transition-all ${
                  step === s ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30 scale-110' :
                  step > s ? 'bg-green-500 text-white' : 'bg-slate-100 text-slate-400'
                }`}>
                  {step > s ? <CheckCircle2 size={14} /> : s}
                </div>
                <span className={`text-[7px] font-black uppercase tracking-widest ${
                  step === s ? 'text-blue-600' : 'text-slate-400'
                }`}>
                  {s === 1 ? 'O Básico' : s === 2 ? 'Preço' : 'Detalhes'}
                </span>
              </div>
            ))}
            <div className="absolute left-8 right-8 top-3.5 h-0.5 bg-slate-100 -z-10 rounded-full">
              <div className="h-full bg-blue-600 rounded-full transition-all duration-500" style={{ width: `${((step - 1) / 2) * 100}%` }}></div>
            </div>
          </div>

          {step === 1 && (
          <div className="bg-white p-5 sm:p-6 shadow-xl rounded-[2rem] border border-slate-100 space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
            <div className="flex items-center justify-between">
              <h2 className="text-[10px] font-black text-slate-700 uppercase tracking-[0.2em] flex items-center gap-1.5">
                 <Package size={16} className="text-blue-500" /> Informações do Serviço
              </h2>
              
              <button 
                type="button" 
                onClick={() => aiFileRef.current?.click()}
                disabled={isAiLoading}
                className="bg-purple-100 text-purple-700 px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest flex items-center gap-1 hover:bg-purple-200 transition-all active:scale-95 disabled:opacity-50 border border-purple-200"
              >
                {isAiLoading ? <Loader2 size={12} className="animate-spin" /> : <span>🪄 Orçamento por Foto (IA)</span>}
              </button>
              <input ref={aiFileRef} type="file" accept="image/*" className="hidden" onChange={handleAiAnalysis} />
            </div>
            
            <div>
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block ml-1">O que você quer levar?</label>
              <input placeholder="Ex: Geladeira, Sofá, 10 Caixas, Mudança de 1 quarto..."
                className="tech-input-light"
                value={form.itemType} onChange={set('itemType')} />
            </div>

            <div className="grid gap-4">
              <div className="relative">
                <AddressInput
                  label="De onde sai?"
                  placeholder="Endereço de retirada..."
                  value={form.fromAddress}
                  onChange={(val) => setForm({ ...form, fromAddress: val })}
                  favoriteAddresses={favoriteAddresses}
                />
                <button type="button" onClick={handleUseMyLocation} disabled={gpsLoading}
                  className="absolute right-2 top-8 bg-blue-600 text-white px-2.5 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-wider hover:bg-blue-700 transition-all active:scale-95 disabled:opacity-50 flex items-center gap-1 shadow-md z-10">
                  {gpsLoading ? <Loader2 size={10} className="animate-spin" /> : <Crosshair size={10} />}
                  GPS
                </button>
              </div>

              <AddressInput
                label="Pra onde vai?"
                placeholder="Endereço de entrega..."
                value={form.toAddress}
                onChange={(val) => setForm({ ...form, toAddress: val })}
                favoriteAddresses={favoriteAddresses}
              />
            </div>

            <button type="button" onClick={() => setStep(2)} disabled={!form.itemType || !form.fromAddress || !form.toAddress}
              className="w-full bg-blue-600 text-white py-3.5 rounded-[1.5rem] font-black text-[10px] uppercase tracking-widest hover:bg-blue-700 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-1.5 mt-2 shadow-md shadow-blue-600/20">
              Continuar <ArrowRight size={14} />
            </button>
          </div>
          )}

          {step === 2 && (
          <div className="bg-white p-5 sm:p-6 shadow-xl rounded-[2rem] border border-slate-100 space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
            <h2 className="text-[10px] font-black text-slate-700 uppercase tracking-[0.2em] flex items-center gap-1.5">
               <Zap size={16} className="text-blue-500" /> Condições
            </h2>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block ml-1">Veículo Ideal</label>
                <select value={form.vehicleType} onChange={set('vehicleType')} className="tech-input-light bg-slate-50 cursor-pointer">
                  <option value="MOTO">Moto 🏍️</option>
                  <option value="CARRO">Carro 🚗</option>
                  <option value="CAMINHAO_P">Fiorino / Van 🚐</option>
                  <option value="CAMINHAO_M">Caminhão Médio 🚛</option>
                  <option value="CAMINHAO_G">Caminhão Grande 🚚</option>
                </select>
              </div>
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block ml-1 italic">Quanto quer pagar?</label>
                <div className="flex items-center rounded-2xl border-2 border-slate-100 bg-slate-50 focus-within:border-blue-500 focus-within:bg-white transition-all">
                  <span className="px-3 text-sm font-black text-slate-500 select-none">R$</span>
                  <input
                    type="number"
                    step="0.01"
                    min="5"
                    placeholder="0,00"
                    inputMode="decimal"
                    className="w-full bg-transparent py-3 pr-3 text-lg font-black text-slate-800 outline-none"
                    value={form.price}
                    onChange={set('price')}
                  />
                </div>
              </div>
            </div>

            {estimate && (
              <div className="bg-slate-50 rounded-[1.5rem] p-4 border border-slate-100 space-y-3 animate-in fade-in zoom-in-95 duration-300">
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex flex-col">
                    <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-1">
                      <TrendingDown size={10} className="text-blue-500" /> Faixa de Preço Sugerida
                    </p>
                  </div>
                  {prob && (
                    <span className={`text-[8px] font-black uppercase tracking-widest ${prob.color} bg-white px-2.5 py-1 rounded-full shadow-sm`}>
                      {prob.label} ({prob.percent}%)
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-1.5 pt-0.5">
                  <div className="text-center flex-1 p-1.5 bg-white rounded-lg">
                    <p className="text-[7px] font-bold text-slate-400 uppercase">Mínimo</p>
                    <p className="text-[11px] font-black text-slate-600">R$ {(estimate.marketRange.min / 100).toFixed(0)}</p>
                  </div>
                  <div className="text-center flex-1 p-1.5 bg-blue-100 rounded-lg border border-blue-200">
                    <p className="text-[7px] font-black text-blue-500 uppercase">Recomendado</p>
                    <p className="text-xs font-black text-blue-700">R$ {(estimate.marketRange.recommended / 100).toFixed(0)}</p>
                  </div>
                  <div className="text-center flex-1 p-1.5 bg-white rounded-lg">
                    <p className="text-[7px] font-bold text-slate-400 uppercase">Máximo</p>
                    <p className="text-[11px] font-black text-slate-600">R$ {(estimate.marketRange.max / 100).toFixed(0)}</p>
                  </div>
                </div>

                {estimate.distanceKm > 0 && (
                  <div className="flex items-center gap-3 text-[8px] font-bold text-slate-400 flex-wrap">
                    <span>📏 Distância: {estimate.distanceKm} km</span>
                    <span>🔄 Ida+volta: ~{(estimate.distanceKm * 2).toFixed(0)} km</span>
                    {estimate.basedOnHistory && <span className="text-green-600">📊 Baseado em fretes reais</span>}
                  </div>
                )}

                {estimate.dynamicPricing && (
                  <div className={`p-2.5 rounded-lg border flex items-start gap-1.5 ${
                    estimate.dynamicPricing.multiplier > 1 
                      ? 'bg-orange-50 border-orange-200' 
                      : estimate.dynamicPricing.multiplier < 1 
                        ? 'bg-emerald-50 border-emerald-200' 
                        : 'bg-slate-50 border-slate-200'
                  }`}>
                    <TrendingUp size={12} className={`mt-0.5 flex-shrink-0 ${
                      estimate.dynamicPricing.multiplier > 1 
                        ? 'text-orange-500' 
                        : estimate.dynamicPricing.multiplier < 1 
                          ? 'text-emerald-500' 
                          : 'text-slate-500'
                    }`} />
                    <p className={`text-[8px] font-bold ${
                      estimate.dynamicPricing.multiplier > 1 
                        ? 'text-orange-700' 
                        : estimate.dynamicPricing.multiplier < 1 
                          ? 'text-emerald-700' 
                          : 'text-slate-700'
                    }`}>
                      🚀 Preço Dinâmico: {estimate.dynamicPricing.reason}
                    </p>
                  </div>
                )}

                {estimate.distanceKm > 30 && (
                  <div className="p-2.5 bg-amber-50 rounded-lg border border-amber-100 flex items-start gap-1.5">
                    <Info size={12} className="text-amber-500 mt-0.5 flex-shrink-0" />
                    <p className="text-[8px] font-bold text-amber-700">Distância longa ({estimate.distanceKm}km). Pode haver pedágio no trajeto. Considere isso no valor oferecido.</p>
                  </div>
                )}

                <div className="h-2 bg-slate-200 rounded-full overflow-hidden relative shadow-inner">
                  <div 
                    className={`absolute inset-y-0 left-0 transition-all duration-700 ease-out ${prob?.color.replace('text', 'bg') || 'bg-blue-500'}`}
                    style={{width: `${prob?.percent || 0}%`}}
                  >
                    <div className="absolute inset-0 bg-white/20 animate-shimmer"></div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[8px] font-black uppercase tracking-widest text-slate-400">
                  <span>Aceite estimado: {prob?.wait || '--'}</span>
                  <button type="button" onClick={applyRecommendedPrice} className="text-blue-600 hover:underline">Usar Preço Recomendado</button>
                </div>
              </div>
            )}

            <div className="space-y-4 pt-3 border-t border-slate-100">
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2.5 block ml-1">Quando você precisa?</label>
                <div className="grid grid-cols-3 gap-2">
                  <button type="button" onClick={() => setForm({ ...form, urgency: 'normal', scheduledDate: '' })}
                    className={`p-3 rounded-xl border-2 transition-all flex flex-col items-center gap-1.5 ${form.urgency === 'normal' && !form.scheduledDate ? 'border-blue-500 bg-blue-50 text-blue-900 shadow-md' : 'border-slate-100 bg-slate-50/50 text-slate-500'}`}>
                    <Clock size={16} /> <span className="text-[9px] font-black uppercase">Agora</span>
                  </button>
                  <button type="button" onClick={() => setForm({ ...form, urgency: 'urgente', scheduledDate: '' })}
                    className={`p-3 rounded-xl border-2 transition-all flex flex-col items-center gap-1.5 ${form.urgency === 'urgente' ? 'border-orange-500 bg-orange-50 text-orange-900 shadow-md' : 'border-slate-100 bg-slate-50/50 text-slate-500'}`}>
                    <Zap size={16} /> <span className="text-[9px] font-black uppercase">Urgente</span>
                  </button>
                  <button type="button" onClick={() => setForm({ ...form, urgency: 'agendar' })}
                    className={`p-3 rounded-xl border-2 transition-all flex flex-col items-center gap-1.5 ${form.urgency === 'agendar' ? 'border-purple-500 bg-purple-50 text-purple-900 shadow-md' : 'border-slate-100 bg-slate-50/50 text-slate-500'}`}>
                    <CalendarPlus size={16} /> <span className="text-[9px] font-black uppercase">Agendar</span>
                  </button>
                </div>
              </div>

              {form.urgency === 'agendar' && (
                <div className="mt-3 p-3 bg-purple-50 rounded-xl border border-purple-200 space-y-3">
                  <div>
                    <label className="text-[9px] font-black text-purple-700 uppercase tracking-widest mb-1.5 block">Data e Hora</label>
                    <input 
                      type="datetime-local" 
                      className="tech-input-light bg-white"
                      value={form.scheduledDate}
                      onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })}
                      min={new Date(Date.now() + 3600000).toISOString().slice(0, 16)}
                    />
                  </div>
                </div>
              )}



            </div>

            <div className="grid grid-cols-2 gap-2.5 mt-4">
              <button type="button" onClick={() => setStep(1)}
                className="w-full bg-slate-100 text-slate-600 py-3.5 rounded-[1.5rem] font-black text-[10px] uppercase tracking-widest hover:bg-slate-200 transition-all active:scale-95">
                Voltar
              </button>
              <button type="button" onClick={() => setStep(3)} disabled={!form.price}
                className="w-full bg-blue-600 text-white py-3.5 rounded-[1.5rem] font-black text-[10px] uppercase tracking-widest hover:bg-blue-700 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center shadow-md shadow-blue-600/20">
                Avançar
              </button>
            </div>
          </div>
          )}

          {step === 3 && (
          <div className="bg-white p-5 sm:p-6 shadow-xl rounded-[2rem] border border-slate-100 space-y-5 animate-in fade-in slide-in-from-right-4 duration-300">
            <h2 className="text-[10px] font-black text-slate-700 uppercase tracking-[0.2em] flex items-center gap-1.5">
               <Info size={16} className="text-blue-500" /> Detalhes (Opcionais)
            </h2>

            <div className="grid gap-4">
              <div className={`p-4 rounded-[1.5rem] border-2 transition-all group ${form.needsHelper ? 'border-blue-500 bg-blue-50' : 'border-slate-100 bg-slate-50/50 hover:border-blue-200'}`}>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${form.needsHelper ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20' : 'bg-white text-slate-400 shadow-sm'}`}>
                      <Users size={20} />
                    </div>
                    <div>
                      <p className="font-black text-sm text-slate-800">Ajudante</p>
                      <p className="text-[9px] text-slate-400 font-bold">Braço extra?</p>
                    </div>
                  </div>
                  <button type="button" onClick={toggle('needsHelper')}
                    className={`w-12 h-6 rounded-full transition-all relative ${form.needsHelper ? 'bg-blue-600' : 'bg-slate-300'}`}>
                    <div className={`w-5 h-5 bg-white rounded-full shadow absolute top-0.5 transition-all ${form.needsHelper ? 'right-0.5' : 'left-0.5'}`}></div>
                  </button>
                </div>
                {form.needsHelper && (
                  <div className="flex items-center justify-center gap-3 animate-in slide-in-from-top-2 duration-300">
                    <button type="button" onClick={() => setForm({...form, helpersCount: Math.max(1, form.helpersCount - 1)})}
                      className="w-8 h-8 bg-white rounded-lg font-black text-blue-600 shadow-sm hover:bg-blue-50 transition-all">-</button>
                    <span className="w-8 text-center font-black text-lg text-blue-900">{form.helpersCount}</span>
                    <button type="button" onClick={() => setForm({...form, helpersCount: Math.min(4, form.helpersCount + 1)})}
                      className="w-8 h-8 bg-white rounded-lg font-black text-blue-600 shadow-sm hover:bg-blue-50 transition-all">+</button>
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-1 ml-1"><ArrowUpDown size={10} /> Andar</label>
                    <input type="number" placeholder="Térreo = 0" min="0" max="50"
                      className="tech-input-light"
                      value={form.floors} onChange={set('floors')} />
                  </div>
                  <div>
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-1 ml-1"><Building size={10} /> Elevador?</label>
                    <button type="button" onClick={toggle('hasElevator')}
                      className={`w-full p-3 rounded-xl border-2 font-black text-sm transition-all ${form.hasElevator ? 'border-green-500 bg-green-50 text-green-700' : 'border-slate-100 bg-slate-50/50 text-slate-500 hover:border-blue-300'}`}>
                      {form.hasElevator ? '✅ Sim' : '❌ Não'}
                    </button>
                  </div>
                </div>
                <div className={`p-4 rounded-[1.5rem] border-2 transition-all ${!form.hasLoadingZone ? 'border-amber-400 bg-amber-50' : 'border-slate-100 bg-slate-50/50'}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-base ${!form.hasLoadingZone ? 'bg-amber-500 text-white' : 'bg-white text-slate-400'}`}>🅿️</div>
                      <div>
                        <p className="font-black text-sm text-slate-800">Vaga para carga/descarga?</p>
                        <p className="text-[9px] text-slate-400 font-bold">Tem onde o motorista parar?</p>
                      </div>
                    </div>
                    <button type="button" onClick={toggle('hasLoadingZone')}
                      className={`w-12 h-6 rounded-full transition-all relative ${form.hasLoadingZone ? 'bg-green-500' : 'bg-amber-400'}`}>
                      <div className={`w-5 h-5 bg-white rounded-full shadow absolute top-0.5 transition-all ${form.hasLoadingZone ? 'right-0.5' : 'left-0.5'}`}></div>
                    </button>
                  </div>
                  {!form.hasLoadingZone && (
                    <p className="text-[9px] font-bold text-amber-600 mt-2.5 flex items-center gap-1">
                      ⚠️ Motorista saberá que não há vaga. Isso pode influenciar no valor do lance.
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-4 pt-3">
              <div>
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-1 ml-1"><Camera size={12} /> Fotos dos Itens (ajuda muito)</label>
                <div className="grid grid-cols-5 gap-2">
                  {photos.map((photo, i) => (
                    <div key={i} className="relative aspect-square rounded-xl overflow-hidden border-2 border-slate-200 group">
                      <img src={photo.url} alt={photo.name} className="w-full h-full object-cover" />
                      <button type="button" onClick={() => removePhoto(i)}
                        className="absolute top-0.5 right-0.5 w-5 h-5 bg-red-500 rounded-full text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all">
                        <X size={10} />
                      </button>
                    </div>
                  ))}
                  {photos.length < 5 && (
                    <button type="button" onClick={() => fileRef.current?.click()}
                      className="aspect-square rounded-[1rem] border-2 border-dashed border-slate-200 flex flex-col items-center justify-center hover:border-blue-400 hover:bg-blue-50 transition-all cursor-pointer">
                      <Camera size={20} className="text-slate-300" />
                      <span className="text-[7px] font-black text-slate-300 mt-1.5 uppercase">Adicionar</span>
                    </button>
                  )}
                </div>
                <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={handlePhotoUpload} />
              </div>

              <textarea placeholder="Observações importantes: Cuidados com a carga, horário específico, referência do local..."
                className="tech-input-light min-h-[80px] resize-none"
                rows={2} value={form.description} onChange={set('description')} />
            </div>
          </div>
          )}

          {step === 3 && (
            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="bg-white p-4 rounded-[1.5rem] border border-slate-100 shadow-lg">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-[9px] font-black uppercase tracking-widest text-slate-500">Qualidade do anúncio</span>
                  <span className={`text-[9px] font-black uppercase tracking-widest ${completionScore === 100 ? 'text-green-500' : 'text-blue-500'}`}>
                    {completionScore}% {completionScore === 100 ? 'PERFEITO!' : 'QUASE LÁ...'}
                  </span>
                </div>
                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div 
                    className={`h-full transition-all duration-1000 ease-out ${completionScore === 100 ? 'bg-green-500' : 'bg-blue-500'}`}
                    style={{width: `${completionScore}%`}}
                  ></div>
                </div>
                <p className="text-[8px] text-slate-400 mt-2.5 font-bold text-center italic">
                  {completionScore < 100 ? 'Complete todos os campos para atrair os melhores motoristas' : 'Anúncio de alta qualidade! As chances de fechar negócio são máximas.'}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <button type="button" onClick={() => setStep(2)}
                  className="col-span-1 bg-slate-100 text-slate-600 py-4 rounded-[1.5rem] font-black text-xs uppercase tracking-widest hover:bg-slate-200 transition-all active:scale-95 flex justify-center items-center">
                  Voltar
                </button>
                <button type="submit" disabled={loading}
                  className="col-span-2 bg-[#0F172A] text-white py-4 rounded-[1.5rem] font-black text-xs uppercase tracking-[0.2em] hover:bg-blue-600 hover:shadow-xl hover:shadow-blue-600/20 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-1.5 group">
                  {loading ? <><Loader2 size={20} className="animate-spin" /> ...</> : (
                    <>
                      <Zap size={18} className="text-blue-400 group-hover:animate-pulse" />
                      Publicar
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </form>

        <div className="mt-8 text-center">
          <p className="text-slate-300 text-[8px] font-black uppercase tracking-[0.4em] mb-3">Plataforma Segura & Intermediação Transparente</p>
          <div className="flex justify-center gap-6 opacity-30 grayscale hover:grayscale-0 transition-all">
             <Shield size={20} />
             <CheckCircle2 size={20} />
             <Trophy size={20} />
          </div>
        </div>
      </div>

      <style jsx>{`
        .tech-input-light {
          width: 100%;
          background: #F8FAFC;
          border: 2px solid #F1F5F9;
          border-radius: 1rem;
          padding: 0.8rem 1rem;
          color: #1E293B;
          font-weight: 800;
          outline: none;
          transition: all 0.3s;
          font-size: 14px;
        }
        .tech-input-light:focus {
          border-color: #3B82F6;
          background: white;
          box-shadow: 0 10px 25px -5px rgba(59,130,246,0.1);
        }
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        .animate-shimmer {
          animation: shimmer 2s infinite linear;
        }
      `}</style>
    </div>
  );
}

