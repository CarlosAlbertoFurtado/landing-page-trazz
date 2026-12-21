import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Phone, MessageSquare, ArrowLeft, Star, MapPin, Loader2, AlertTriangle } from 'lucide-react';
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

// Vehicle-specific minimal icons
const VEHICLE_CONFIG = {
  MOTO: { emoji: '🏍️', size: 40, color: '#f59e0b' },
  CARRO: { emoji: '🚗', size: 44, color: '#1877f2' },
  CAMINHAO_P: { emoji: '🚐', size: 48, color: '#8b5cf6' },
  CAMINHAO_M: { emoji: '🚛', size: 50, color: '#22c55e' },
  CAMINHAO_G: { emoji: '🚚', size: 52, color: '#ef4444' },
};

function getDriverIcon(vehicleType) {
  const v = VEHICLE_CONFIG[vehicleType] || VEHICLE_CONFIG.CARRO;
  return new L.DivIcon({
    className: 'driver-marker',
    html: `<div style="background:${v.color}; width:${v.size}px; height:${v.size}px; border-radius:50%; border:4px solid white; box-shadow:0 4px 15px rgba(0,0,0,0.2); display:flex; align-items:center; justify-content:center; font-size:${Math.floor(v.size * 0.45)}px;">${v.emoji}</div>`,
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
  html: '<div style="background:#ef4444; width:16px; height:16px; border-radius:50%; border:3px solid white; box-shadow:0 2px 10px rgba(239,68,64,0.5);"></div>',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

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

export default function AcompanharEntregaMinimal() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [freight, setFreight] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pin, setPin] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [driverPos, setDriverPos] = useState(null);
    const [originPos, setOriginPos] = useState(null);
  const [destPos, setDestPos] = useState(null);
  const watchIdRef = useRef(null);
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
      // ignore load failures for now
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadFreight();
    const interval = setInterval(loadFreight, 30000);
    return () => clearInterval(interval);
  }, [id, loadFreight]);

  useEffect(() => {
    if (fromAddress && toAddress) {
      geocodeAddress(fromAddress).then(setOriginPos);
      geocodeAddress(toAddress).then(setDestPos);
    }
  }, [fromAddress, toAddress]);

  useEffect(() => {
    if (!isDriver || !isActive || !freightId) return;

    const socket = initSocket();
    if (!navigator.geolocation) return;

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const coords = [pos.coords.latitude, pos.coords.longitude];
        const locationData = {
          freightId,
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setDriverPos(coords);
        socket.emit('driver:send-location', locationData);
      },
      () => {
        // ignore gps stream failures
      },
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 10000 }
    );

    return () => {
      if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current);
    };
  }, [freightId, isDriver, isActive]);

  useEffect(() => {
    if (isDriver || !isActive || !freightId) return;

    const socket = initSocket();
    socket.emit('client:join-freight', freightId);

    const handleReceiveLocation = (locationData) => {
      setDriverPos([locationData.lat, locationData.lng]);
    };
    socket.on('client:receive-location', handleReceiveLocation);

    (async () => {
      try {
        const loc = await FreightService.getLocation(freightId);
        if (loc.available) {
          setDriverPos([loc.lat, loc.lng]);
        }
      } catch {
        // ignore initial location fetch errors
      }
    })();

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

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <Loader2 className="text-blue-600 animate-spin mx-auto mb-4" size={40} />
          <p className="text-slate-500 font-medium">Carregando...</p>
        </div>
      </div>
    );
  }

  if (!freight) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center bg-white p-10 rounded-3xl shadow-xl">
          <h2 className="text-2xl font-black mb-2">Frete não encontrado</h2>
          <button onClick={() => navigate('/dashboard')} className="bg-blue-600 text-white px-8 py-3 rounded-2xl font-bold hover:bg-blue-700 transition-all">
            Voltar
          </button>
        </div>
      </div>
    );
  }

  const driver = freight.delivery?.driver;
  const mapCenter = driverPos || originPos || [-23.5505, -46.6333];
  const allPositions = [originPos, destPos, driverPos].filter(p => p);
  const status = freight.delivery?.status || freight.status;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* MAPA 90% DA TELA */}
      <div className="relative" style={{ height: '70vh' }}>
        <MapContainer center={mapCenter} zoom={14} style={{ height: '100%', width: '100%' }} zoomControl={false}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {allPositions.length >= 2 && <FitBounds positions={allPositions} />}
          
          {originPos && destPos && (
            <Polyline positions={[originPos, destPos]} pathOptions={{ color: '#1877f2', weight: 4, opacity: 0.6 }} />
          )}

          {originPos && <Marker position={originPos} icon={originIcon}><Popup><strong>Origem</strong><br/>{freight.fromAddress}</Popup></Marker>}
          {destPos && <Marker position={destPos} icon={destIcon}><Popup><strong>Destino</strong><br/>{freight.toAddress}</Popup></Marker>}
          {driverPos && isActive && <Marker position={driverPos} icon={getDriverIcon(freight.vehicleType)}><Popup><strong>{driver?.name || 'A caminho'}</strong></Popup></Marker>}
        </MapContainer>

        <button onClick={() => navigate(-1)} className="absolute top-4 left-4 z-[1000] bg-white/90 backdrop-blur-md p-3 rounded-2xl shadow-lg hover:bg-white transition-all">
          <ArrowLeft size={24} />
        </button>
      </div>

      {/* BOTTOM SHEET 30% DA TELA */}
      <div className="relative -mt-8 bg-white rounded-t-[2rem] shadow-2xl min-h-[35vh] pb-8">
        <div className="flex justify-center pt-3 pb-4">
          <div className="w-10 h-1.5 bg-slate-200 rounded-full"></div>
        </div>

        <div className="px-6 max-w-2xl mx-auto">
          {/* INFORMAÇÕES DO MOTORISTA */}
          {driver && (
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center text-white font-black text-xl">
                  {(driver.name || 'M')[0]}
                </div>
                <div>
                  <h4 className="font-black text-lg">{driver.name || 'Motorista'}</h4>
                  {driver.avgRating && (
                    <div className="flex items-center gap-1 text-sm">
                      <Star size={14} className="text-yellow-500 fill-yellow-500" />
                      <span className="font-bold text-slate-600">{driver.avgRating}</span>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex gap-3">
                {driver.phone && (
                  <a href={`tel:${driver.phone}`} className="w-12 h-12 bg-green-50 rounded-2xl flex items-center justify-center text-green-600 hover:bg-green-100 transition-all">
                    <Phone size={20} />
                  </a>
                )}
                <button onClick={() => navigate(`/chat/${freight.id}`)} className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 hover:bg-blue-100 transition-all">
                  <MessageSquare size={20} />
                </button>
              </div>
            </div>
          )}

          {/* INFORMAÇÕES DO FRETE */}
          <div className="bg-slate-50 rounded-2xl p-5 mb-5">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-black">{freight.itemType}</h3>
                <div className="flex items-center gap-2 mt-2 text-sm text-slate-500">
                  <MapPin size={14} className="text-green-500 shrink-0" />
                  <span className="truncate max-w-[200px]">{freight.fromAddress?.split(',')[0]}</span>
                </div>
                <div className="flex items-center gap-2 mt-1 text-sm text-slate-500">
                  <MapPin size={14} className="text-red-500 shrink-0" />
                  <span className="truncate max-w-[200px]">{freight.toAddress?.split(',')[0]}</span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-black text-blue-600">R$ {((freight.price || 0) / 100).toFixed(2)}</div>
              </div>
            </div>
          </div>

          {/* PIN E BOTÕES (MOTORISTA) */}
          {isDriver && (
            <div className="space-y-4">
              {status === 'aceito' && (
                <button
                  onClick={() => handleUpdateStatus('buscando')}
                  disabled={updatingStatus}
                  className="w-full bg-orange-500 text-white p-5 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center justify-center gap-3 hover:bg-orange-600 transition-all"
                >
                  {updatingStatus ? <Loader2 className="animate-spin" /> : 'Iniciar Coleta'}
                </button>
              )}

              {status === 'buscando' && (
                <div className="space-y-4">
                  <div className="bg-orange-50 border-2 border-orange-100 p-5 rounded-2xl">
                    <input
                      type="text"
                      maxLength={4}
                      placeholder="PIN de Coleta"
                      value={pin}
                      onChange={e => setPin(e.target.value.replace(/\D/g, ''))}
                      className="w-full bg-white border-2 border-orange-200 p-4 rounded-xl text-center font-black text-2xl tracking-[0.5em] focus:border-orange-500 outline-none"
                    />
                  </div>
                  <button
                    onClick={() => handleUpdateStatus('em_transito')}
                    disabled={updatingStatus || pin.length < 4}
                    className="w-full bg-blue-600 text-white p-5 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center justify-center gap-3 hover:bg-blue-700 transition-all disabled:opacity-50"
                  >
                    {updatingStatus ? <Loader2 className="animate-spin" /> : 'Confirmar PIN e Iniciar Viagem'}
                  </button>
                </div>
              )}

              {status === 'em_transito' && (
                <div className="space-y-4">
                  <div className="bg-green-50 border-2 border-green-100 p-5 rounded-2xl">
                    <input
                      type="text"
                      maxLength={4}
                      placeholder="PIN de Entrega"
                      value={pin}
                      onChange={e => setPin(e.target.value.replace(/\D/g, ''))}
                      className="w-full bg-white border-2 border-green-200 p-4 rounded-xl text-center font-black text-2xl tracking-[0.5em] focus:border-green-500 outline-none"
                    />
                  </div>
                  <button
                    onClick={() => handleUpdateStatus('entregue')}
                    disabled={updatingStatus || pin.length < 4}
                    className="w-full bg-green-600 text-white p-5 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center justify-center gap-3 hover:bg-green-700 transition-all disabled:opacity-50"
                  >
                    {updatingStatus ? <Loader2 className="animate-spin" /> : 'Confirmar PIN e Finalizar'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* PIN DE SEGURANÇA (CLIENTE) */}
          {!isDriver && isActive && (
            <div className="grid grid-cols-2 gap-4 mb-5">
              <div className={`p-4 rounded-2xl border-2 transition-all ${status === 'buscando' ? 'border-blue-500 bg-blue-50' : 'border-slate-100 bg-slate-50 opacity-50'}`}>
                <p className="text-[8px] font-black uppercase tracking-widest text-slate-400 mb-1">PIN de Coleta</p>
                <p className="text-2xl font-black tracking-widest text-slate-900">{freight.delivery?.pickupCode || '----'}</p>
              </div>
              <div className={`p-4 rounded-2xl border-2 transition-all ${status === 'em_transito' ? 'border-green-500 bg-green-50' : 'border-slate-100 bg-slate-50 opacity-50'}`}>
                <p className="text-[8px] font-black uppercase tracking-widest text-slate-400 mb-1">PIN de Entrega</p>
                <p className="text-2xl font-black tracking-widest text-slate-900">{freight.delivery?.deliveryCode || '----'}</p>
              </div>
            </div>
          )}

          {/* BOTÃO VOLTAR */}
          <div className="grid grid-cols-2 gap-3">
            <button onClick={() => navigate('/dashboard')} className="bg-slate-100 text-slate-700 p-4 rounded-2xl font-bold hover:bg-slate-200 transition-all">
              Voltar
            </button>
            <button
              onClick={() => freight.status === 'entregue' ? navigate(`/avaliar/${freight.id}`) : null}
              className="bg-blue-600 text-white p-4 rounded-2xl font-bold hover:bg-blue-700 transition-all"
            >
              {freight.status === 'entregue' ? 'Avaliar Motorista' : 'Reportar Problema'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}



