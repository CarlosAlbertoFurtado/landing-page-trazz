import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, MapPin, Loader2, Navigation, Package, Users, Clock, Zap, ArrowRight, RefreshCw } from 'lucide-react';
import { FreightService } from '../services/api';
import { useToast } from '../components/Toast';

export default function BuscarFretes() {
  const navigate = useNavigate();
  const toast = useToast();
  const [freights, setFreights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [nearbyActive, setNearbyActive] = useState(false);
  const [coords, setCoords] = useState(null);
  const [vehicleFilter, setVehicleFilter] = useState('');
  const loadFreights = useCallback(async (customCoords = null) => {
    try {
      setLoading(true);
      const params = { status: 'aberto', limit: 50 };
      
      if (customCoords) {
        params.lat = customCoords.lat;
        params.lng = customCoords.lng;
        params.radiusKm = 15;
      }

      if (vehicleFilter) {
        params.vehicleType = vehicleFilter;
      }

      const res = await FreightService.list(params);
      
      const sorted = (res.data || []).sort((a, b) => {
        if (customCoords) {
          return (a.distanceFromMe || 999) - (b.distanceFromMe || 999);
        }
        const aUrgent = a.urgency === 'urgente' || a.isFlashDeal;
        const bUrgent = b.urgency === 'urgente' || b.isFlashDeal;
        if (aUrgent && !bUrgent) return -1;
        if (!aUrgent && bUrgent) return 1;
        return 0;
      });
      setFreights(sorted);
    } catch {
      setFreights([]);
    } finally {
      setLoading(false);
    }
  }, [vehicleFilter]);

  useEffect(() => { loadFreights(); }, [loadFreights]);

  const handleNearbySearch = () => {
    if (nearbyActive) {
      setNearbyActive(false);
      setCoords(null);
      loadFreights();
      return;
    }

    if (!navigator.geolocation) {
      toast.error("GPS não suportado pelo navegador");
      return;
    }

    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const newCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCoords(newCoords);
        setNearbyActive(true);
        loadFreights(newCoords);
        toast.success("Buscando serviços em um raio de 15km 📍");
      },
      () => {
        toast.error("Erro ao obter localização. Verifique as permissões do GPS.");
        setLoading(false);
      },
      { enableHighAccuracy: true }
    );
  };

  const filtered = search
    ? freights.filter(f => 
        f.itemType?.toLowerCase().includes(search.toLowerCase()) ||
        f.fromAddress?.toLowerCase().includes(search.toLowerCase()) ||
        f.toAddress?.toLowerCase().includes(search.toLowerCase())
      )
    : freights;

  const vehicleTypes = [
    { value: '', label: 'Todos' },
    { value: 'MOTO', label: 'Moto' },
    { value: 'CARRO', label: 'Carro' },
    { value: 'CAMINHAO_P', label: 'Caminhão P' },
    { value: 'CAMINHAO_M', label: 'Caminhão M' },
    { value: 'CAMINHAO_G', label: 'Caminhão G' },
  ];

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto page-fade">
      <div className="mb-4">
        <h1 className="text-2xl sm:text-3xl font-black italic tracking-tighter">Fretes disponíveis</h1>
        <p className="text-slate-500 text-xs sm:text-sm font-bold mt-1">{filtered.length} fretes encontrados</p>
      </div>

      <div className="flex flex-col gap-3 mb-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Buscar por tipo, cidade, bairro..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-3 rounded-xl border-2 border-slate-200 focus:border-blue-500 focus:outline-none font-medium text-sm transition-all bg-slate-50 focus:bg-white"
          />
        </div>

        <div className="flex gap-2">
          <button 
            onClick={handleNearbySearch}
            className={`flex-1 px-3 py-3 rounded-xl font-black flex items-center justify-center gap-1.5 transition-all text-xs uppercase tracking-widest ${
              nearbyActive 
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20' 
                : 'bg-slate-100 text-slate-500 border border-slate-200 hover:border-blue-400 hover:text-blue-500'
          }`}
          >
            <Navigation size={14} className={nearbyActive ? 'animate-pulse' : ''} />
            {nearbyActive ? 'GPS: LIGADO' : 'Perto de mim'}
          </button>

          <button 
            onClick={() => loadFreights(coords)} 
            className="bg-slate-900 text-white px-4 py-3 rounded-xl font-black hover:scale-105 transition-all flex items-center gap-1.5 text-xs"
          >
            <RefreshCw size={14} /> Atualizar
          </button>
        </div>
      </div>

      {/* Filtro por veículo */}
      <div className="flex gap-1.5 mb-4 flex-wrap">
        {vehicleTypes.map(v => (
          <button
            key={v.value}
            onClick={() => { setVehicleFilter(v.value); setTimeout(() => loadFreights(coords), 100); }}
            className={`px-2.5 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${
              vehicleFilter === v.value 
                ? 'bg-blue-600 text-white' 
                : 'bg-slate-100 text-slate-500 border border-slate-200 hover:border-blue-400 hover:text-blue-500'
            }`}
          >
            {v.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-12">
          <Loader2 className="text-blue-600 animate-spin mx-auto mb-3" size={32} />
          <p className="text-slate-500 font-bold text-sm">Buscando fretes...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-4xl mb-3">📭</p>
          <p className="text-slate-500 font-bold text-lg">Nenhum frete disponível</p>
          <p className="text-slate-400 mt-1.5 text-sm">Volte em breve — novos fretes aparecem a todo momento</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {filtered.map((f, i) => {
            const isUrgent = f.urgency === 'urgente' || f.isFlashDeal;
            return (
              <div
                key={f.id || i}
                onClick={() => navigate(`/frete/${f.id}`)}
                className={`bg-white p-4 rounded-xl shadow-md border cursor-pointer hover:shadow-lg hover:-translate-y-0.5 transition-all group ${
                  isUrgent ? 'border-orange-200 shadow-orange-50/30' : 'border-slate-100'
                }`}
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg transition-all ${
                    isUrgent 
                      ? 'bg-orange-50 group-hover:bg-orange-500 group-hover:text-white' 
                      : 'bg-blue-50 group-hover:bg-blue-600 group-hover:text-white'
                  }`}>
                    {isUrgent ? <Zap size={18} className="text-orange-500 group-hover:text-white" /> : '📦'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-black text-sm truncate">{f.itemType}</h3>
                    <div className="flex flex-wrap items-center gap-1 mt-0.5">
                      {isUrgent && (
                        <span className="bg-orange-50 text-orange-600 text-[8px] font-black px-1.5 py-0.5 rounded-full uppercase border border-orange-200">
                          🚀 URGENTE
                        </span>
                      )}
                      {f.helpersNeeded > 0 && (
                        <span className="bg-blue-50 text-blue-600 text-[8px] font-black px-1.5 py-0.5 rounded-full uppercase border border-blue-200">
                          👷 {f.helpersNeeded}
                        </span>
                      )}
                      {f.distanceFromMe && (
                        <span className="bg-green-50 text-green-600 text-[8px] font-black px-1.5 py-0.5 rounded-full uppercase border border-green-200">
                          📍 {f.distanceFromMe}km
                        </span>
                      )}
                      <span className={`text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-md ${
                        f.status === 'aberto' ? 'bg-green-50 text-green-600' : 'bg-slate-100 text-slate-500'
                      }`}>{f.status}</span>
                    </div>
                  </div>
                </div>
                <div className="space-y-1.5 text-xs text-slate-600">
                  <div className="flex items-center gap-1.5">
                    <MapPin size={12} className="text-blue-500 flex-shrink-0" />
                    <span className="truncate">{f.fromAddress?.substring(0, 35)}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <MapPin size={12} className="text-green-500 flex-shrink-0" />
                    <span className="truncate">{f.toAddress?.substring(0, 35)}</span>
                  </div>
                </div>

                {/* Alertas úteis para o motorista */}
                {(f.description?.includes('SEM VAGA') || f.distanceKm > 30) && (
                  <div className="flex flex-wrap gap-1 mt-2.5">
                    {f.description?.includes('SEM VAGA') && (
                      <span className="bg-amber-50 text-amber-600 text-[7px] font-black px-1.5 py-0.5 rounded-full border border-amber-200">
                        🅿️ Sem vaga
                      </span>
                    )}
                    {f.distanceKm > 30 && (
                      <span className="bg-blue-50 text-blue-600 text-[7px] font-black px-1.5 py-0.5 rounded-full border border-blue-200">
                        🛣️ Pode ter pedágio
                      </span>
                    )}
                  </div>
                )}

                <div className="flex justify-between items-center mt-3 pt-3 border-t border-slate-100">
                  <div>
                    <span className="text-lg font-black text-blue-600">R$ {(f.price / 100).toFixed(0)}</span>
                    {f.distanceKm > 0 && (
                      <span className="text-[9px] text-slate-400 font-bold ml-1.5">📏 {f.distanceKm}km</span>
                    )}
                  </div>
                  <span className="text-[8px] text-slate-400 font-bold uppercase">
                    {f.vehicleType?.replace(/_/g, ' ')}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
