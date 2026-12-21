import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Phone, MessageSquare, Navigation, Package, CheckCircle, Clock, Truck, ArrowLeft, Star, MapPin, Loader2, AlertTriangle, Share2, Shield, User } from 'lucide-react';
import { FreightService, AuthService } from '../services/api';
import { initSocket } from '../services/socket';
import { useToast } from '../components/Toast';
import 'leaflet/dist/leaflet.css';

// Fix leaflet default marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

// Vehicle-specific icons with animations and colors
const VEHICLE_CONFIG = {
  MOTO: { emoji: '🏍️', size: 40, label: 'Moto', color: '#f59e0b', animation: 'vroom 0.5s infinite alternate' },
  CARRO: { emoji: '🚗', size: 44, label: 'Carro', color: '#1877f2', animation: 'pulse 2s infinite' },
  CAMINHAO_P: { emoji: '🚐', size: 48, label: 'Van', color: '#8b5cf6', animation: 'truck-shake 1s infinite' },
  CAMINHAO_M: { emoji: '🚛', size: 50, label: 'Caminhão Médio', color: '#22c55e', animation: 'truck-bounce 1.5s infinite' },
  CAMINHAO_G: { emoji: '🚚', size: 52, label: 'Caminhão Grande', color: '#ef4444', animation: 'truck-heavy 2s infinite' },
};

function getDriverIcon(vehicleType) {
  const v = VEHICLE_CONFIG[vehicleType] || VEHICLE_CONFIG.CARRO;
  return new L.DivIcon({
    className: 'driver-marker',
    html: `<div style="background:${v.color}; width:${v.size}px; height:${v.size}px; border-radius:50%; border:4px solid white; box-shadow:0 4px 15px rgba(0,0,0,0.2); display:flex; align-items:center; justify-content:center; font-size:${Math.floor(v.size * 0.45)}px; animation:${v.animation};">${v.emoji}</div>`,
    iconSize: [v.size, v.size],
    iconAnchor: [v.size / 2, v.size / 2],
  });
}

