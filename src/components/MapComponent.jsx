import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';

// Fix Leaflet icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const originIcon = new L.DivIcon({
  className: 'custom-div-icon',
  html: `<div style="background:#1d4ed8;width:14px;height:14px;border:3px solid white;border-radius:50%;box-shadow:0 0 10px rgba(29,78,216,0.5);"></div>`,
  iconSize: [14, 14], iconAnchor: [7, 7]
});

const destIcon = new L.DivIcon({
  className: 'custom-div-icon',
  html: `<div style="background:#059669;width:14px;height:14px;border:3px solid white;border-radius:50%;box-shadow:0 0 10px rgba(5,150,105,0.5);"></div>`,
  iconSize: [14, 14], iconAnchor: [7, 7]
});

// Vehicle-specific icons
const VEHICLE_EMOJIS = {
  MOTO: { emoji: '🏍️', size: 20, label: 'Moto' },
  CARRO: { emoji: '🚗', size: 22, label: 'Carro' },
  CAMINHAO_P: { emoji: '🚐', size: 24, label: 'Van' },
  CAMINHAO_M: { emoji: '🚛', size: 26, label: 'Caminhão' },
  CAMINHAO_G: { emoji: '🚚', size: 28, label: 'Caminhão' },
};

function getDriverIcon(vehicleType) {
  const v = VEHICLE_EMOJIS[vehicleType] || VEHICLE_EMOJIS.CARRO;
  return new L.DivIcon({
    className: 'custom-div-icon',
    html: `<div style="background:#f59e0b;width:${v.size}px;height:${v.size}px;border:3px solid white;border-radius:50%;box-shadow:0 0 12px rgba(245,158,11,0.6);display:flex;align-items:center;justify-content:center;font-size:${Math.floor(v.size * 0.55)}px;">${v.emoji}</div>`,
    iconSize: [v.size, v.size], iconAnchor: [v.size / 2, v.size / 2]
  });
}

// Geocode address using Nominatim (free)
async function geocodeAddress(address) {
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1&countrycodes=br`);
    const data = await res.json();
    if (data.length > 0) {
      return [parseFloat(data[0].lat), parseFloat(data[0].lon)];
    }
  } catch (err) {
    console.warn('[MapComponent] Geocode error:', err.message);
  }
  return null;
}

// Auto-fit bounds
function FitBounds({ bounds }) {
  const map = useMap();
  useEffect(() => {
    if (bounds && bounds.length >= 2) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
    }
  }, [bounds, map]);
  return null;
}

export default function MapComponent({ origin, destination, height = "300px", driverPosition = null, vehicleType = 'CARRO' }) {
  const [originCoords, setOriginCoords] = useState(null);
  const [destCoords, setDestCoords] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const geocode = async () => {
      setLoading(true);
      setError(false);
      try {
        const [orig, dest] = await Promise.all([
          origin ? geocodeAddress(origin) : null,
          destination ? geocodeAddress(destination) : null,
        ]);
        if (cancelled) return;
        if (orig) setOriginCoords(orig);
        if (dest) setDestCoords(dest);
        if (!orig && !dest) setError(true);
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    geocode();
    return () => { cancelled = true; };
  }, [origin, destination]);

  const center = originCoords || destCoords || [-23.5505, -46.6333];
  const bounds = [];
  if (originCoords) bounds.push(originCoords);
  if (destCoords) bounds.push(destCoords);
  if (driverPosition) bounds.push(driverPosition);

  // Posição do veículo: se houver driverPosition, usa ela; senão, usa a origem
  const vehiclePosition = driverPosition || originCoords;

  return (
    <div style={{ height, width: '100%', borderRadius: '2rem', overflow: 'hidden', border: '1px solid #e2e8f0', position: 'relative', zIndex: 1 }}>
      {loading && (
        <div className="absolute inset-0 z-[1000] bg-white/80 backdrop-blur-sm flex items-center justify-center">
          <div className="text-center">
            <Loader2 className="animate-spin text-blue-600 mx-auto mb-2" size={24} />
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Carregando mapa...</p>
          </div>
        </div>
      )}

      <MapContainer center={center} zoom={12} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }} zoomControl={false}>
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
        />

        {bounds.length >= 2 && <FitBounds bounds={bounds} />}

        {originCoords && (
          <Marker position={originCoords} icon={originIcon}>
            <Popup><b>📍 Origem</b><br/>{origin}</Popup>
          </Marker>
        )}

        {destCoords && (
          <Marker position={destCoords} icon={destIcon}>
            <Popup><b>🏁 Destino</b><br/>{destination}</Popup>
          </Marker>
        )}

        {vehiclePosition && (
          <Marker position={vehiclePosition} icon={getDriverIcon(vehicleType)}>
            <Popup><b>{(VEHICLE_EMOJIS[vehicleType] || VEHICLE_EMOJIS.CARRO).emoji} Motorista</b></Popup>
          </Marker>
        )}

        {originCoords && destCoords && (
          <Polyline
            positions={[originCoords, destCoords]}
            pathOptions={{ color: '#1d4ed8', weight: 4, opacity: 0.7, dashArray: '10, 6' }}
          />
        )}
      </MapContainer>

      <div className="absolute bottom-3 left-3 z-[1000] bg-white/90 backdrop-blur-md px-3 py-2 rounded-xl shadow-lg border border-slate-100">
        <div className="flex items-center gap-2">
          {originCoords && destCoords ? (
            <>
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
              <p className="text-[9px] font-black uppercase tracking-widest text-slate-700">Rota mapeada</p>
            </>
          ) : error ? (
            <>
              <div className="w-2 h-2 rounded-full bg-red-500"></div>
              <p className="text-[9px] font-black uppercase tracking-widest text-red-600">Endereço não encontrado</p>
            </>
          ) : (
            <>
              <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
              <p className="text-[9px] font-black uppercase tracking-widest text-slate-700">Localizando...</p>
            </>
          )}
        </div>
      </div>

      {originCoords && destCoords && (
        <div className="absolute top-3 right-3 z-[1000] bg-white/90 backdrop-blur-md px-3 py-2 rounded-xl shadow-lg border border-slate-100 space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-blue-700"></div>
            <span className="text-[8px] font-bold text-slate-600">Origem</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-600"></div>
            <span className="text-[8px] font-bold text-slate-600">Destino</span>
          </div>
          {driverPosition && (
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-amber-500"></div>
              <span className="text-[8px] font-bold text-slate-600">Motorista</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
