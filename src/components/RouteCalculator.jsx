import { useState } from 'react';
import { MapPin, Navigation, Clock, Droplets, ArrowRight, Loader2 } from 'lucide-react';
import { useToast } from './Toast';

/**
 * Cálculo de Rota usando OSRM (Open Source Routing Machine)
 * 100% GRATUITO — sem API key necessária.
 * Usa Nominatim para geocoding (endereço → coordenadas)
 * Usa OSRM para cálculo de rota (distância + tempo)
 */
export default function RouteCalculator({ fromAddress, toAddress, onRouteCalculated }) {
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [route, setRoute] = useState(null);
  const [error, setError] = useState(null);

  // Geocoding: Converte endereço para coordenadas usando Nominatim (gratuito)
  const geocode = async (address) => {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address + ', Brasil')}&limit=1`,
      { headers: { 'User-Agent': 'TRAZZ/1.0' } }
    );
    const data = await response.json();
    if (!data.length) throw new Error(`Endereço não encontrado: ${address}`);
    return { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon), display: data[0].display_name };
  };

  // Cálculo de rota usando OSRM (gratuito)
  const calculateRoute = async () => {
    if (!fromAddress || !toAddress) {
      toast.error('Preencha origem e destino primeiro');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // 1. Geocode ambos endereços
      const [origin, dest] = await Promise.all([
        geocode(fromAddress),
        geocode(toAddress),
      ]);

      // 2. Calcula rota via OSRM
      const routeRes = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${origin.lon},${origin.lat};${dest.lon},${dest.lat}?overview=full&geometries=geojson`
      );
      const routeData = await routeRes.json();

      if (routeData.code !== 'Ok') throw new Error('Rota não encontrada');

      const r = routeData.routes[0];
      const distanceKm = (r.distance / 1000).toFixed(1);
      const durationMin = Math.round(r.duration / 60);
      const durationHours = Math.floor(durationMin / 60);
      const durationMins = durationMin % 60;

      // 3. Estimativa de combustível (média 8km/l, diesel R$6.50/l)
      const fuelLiters = (parseFloat(distanceKm) / 8).toFixed(1);
      const fuelCost = (fuelLiters * 6.5).toFixed(2);

      // 4. Estimativa de pedágio (simplificado: R$ 15 a cada 100km)
      const tollEstimate = (Math.floor(parseFloat(distanceKm) / 100) * 15).toFixed(2);

      const routeInfo = {
        origin: { ...origin },
        destination: { ...dest },
        distanceKm,
        durationMin,
        durationFormatted: durationHours > 0 ? `${durationHours}h ${durationMins}min` : `${durationMins}min`,
        fuelLiters,
        fuelCost,
        tollEstimate,
        geometry: r.geometry,
      };

      setRoute(routeInfo);
      if (onRouteCalculated) onRouteCalculated(routeInfo);
      toast.success(`Rota calculada: ${distanceKm}km`);
    } catch (err) {
      setError(err.message);
      toast.error(err.message || 'Erro ao calcular rota');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden">
      {/* HEADER */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Navigation size={18} />
            <span className="font-black text-sm uppercase tracking-widest">Calculadora de Rota</span>
          </div>
          <span className="text-[8px] font-bold bg-white/20 px-3 py-1 rounded-full">GRATUITO</span>
        </div>
      </div>

      <div className="p-5">
        {/* ENDEREÇOS */}
        <div className="flex items-center gap-3 mb-4">
          <div className="flex flex-col items-center gap-1">
            <div className="w-3 h-3 bg-blue-600 rounded-full"></div>
            <div className="w-0.5 h-8 bg-slate-200"></div>
            <div className="w-3 h-3 bg-green-600 rounded-full"></div>
          </div>
          <div className="flex-1 space-y-3">
            <div className="bg-slate-50 rounded-xl px-4 py-3">
              <p className="text-[9px] font-black text-slate-400 uppercase">Origem</p>
              <p className="text-sm font-bold text-slate-700 truncate">{fromAddress || 'Não informado'}</p>
            </div>
            <div className="bg-slate-50 rounded-xl px-4 py-3">
              <p className="text-[9px] font-black text-slate-400 uppercase">Destino</p>
              <p className="text-sm font-bold text-slate-700 truncate">{toAddress || 'Não informado'}</p>
            </div>
          </div>
        </div>

        {/* BOTÃO CALCULAR */}
        {!route && (
          <button onClick={calculateRoute} disabled={loading || !fromAddress || !toAddress}
            className="w-full bg-blue-600 text-white p-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-blue-700 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2">
            {loading ? (
              <><Loader2 size={16} className="animate-spin" /> Calculando rota...</>
            ) : (
              <><Navigation size={16} /> Calcular Rota e Custos</>
            )}
          </button>
        )}

        {/* ERRO */}
        {error && (
          <div className="bg-red-50 rounded-xl p-4 text-center mt-4">
            <p className="text-xs text-red-600 font-bold">{error}</p>
            <button onClick={calculateRoute} className="text-xs text-red-500 underline mt-2 font-bold">Tentar novamente</button>
          </div>
        )}

        {/* RESULTADO */}
        {route && (
          <div className="mt-4 space-y-4">
            {/* CARDS DE RESULTADO */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-blue-50 rounded-2xl p-4 text-center border border-blue-100">
                <MapPin size={20} className="text-blue-600 mx-auto mb-1" />
                <p className="text-2xl font-black text-blue-700">{route.distanceKm}</p>
                <p className="text-[9px] font-black text-blue-400 uppercase">Quilômetros</p>
              </div>
              <div className="bg-green-50 rounded-2xl p-4 text-center border border-green-100">
                <Clock size={20} className="text-green-600 mx-auto mb-1" />
                <p className="text-2xl font-black text-green-700">{route.durationFormatted}</p>
                <p className="text-[9px] font-black text-green-400 uppercase">Tempo estimado</p>
              </div>
            </div>

            {/* CUSTOS ESTIMADOS */}
            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100">
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3">💰 Custos estimados do motorista</p>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Droplets size={14} className="text-orange-500" />
                    <span className="text-xs font-bold text-slate-600">Combustível ({route.fuelLiters}L)</span>
                  </div>
                  <span className="text-sm font-black text-slate-700">R$ {route.fuelCost}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ArrowRight size={14} className="text-purple-500" />
                    <span className="text-xs font-bold text-slate-600">Pedágios (estimado)</span>
                  </div>
                  <span className="text-sm font-black text-slate-700">R$ {route.tollEstimate}</span>
                </div>
                <div className="border-t border-slate-200 pt-2 flex items-center justify-between">
                  <span className="text-xs font-black text-slate-500">CUSTO TOTAL ESTIMADO</span>
                  <span className="text-lg font-black text-blue-600">
                    R$ {(parseFloat(route.fuelCost) + parseFloat(route.tollEstimate)).toFixed(2)}
                  </span>
                </div>
              </div>
              <p className="text-[8px] text-slate-400 mt-3 font-bold">
                * Valores estimados. Combustível baseado em 8km/L a R$6,50/L. Pedágios podem variar.
              </p>
            </div>

            <button onClick={() => { setRoute(null); setError(null); }}
              className="w-full bg-slate-100 text-slate-600 p-3 rounded-xl font-bold text-xs hover:bg-slate-200 transition-all">
              Recalcular
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