const originIcon = new L.DivIcon({
  className: 'origin-marker',
  html: '<div style="background:#22c55e; width:16px; height:16px; border-radius:50%; border:3px solid white; box-shadow:0 2px 10px rgba(34,197,94,0.5);"></div>',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

const destIcon = new L.DivIcon({
  className: 'dest-marker',
  html: '<div style="background:#ef4444; width:16px; height:16px; border-radius:50%; border:3px solid white; box-shadow:0 2px 10px rgba(239,68,68,0.5);"></div>',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

const myLocationIcon = new L.DivIcon({
  className: 'my-location-marker',
  html: '<div style="background:#6366f1; width:20px; height:20px; border-radius:50%; border:4px solid white; box-shadow:0 0 0 6px rgba(99,102,241,0.2), 0 2px 10px rgba(99,102,241,0.5);"></div>',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

const STATUS_STEPS = [
  { key: 'aceito', label: 'Aceito', icon: CheckCircle, color: '#3b82f6' },
  { key: 'buscando', label: 'A caminho', icon: Truck, color: '#f59e0b' },
  { key: 'em_transito', label: 'Em transito', icon: Navigation, color: '#8b5cf6' },
  { key: 'entregue', label: 'Entregue', icon: Package, color: '#22c55e' },
];

function FitBounds({ positions }) {
  const map = useMap();
  useEffect(() => {
    if (positions.length >= 2) {
      const validPositions = positions.filter(p => p && p[0] && p[1]);
      if (validPositions.length >= 2) {
        const bounds = L.latLngBounds(validPositions);
        map.fitBounds(bounds, { padding: [60, 60] });
      }
    }
  }, [map, positions]);
  return null;
}

// Geocode via Nominatim (free, OpenStreetMap)
async function geocodeAddress(address) {
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(address)}&format=json&limit=1`);
    const data = await res.json();
    if (data.length > 0) {
      return [parseFloat(data[0].lat), parseFloat(data[0].lon)];
    }
  } catch { /* ignore geocode/location lookup failures */ }
  // Fallback: Sao Paulo
  return [-23.5505, -46.6333];
}

export default function AcompanharEntrega() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [freight, setFreight] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pin, setPin] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // GPS states
  const [driverPos, setDriverPos] = useState(null);
  const [myPos, setMyPos] = useState(null);
  const [originPos, setOriginPos] = useState(null);
  const [destPos, setDestPos] = useState(null);
  const [gpsActive, setGpsActive] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);

  const watchIdRef = useRef(null);
      const currentPosRef = useRef(null);

  const currentUser = AuthService.getUser();
  const freightId = freight?.id;
  const fromAddress = freight?.fromAddress;
  const toAddress = freight?.toAddress;
  const isDriver = freight?.delivery?.driverId === currentUser?.id;
  const isActive = freight?.status === 'aceito' || freight?.status === 'buscando' || freight?.status === 'em_transito';

  const loadFreight = useCallback(async () => {
    try {
      setLoading(true);
      if (id) {
        const data = await FreightService.getById(id);
        setFreight(data);
      }
    } catch {
      setError('Frete nao encontrado');
    } finally {
      setLoading(false);
    }
  }, [id]);

  // Load freight data
  useEffect(() => {
    loadFreight();
    const interval = setInterval(loadFreight, 30000); // Refresh freight every 30s
    return () => clearInterval(interval);
  }, [id, loadFreight]);

  // Geocode addresses when freight loads
  useEffect(() => {
    if (fromAddress && toAddress) {
      geocodeAddress(fromAddress).then(setOriginPos);
      geocodeAddress(toAddress).then(setDestPos);
    }
  }, [fromAddress, toAddress]);

  // MOTORISTA: Watch GPS and send location IN REAL TIME via Socket.io
  useEffect(() => {
    if (!isDriver || !isActive || !freightId) return;

    const socket = initSocket();
    if (!navigator.geolocation) {
      console.warn('Geolocation nao suportada');
      return;
    }

    // Watch position continuously
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const coords = [pos.coords.latitude, pos.coords.longitude];
        const locationData = {
          freightId,
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          heading: pos.coords.heading || 0,
          speed: pos.coords.speed || 0,
        };
        currentPosRef.current = locationData;
        setMyPos(coords);
        setDriverPos(coords);
        setGpsActive(true);
        setLastUpdate(new Date());

        // Envia LOCALIZACAO EM TEMPO REAL via Socket.io
        socket.emit('driver:send-location', locationData);
      },
      (err) => {
        console.warn('GPS error:', err.message);
        setGpsActive(false);
      },
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 10000 }
    );

    return () => {
      if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current);
    };
  }, [freightId, isDriver, isActive]);

  // CLIENTE: Recebe localizacao IN REAL TIME via Socket.io
  useEffect(() => {
    if (isDriver || !isActive || !freightId) return;

    const socket = initSocket();

    // Entra na sala do frete para receber localizacao
    socket.emit('client:join-freight', freightId);

    // Ouve a localizacao do motorista em tempo real
    const handleReceiveLocation = (locationData) => {
      setDriverPos([locationData.lat, locationData.lng]);
      setLastUpdate(new Date(locationData.updatedAt));
      setGpsActive(true);
    };

    socket.on('client:receive-location', handleReceiveLocation);

    // Tambem busca a localizacao inicial (se houver)
    (async () => {
      try {
        const loc = await FreightService.getLocation(freightId);
        if (loc.available) {
          setDriverPos([loc.lat, loc.lng]);
          setLastUpdate(new Date(loc.updatedAt));
          setGpsActive(true);
        }
      } catch {
        // ignore initial location fetch errors
      }
    })();

    // Pega a posicao do cliente
    navigator.geolocation?.getCurrentPosition(
      (pos) => setMyPos([pos.coords.latitude, pos.coords.longitude]),
      () => {
        // ignore client geolocation denial
      },
      { enableHighAccuracy: true }
    );

    return () => {
      socket.off('client:receive-location', handleReceiveLocation);
    };
  }, [freightId, isDriver, isActive]);

  const handleUpdateStatus = async (nextStatus) => {
    try {
      setUpdatingStatus(true);
      await FreightService.updateStatus(freight.id, nextStatus, pin);
      toast.success(`Status atualizado para: ${nextStatus}`);
      setPin('');
      loadFreight();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro ao atualizar status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const _renderActionButtons = () => {
    if (!isDriver) return null;

    const status = freight.delivery?.status || freight.status;

    if (status === 'aceito') {
      return (
        <button
          onClick={() => handleUpdateStatus('buscando')}
          disabled={updatingStatus}
          className="w-full bg-orange-500 text-white p-5 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center justify-center gap-3 hover:bg-orange-600 transition-all shadow-lg"
        >
          {updatingStatus ? <Loader2 className="animate-spin" /> : <><Truck size={18} /> Iniciar Coleta</>}
        </button>
      );
    }

    if (status === 'buscando') {
      return (
        <div className="space-y-4">
          <div className="bg-orange-50 border-2 border-orange-100 p-5 rounded-2xl">
            <p className="text-[10px] font-black text-orange-600 uppercase tracking-widest mb-3">🔒 Digite o PIN de Coleta (Peça ao cliente)</p>
            <input
              type="text"
              maxLength={4}
              placeholder="0000"
              value={pin}
              onChange={e => setPin(e.target.value.replace(/\D/g, ''))}
              className="w-full bg-white border-2 border-orange-200 p-4 rounded-xl text-center font-black text-2xl tracking-[0.5em] focus:border-orange-500 outline-none transition-all"
            />
          </div>
          <button
            onClick={() => handleUpdateStatus('em_transito')}
            disabled={updatingStatus || pin.length < 4}
            className="w-full bg-blue-600 text-white p-5 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center justify-center gap-3 hover:bg-blue-700 transition-all disabled:opacity-50 shadow-lg"
          >
            {updatingStatus ? <Loader2 className="animate-spin" /> : <><Navigation size={18} /> Confirmar PIN e Iniciar Viagem</>}
          </button>
        </div>
      );
    }

    if (status === 'em_transito') {
      return (
        <div className="space-y-4">
          <div className="bg-green-50 border-2 border-green-100 p-5 rounded-2xl">
            <p className="text-[10px] font-black text-green-600 uppercase tracking-widest mb-3">🔒 Digite o PIN de Entrega (Peça ao cliente)</p>
            <input
              type="text"
              maxLength={4}
              placeholder="0000"
              value={pin}
              onChange={e => setPin(e.target.value.replace(/\D/g, ''))}
              className="w-full bg-white border-2 border-green-200 p-4 rounded-xl text-center font-black text-2xl tracking-[0.5em] focus:border-green-500 outline-none transition-all"
            />
          </div>
          <button
            onClick={() => handleUpdateStatus('entregue')}
            disabled={updatingStatus || pin.length < 4}
            className="w-full bg-green-600 text-white p-5 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center justify-center gap-3 hover:bg-green-700 transition-all disabled:opacity-50 shadow-lg"
          >
            {updatingStatus ? <Loader2 className="animate-spin" /> : <><CheckCircle size={18} /> Confirmar PIN e Finalizar</>}
          </button>
        </div>
      );
    }

    return null;
  };

  const _renderClientPins = () => {
    if (isDriver || !isActive) return null;

    const status = freight.delivery?.status || freight.status;

    return (
      <div className="bg-slate-900 text-white p-6 rounded-[2rem] mb-5 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <Shield size={80} />
        </div>
        <h4 className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-4 flex items-center gap-2">
          <Shield size={12} /> Segurança da Carga
        </h4>
        
        <div className="grid grid-cols-2 gap-4">
          <div className={`p-4 rounded-2xl border-2 transition-all ${status === 'buscando' ? 'border-blue-500 bg-blue-500/10' : 'border-slate-800 bg-slate-800/50 opacity-50'}`}>
            <p className="text-[8px] font-black uppercase tracking-widest text-slate-400 mb-1">PIN de Coleta</p>
            <p className="text-2xl font-black tracking-widest text-white">{freight.delivery?.pickupCode || '----'}</p>
            <p className="text-[7px] font-bold text-slate-500 mt-2">Informe ao motorista quando ele chegar</p>
          </div>
          <div className={`p-4 rounded-2xl border-2 transition-all ${status === 'em_transito' ? 'border-green-500 bg-green-500/10' : 'border-slate-800 bg-slate-800/50 opacity-50'}`}>
            <p className="text-[8px] font-black uppercase tracking-widest text-slate-400 mb-1">PIN de Entrega</p>
            <p className="text-2xl font-black tracking-widest text-white">{freight.delivery?.deliveryCode || '----'}</p>
            <p className="text-[7px] font-bold text-slate-500 mt-2">Informe ao motorista ao receber a carga</p>
          </div>
        </div>
      </div>
    );
  };

  const handleShareTracking = async () => {
    try {
      const res = await FreightService.shareTracking(freight.id);
      const shareUrl = `${window.location.origin}${res.url}`;
      
      const message = `📍 Acompanhe minha entrega em tempo real!\n🚚 ${freight.fromAddress} → ${freight.toAddress}\n📦 ${freight.itemType}\n👉 ${shareUrl}`;
      const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
      
      window.open(whatsappUrl, '_blank');
      toast.success('Link de rastreamento gerado!');
    } catch {
      toast.error('Erro ao gerar link de compartilhamento');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <Loader2 className="text-blue-600 animate-spin mx-auto mb-4" size={48} />
          <p className="text-slate-500 font-bold">Carregando rastreamento...</p>
        </div>
      </div>
    );
  }

  if (error || !freight) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 page-fade">
        <div className="text-center bg-white p-10 rounded-3xl shadow-xl">
          <Package size={48} className="mx-auto mb-4 text-slate-300" />
          <h2 className="text-2xl font-black mb-2">Frete nao encontrado</h2>
          <p className="text-slate-400 mb-6">O frete pode ter sido removido ou o link esta incorreto.</p>
          <button onClick={() => navigate('/dashboard')} className="bg-blue-600 text-white px-8 py-3 rounded-2xl font-bold hover:bg-blue-700 transition-all">
            Voltar ao Dashboard
          </button>
        </div>
      </div>
    );
  }

  const currentStep = STATUS_STEPS.findIndex(s => s.key === (freight.delivery?.status || freight.status));
  const driver = freight.delivery?.driver;
  const mapCenter = driverPos || originPos || [-23.5505, -46.6333];
  const allPositions = [originPos, destPos, driverPos, myPos].filter(p => p);

  const timeSinceUpdate = lastUpdate
    ? Math.round((Date.now() - lastUpdate.getTime()) / 1000)
    : null;

  return (
    <div className="min-h-screen bg-slate-100 page-fade">
      {/* MAP */}
      <div className="relative" style={{ height: '70vh' }}>
        <MapContainer center={mapCenter} zoom={14} style={{ height: '100%', width: '100%' }} zoomControl={false}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          
          {allPositions.length >= 2 && <FitBounds positions={allPositions} />}

          {/* Route line */}
          {originPos && destPos && (
            <Polyline
              positions={[originPos, destPos]}
              pathOptions={{ color: '#1877f2', weight: 4, opacity: 0.6, dashArray: isActive ? null : '10 10' }}
            />
          )}

          {/* Driver path (if we have driver position) */}
          {driverPos && originPos && (freight.status === 'buscando') && (
            <Polyline positions={[driverPos, originPos]} pathOptions={{ color: '#f59e0b', weight: 3, opacity: 0.8 }} />
          )}
          {driverPos && destPos && (freight.status === 'em_transito') && (
            <Polyline positions={[driverPos, destPos]} pathOptions={{ color: '#8b5cf6', weight: 3, opacity: 0.8 }} />
          )}

          {/* Origin marker */}
          {originPos && (
            <Marker position={originPos} icon={originIcon}>
              <Popup><strong>Origem</strong><br/>{freight.fromAddress}</Popup>
            </Marker>
          )}

          {/* Destination marker */}
          {destPos && (
            <Marker position={destPos} icon={destIcon}>
              <Popup><strong>Destino</strong><br/>{freight.toAddress}</Popup>
            </Marker>
          )}

          {/* Driver marker (real GPS) */}
          {driverPos && isActive && (
            <Marker position={driverPos} icon={getDriverIcon(freight.vehicleType)}>
              <Popup><strong>{(VEHICLE_CONFIG[freight.vehicleType] || VEHICLE_CONFIG.CARRO).label}</strong><br/>{driver?.name || 'A caminho'}</Popup>
            </Marker>
          )}

          {/* My location (if client) */}
          {!isDriver && myPos && (
            <Marker position={myPos} icon={myLocationIcon}>
              <Popup><strong>Voce esta aqui</strong></Popup>
            </Marker>
          )}
        </MapContainer>

        {/* Back button */}
        <button onClick={() => navigate(-1)} className="absolute top-4 left-4 z-[1000] bg-white/90 backdrop-blur-md p-3 rounded-2xl shadow-lg hover:bg-white transition-all active:scale-95">
          <ArrowLeft size={24} />
        </button>

        {/* GPS Status badge */}
        <div className="absolute top-4 right-4 z-[1000] bg-white/90 backdrop-blur-md px-4 py-2.5 rounded-2xl shadow-lg">
          <div className="flex items-center gap-2">
            <div className={`w-2.5 h-2.5 rounded-full ${gpsActive ? 'bg-green-500 animate-pulse' : 'bg-red-400'}`}></div>
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-700">
              {gpsActive ? 'GPS ATIVO' : 'SEM SINAL'}
            </span>
          </div>
          {timeSinceUpdate !== null && gpsActive && (
            <p className="text-[9px] text-slate-400 font-bold mt-0.5">
              Atualizado ha {timeSinceUpdate < 60 ? `${timeSinceUpdate}s` : `${Math.round(timeSinceUpdate / 60)}min`}
            </p>
          )}
        </div>

        {/* Driver sending GPS indicator */}
        {isDriver && isActive && (
          <div className="absolute bottom-12 left-1/2 -translate-x-1/2 z-[1000] bg-blue-600 text-white px-6 py-3 rounded-2xl shadow-xl flex items-center gap-3">
            <div className="w-3 h-3 bg-white rounded-full animate-pulse"></div>
            <span className="text-sm font-black">Compartilhando localizacao com o cliente</span>
          </div>
        )}
      </div>

      {/* BOTTOM SHEET COMPACTO */}
      <div className="relative -mt-8 bg-white rounded-t-[2rem] shadow-2xl p-6">
        <div className="flex justify-center mb-4">
          <div className="w-10 h-1.5 bg-slate-200 rounded-full"></div>
        </div>

        {/* INFO DO FRETE COMPACTO */}
        <div className="bg-slate-50 rounded-2xl p-4 mb-4">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <p className="font-bold text-slate-800">{freight.itemType}</p>
              <div className="flex items-center gap-1 mt-1 text-xs text-slate-500">
                <MapPin size={12} className="text-green-500 shrink-0" />
                <span className="truncate">{freight.fromAddress}</span>
                <span className="text-slate-300">→</span>
                <MapPin size={12} className="text-red-500 shrink-0" />
                <span className="truncate">{freight.toAddress}</span>
              </div>
            </div>
            <div className="text-right ml-3">
              <p className="text-lg font-black text-blue-600">
                R$ {((freight.price || 0) / 100).toFixed(2)}
              </p>
            </div>
          </div>
        </div>

        {/* BOTÕES DE AÇÃO COMPACTOS (Navegação + Compartilhar) */}
        {isActive && (
          <div className="flex gap-2 mb-4">
            {originPos && (
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${originPos[0]},${originPos[1]}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 bg-slate-100 text-slate-700 p-3 rounded-xl font-bold text-xs text-center hover:bg-slate-200 transition-all"
              >
                Google Maps
              </a>
            )}
            {originPos && (
              <a
                href={`https://waze.com/ul?ll=${originPos[0]},${originPos[1]}&navigate=yes`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 bg-slate-100 text-slate-700 p-3 rounded-xl font-bold text-xs text-center hover:bg-slate-200 transition-all"
              >
                Waze
              </a>
            )}
            <button
              onClick={handleShareTracking}
              className="bg-green-100 text-green-700 p-3 rounded-xl font-bold text-xs hover:bg-green-200 transition-all"
            >
              Compartilhar
            </button>
          </div>
        )}

        {/* TIMELINE DE STATUS SIMPLES */}
        <div className="flex items-center justify-between mb-4">
          {STATUS_STEPS.map((step, i) => {
            const isCompleted = i <= currentStep;
            const isCurrent = i === currentStep;
            const StepIcon = step.icon;
            return (
              <div key={step.key} className="flex-1 flex flex-col items-center">
                {i > 0 && <div className={`absolute top-2 -left-1/2 w-full h-0.5 ${isCompleted ? 'bg-blue-500' : 'bg-slate-200'}`}></div>}
                <div className={`w-8 h-8 rounded-full flex items-center justify-center z-10 ${
                  isCurrent ? 'bg-blue-600 text-white scale-110' : isCompleted ? 'bg-blue-500 text-white' : 'bg-slate-100 text-slate-400'
                }`}>
                  <StepIcon size={14} />
                </div>
                <span className={`text-[10px] font-bold mt-1 ${isCurrent ? 'text-blue-600' : 'text-slate-400'}`}>
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* INFO DO MOTORISTA (se houver) */}
        {driver && (
          <div className="flex items-center gap-4 mb-5">
            <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center">
              <User size={24} className="text-slate-600" />
            </div>
            <div className="flex-1">
              <p className="font-bold text-slate-800">{driver.name}</p>
              <p className="text-sm text-slate-500">
                {(VEHICLE_CONFIG[freight.vehicleType] || VEHICLE_CONFIG.CARRO).label}
              </p>
            </div>
            <div className="flex gap-2">
              {driver.phone && (
                <a href={`tel:${driver.phone}`} className="w-10 h-10 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center">
                  <Phone size={18} />
                </a>
              )}
              <button onClick={() => navigate(`/chat/${freight.id}`)} className="w-10 h-10 bg-green-100 text-green-600 rounded-full flex items-center justify-center">
                <MessageSquare size={18} />
              </button>
            </div>
          </div>
        )}

        {/* PINs DO CLIENTE (se for cliente) */}
        {!isDriver && isActive && (
          <div className="grid grid-cols-2 gap-3 mb-5">
            <div className={`p-4 rounded-xl border-2 ${(freight.delivery?.status || freight.status) === 'buscando' ? 'border-blue-500 bg-blue-50' : 'border-slate-200 bg-slate-50'}`}>
              <p className="text-[10px] font-bold text-slate-500 mb-1">PIN Coleta</p>
              <p className="text-xl font-black text-slate-800">{freight.delivery?.pickupCode || '----'}</p>
            </div>
            <div className={`p-4 rounded-xl border-2 ${(freight.delivery?.status || freight.status) === 'em_transito' ? 'border-green-500 bg-green-50' : 'border-slate-200 bg-slate-50'}`}>
              <p className="text-[10px] font-bold text-slate-500 mb-1">PIN Entrega</p>
              <p className="text-xl font-black text-slate-800">{freight.delivery?.deliveryCode || '----'}</p>
            </div>
          </div>
        )}

        {/* AÇÕES DO MOTORISTA */}
        {isDriver && isActive && (
          <div className="space-y-3 mb-5">
            {(freight.delivery?.status || freight.status) === 'aceito' && (
              <button
                onClick={() => handleUpdateStatus('buscando')}
                disabled={updatingStatus}
                className="w-full bg-orange-500 text-white py-4 rounded-2xl font-black text-sm flex items-center justify-center gap-2"
              >
                {updatingStatus ? <Loader2 className="animate-spin" /> : <Truck size={18} />}
                Iniciar Coleta
              </button>
            )}
            {(freight.delivery?.status || freight.status) === 'buscando' && (
              <div className="space-y-3">
                <input
                  type="text"
                  maxLength={4}
                  placeholder="PIN Coleta"
                  value={pin}
                  onChange={e => setPin(e.target.value.replace(/\D/g, ''))}
                  className="w-full bg-white border-2 border-orange-200 p-3 rounded-xl text-center font-black text-xl tracking-widest focus:border-orange-500 outline-none"
                />
                <button
                  onClick={() => handleUpdateStatus('em_transito')}
                  disabled={updatingStatus || pin.length < 4}
                  className="w-full bg-blue-600 text-white py-4 rounded-2xl font-black text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {updatingStatus ? <Loader2 className="animate-spin" /> : <Navigation size={18} />}
                  Confirmar PIN e Iniciar Viagem
                </button>
              </div>
            )}
            {(freight.delivery?.status || freight.status) === 'em_transito' && (
              <div className="space-y-3">
                <input
                  type="text"
                  maxLength={4}
                  placeholder="PIN Entrega"
                  value={pin}
                  onChange={e => setPin(e.target.value.replace(/\D/g, ''))}
                  className="w-full bg-white border-2 border-green-200 p-3 rounded-xl text-center font-black text-xl tracking-widest focus:border-green-500 outline-none"
                />
                <button
                  onClick={() => handleUpdateStatus('entregue')}
                  disabled={updatingStatus || pin.length < 4}
                  className="w-full bg-green-600 text-white py-4 rounded-2xl font-black text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {updatingStatus ? <Loader2 className="animate-spin" /> : <CheckCircle size={18} />}
                  Confirmar PIN e Finalizar
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(24,119,242,0.5); }
          50% { box-shadow: 0 0 0 12px rgba(24,119,242,0); }
        }
        @keyframes vroom {
          from { transform: translateX(-2px); }
          to { transform: translateX(2px); }
        }
        @keyframes truck-shake {
          0%, 100% { transform: rotate(-1deg); }
          50% { transform: rotate(1deg); }
        }
        @keyframes truck-bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-3px); }
        }
        @keyframes truck-heavy {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.05); }
        }
      `}</style>
    </div>
  );
}


