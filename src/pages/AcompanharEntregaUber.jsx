import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import { ArrowLeft, Phone, MessageSquare, CheckCircle2, Truck, Navigation, Loader2, Shield, User, MapPin } from 'lucide-react';
import { FreightService, AuthService } from '../services/api';
import { useToast } from '../components/Toast';
import socket from '../services/socket';
import { FitBounds } from '@react-leaflet/core';
import L from 'leaflet';

const VEHICLE_CONFIG = {
  MOTO: { label: 'Moto', icon: '🏍️', color: '#f97316' },
  CARRO: { label: 'Carro', icon: '🚗', color: '#3b82f6' },
  VAN: { label: 'Van', icon: '🚐', color: '#8b5cf6' },
  CAMINHAO_P: { label: 'Caminhão P', icon: '🚛', color: '#22c55e' },
  CAMINHAO_M: { label: 'Caminhão M', icon: '🚚', color: '#10b981' },
  CAMINHAO_G: { label: 'Caminhão G', icon: '🚚', color: '#ef4444' }
};

const STATUS_STEPS = [
  { key: 'aceito', label: 'Aceito', icon: CheckCircle2 },
  { key: 'buscando', label: 'Buscando', icon: MapPin },
  { key: 'em_transito', label: 'Em trânsito', icon: Truck },
  { key: 'entregue', label: 'Entregue', icon: CheckCircle2 }
];

export default function AcompanharEntregaUber() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  
  const [freight, setFreight] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [driver, setDriver] = useState(null);
  const [driverPos, setDriverPos] = useState(null);
  const [originPos, setOriginPos] = useState(null);
  const [destPos, setDestPos] = useState(null);
  const [myPos, setMyPos] = useState(null);
  const [pin, setPin] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [gpsActive, setGpsActive] = useState(false);
  
  const storedUser = AuthService.getUser();
  const isDriver = storedUser?.isDriver || false;

  const originIcon = L.divIcon({
    className: 'custom-marker',
    html: '<div style="background:#10b981;width:24px;height:24px;border-radius:50%;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;"><span style="color:white;font-size:14px;">📍</span></div>',
    iconSize: [24, 24],
    iconAnchor: [12, 12]
  });
  
  const destIcon = L.divIcon({
    className: 'custom-marker',
    html: '<div style="background:#ef4444;width:24px;height:24px;border-radius:50%;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;"><span style="color:white;font-size:14px;">🏁</span></div>',
    iconSize: [24, 24],
    iconAnchor: [12, 12]
  });

  const myLocationIcon = L.divIcon({
    className: 'custom-marker',
    html: '<div style="background:#3b82f6;width:20px;height:20px;border-radius:50%;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,.3);"></div>',
    iconSize: [20, 20],
    iconAnchor: [10, 10]
  });

  const getDriverIcon = (vehicleType) => {
    const config = VEHICLE_CONFIG[vehicleType] || VEHICLE_CONFIG.CARRO;
    return L.divIcon({
      className: 'custom-marker',
      html: `<div style="background:${config.color};width:48px;height:48px;border-radius:50%;border:4px solid white;box-shadow:0 4px 12px rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;animation: pulse 1.5s infinite;"><span style="font-size:24px;">${config.icon}</span></div>
        <style>
          @keyframes pulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.1)} }
        </style>`,
      iconSize: [48, 48],
      iconAnchor: [24, 24]
    });
  };

  useEffect(() => {
    loadFreight();
    setupSocket();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadFreight = async () => {
    try {
      setLoading(true);
      if (id) {
        const data = await FreightService.getById(id);
        setFreight(data);
        
        if (data.driver) setDriver(data.driver);
        
        if (data.fromLat && data.fromLng) {
          setOriginPos([parseFloat(data.fromLat), parseFloat(data.fromLng)]);
        }
        if (data.toLat && data.toLng) {
          setDestPos([parseFloat(data.toLat), parseFloat(data.toLng)]);
        }
      }
    } catch {
      setError('Frete nao encontrado');
    } finally {
      setLoading(false);
    }
  };

  const setupSocket = () => {
    socket.on('client:receive-location', (data) => {
      if (data.freightId === id) {
        setDriverPos([data.lat, data.lng]);
        setGpsActive(true);
      }
    });

    if (isDriver && freight?.status) {
      const watchId = navigator.geolocation?.watchPosition(
        (pos) => {
          const loc = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            freightId: id,
            updatedAt: new Date().toISOString()
          };
          socket.emit('driver:send-location', loc);
          setDriverPos([loc.lat, loc.lng]);
        },
        () => {},
        { enableHighAccuracy: true, maximumAge: 3000 }
      );
      return () => { if (watchId) navigator.geolocation.clearWatch(watchId); };
    }

    navigator.geolocation?.getCurrentPosition(
      (pos) => setMyPos([pos.coords.latitude, pos.coords.longitude]),
      () => {},
      { enableHighAccuracy: true }
    );

    return () => {
      socket.off('client:receive-location');
    };
  };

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
      <div className="h-screen w-screen bg-white flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
      </div>
    );
  }

  if (error || !freight) {
    return (
      <div className="h-screen w-screen bg-white flex flex-col items-center justify-center p-8">
        <p className="text-xl font-bold text-slate-800 mb-4">Frete não encontrado</p>
        <button onClick={() => navigate('/dashboard')} className="bg-blue-600 text-white px-8 py-3 rounded-xl font-bold">
          Voltar ao início
        </button>
      </div>
    );
  }

  const status = freight.delivery?.status || freight.status;
  const currentStep = STATUS_STEPS.findIndex(s => s.key === status);
  const isActive = ['aceito', 'buscando', 'em_transito'].includes(status);
  const allPositions = [originPos, destPos, driverPos].filter(Boolean);
  const mapCenter = driverPos || originPos || destPos || [-23.5505, -46.6333];

  return (
    <div className="h-screen w-screen bg-white flex flex-col overflow-hidden">
      {/* MAPA 90% DA TELA */}
      <div className="flex-1 relative">
        <MapContainer center={mapCenter} zoom={14} style={{ height: '100%', width: '100%' }} zoomControl={false}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          
          {allPositions.length >= 2 && <FitBounds positions={allPositions} />}

          {originPos && destPos && (
            <Polyline
              positions={[originPos, destPos]}
              pathOptions={{ color: '#1877f2', weight: 4, opacity: 0.6 }}
            />
          )}

          {driverPos && originPos && (status === 'buscando') && (
            <Polyline positions={[driverPos, originPos]} pathOptions={{ color: '#f59e0b', weight: 3, opacity: 0.8 }} />
          )}
          {driverPos && destPos && (status === 'em_transito') && (
            <Polyline positions={[driverPos, destPos]} pathOptions={{ color: '#8b5cf6', weight: 3, opacity: 0.8 }} />
          )}

          {originPos && <Marker position={originPos} icon={originIcon} />}
          {destPos && <Marker position={destPos} icon={destIcon} />}
          {driverPos && isActive && <Marker position={driverPos} icon={getDriverIcon(freight.vehicleType)} />}
          {!isDriver && myPos && <Marker position={myPos} icon={myLocationIcon} />}
        </MapContainer>

        {/* BOTÃO VOLTAR */}
        <button onClick={() => navigate(-1)} className="absolute top-4 left-4 z-50 bg-white rounded-full p-3 shadow-lg">
          <ArrowLeft size={24} />
        </button>

        {/* STATUS GPS */}
        <div className="absolute top-4 right-4 z-50 bg-white/90 backdrop-blur-sm px-4 py-2 rounded-2xl shadow-lg">
          <div className="flex items-center gap-2">
            <div className={`w-2.5 h-2.5 rounded-full ${gpsActive ? 'bg-green-500 animate-pulse' : 'bg-red-400'}`}></div>
            <span className="text-xs font-bold text-slate-700">
              {gpsActive ? 'GPS ATIVO' : 'SEM SINAL'}
            </span>
          </div>
        </div>
      </div>

      {/* BOTTOM SHEET COMPACTO */}
      <div className="bg-white rounded-t-[2rem] shadow-2xl p-6">
        <div className="flex justify-center mb-4">
          <div className="w-10 h-1.5 bg-slate-200 rounded-full"></div>
        </div>

        {/* INFO DO MOTORISTA (se houver) */}
        {driver && (
          <div className="flex items-center gap-4 mb-5">
            <div className="w-14 h-14 bg-slate-100 rounded-full flex items-center justify-center">
              <User size={28} className="text-slate-600" />
            </div>
            <div className="flex-1">
              <p className="font-bold text-slate-800">{driver.name}</p>
              <p className="text-sm text-slate-500">
                {(VEHICLE_CONFIG[freight.vehicleType] || VEHICLE_CONFIG.CARRO).label}
              </p>
            </div>
            <div className="flex gap-2">
              <button className="w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center">
                <Phone size={20} />
              </button>
              <button className="w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center">
                <MessageSquare size={20} />
              </button>
            </div>
          </div>
        )}

        {/* TIMELINE DE STATUS */}
        <div className="flex items-center justify-between mb-5">
          {STATUS_STEPS.map((step, i) => {
            const isCompleted = i <= currentStep;
            const isCurrent = i === currentStep;
            const StepIcon = step.icon;
            return (
              <div key={step.key} className="flex-1 flex flex-col items-center relative">
                {i > 0 && <div className={`absolute top-4 -left-1/2 w-full h-0.5 ${isCompleted ? 'bg-blue-500' : 'bg-slate-200'}`}></div>}
                <div className={`w-8 h-8 rounded-full flex items-center justify-center z-10 ${isCompleted ? 'bg-blue-500 text-white' : 'bg-slate-200 text-slate-400'} ${isCurrent ? 'ring-4 ring-blue-100' : ''}`}>
                  <StepIcon size={14} />
                </div>
                <p className={`text-[10px] font-bold mt-1 ${isCompleted ? 'text-blue-600' : 'text-slate-400'}`}>
                  {step.label}
                </p>
              </div>
            );
          })}
        </div>

        {/* AÇÕES ESPECÍFICAS DO MOTORISTA */}
        {isDriver && isActive && (
          <div className="space-y-3">
            {status === 'aceito' && (
              <button
                onClick={() => handleUpdateStatus('buscando')}
                disabled={updatingStatus}
                className="w-full bg-orange-500 text-white py-4 rounded-2xl font-black text-sm flex items-center justify-center gap-2"
              >
                {updatingStatus ? <Loader2 className="animate-spin" /> : <Navigation size={18} />}
                Iniciar Coleta
              </button>
            )}

            {status === 'buscando' && (
              <div className="space-y-3">
                <div className="bg-orange-50 border border-orange-100 p-4 rounded-xl">
                  <p className="text-xs font-black text-orange-600 uppercase tracking-widest mb-2">PIN de Coleta</p>
                  <input
                    type="text"
                    maxLength={4}
                    placeholder="0000"
                    value={pin}
                    onChange={e => setPin(e.target.value.replace(/\D/g, ''))}
                    className="w-full bg-white border-2 border-orange-200 p-3 rounded-xl text-center font-black text-xl tracking-widest focus:border-orange-500 outline-none"
                  />
                </div>
                <button
                  onClick={() => handleUpdateStatus('em_transito')}
                  disabled={updatingStatus || pin.length < 4}
                  className="w-full bg-blue-600 text-white py-4 rounded-2xl font-black text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {updatingStatus ? <Loader2 className="animate-spin" /> : <Truck size={18} />}
                  Confirmar PIN e Iniciar Viagem
                </button>
              </div>
            )}

            {status === 'em_transito' && (
              <div className="space-y-3">
                <div className="bg-green-50 border border-green-100 p-4 rounded-xl">
                  <p className="text-xs font-black text-green-600 uppercase tracking-widest mb-2">PIN de Entrega</p>
                  <input
                    type="text"
                    maxLength={4}
                    placeholder="0000"
                    value={pin}
                    onChange={e => setPin(e.target.value.replace(/\D/g, ''))}
                    className="w-full bg-white border-2 border-green-200 p-3 rounded-xl text-center font-black text-xl tracking-widest focus:border-green-500 outline-none"
                  />
                </div>
                <button
                  onClick={() => handleUpdateStatus('entregue')}
                  disabled={updatingStatus || pin.length < 4}
                  className="w-full bg-green-600 text-white py-4 rounded-2xl font-black text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {updatingStatus ? <Loader2 className="animate-spin" /> : <CheckCircle2 size={18} />}
                  Confirmar PIN e Finalizar
                </button>
              </div>
            )}
          </div>
        )}

        {/* PINs PARA O CLIENTE */}
        {!isDriver && isActive && (
          <div className="grid grid-cols-2 gap-4">
            <div className={`p-4 rounded-xl border-2 ${status === 'buscando' ? 'border-blue-500 bg-blue-500/10' : 'border-slate-200 bg-slate-50'}`}>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">PIN de Coleta</p>
              <p className="text-2xl font-black text-slate-800">{freight.delivery?.pickupCode || '----'}</p>
            </div>
            <div className={`p-4 rounded-xl border-2 ${status === 'em_transito' ? 'border-green-500 bg-green-500/10' : 'border-slate-200 bg-slate-50'}`}>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">PIN de Entrega</p>
              <p className="text-2xl font-black text-slate-800">{freight.delivery?.deliveryCode || '----'}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

