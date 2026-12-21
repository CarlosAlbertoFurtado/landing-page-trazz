import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MapPin, Box, User, Clock, AlertCircle, Loader2, ChevronLeft } from 'lucide-react';
import { FreightService } from '../services/api';

export default function RastrearPublico() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadTracking = useCallback(async () => {
    try {
      const res = await FreightService.getPublicTracking(token);
      setData(res);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.error || 'Link de rastreamento inválido ou expirado');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadTracking();
    const interval = setInterval(loadTracking, 10000); // Atualiza a cada 10s
    return () => clearInterval(interval);
  }, [token, loadTracking]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white p-6">
        <Loader2 className="animate-spin text-blue-500 mb-4" size={48} />
        <p className="font-black uppercase tracking-widest text-sm">Localizando motorista...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white p-6 text-center">
        <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mb-6">
          <AlertCircle className="text-red-500" size={40} />
        </div>
        <h2 className="text-2xl font-black uppercase tracking-tighter mb-2 italic">Acesso Expirado</h2>
        <p className="text-slate-400 text-sm max-w-xs mx-auto mb-8">
          {error}. Por segurança, links de rastreamento duram apenas 24 horas.
        </p>
        <button 
          onClick={() => navigate('/')}
          className="bg-white text-slate-900 px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-blue-500 hover:text-white transition-all"
        >
          Voltar para Início
        </button>
      </div>
    );
  }

  // URL do OpenStreetMap com a posição do motorista
  const mapUrl = data.lat && data.lng 
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${data.lng-0.005},${data.lat-0.005},${data.lng+0.005},${data.lat+0.005}&layer=mapnik&marker=${data.lat},${data.lng}`
    : null;
  const updatedLabel = data.updatedAt
    ? new Date(data.updatedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    : 'Sem atualização';

  return (
    <div className="min-h-screen bg-slate-900 text-white font-sans overflow-hidden flex flex-col">
      {/* HEADER PÚBLICO */}
      <div className="p-6 bg-slate-800/50 backdrop-blur-md border-b border-slate-700/50 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-black italic tracking-tighter flex items-center gap-2">
            <span className="text-blue-500">TRAZZ</span> TRACKING
          </h1>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
            Rastreamento em Tempo Real
          </p>
        </div>
        <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${
          data.available
            ? 'bg-green-500/20 text-green-400 animate-pulse border-green-500/30'
            : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
        }`}>
          {data.available ? 'AO VIVO' : 'SEM SINAL'}
        </div>
      </div>

      {/* MAPA */}
      <div className="flex-1 relative bg-slate-800">
        {mapUrl ? (
          <iframe
            title="GPS Tracking"
            width="100%"
            height="100%"
            frameBorder="0"
            scrolling="no"
            marginHeight="0"
            marginWidth="0"
            src={mapUrl}
            className="filter grayscale contrast-125 brightness-75 transition-all"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-12 text-center">
            <MapPin className="text-slate-600 mb-4 animate-bounce" size={48} />
            <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">
              Aguardando sinal GPS do motorista...
            </p>
          </div>
        )}

        {/* CARD DE STATUS FLUTUANTE */}
        <div className="absolute bottom-8 left-6 right-6 lg:left-auto lg:right-8 lg:w-96 bg-slate-900/90 backdrop-blur-xl p-6 rounded-[2.5rem] border border-slate-700/50 shadow-2xl">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center text-xl shadow-lg shadow-blue-600/20">
              <Box size={24} />
            </div>
            <div>
              <h3 className="font-black text-lg tracking-tighter italic uppercase">{data.itemType}</h3>
              <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest">{data.status.replace('_', ' ')}</p>
            </div>
          </div>

          <div className="space-y-4 mb-6">
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center shrink-0">
                <div className="w-2 h-2 rounded-full bg-blue-500" />
              </div>
              <div>
                <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Origem</p>
                <p className="text-xs font-bold text-slate-300 line-clamp-1">{data.fromAddress}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center shrink-0">
                <div className="w-2 h-2 rounded-full bg-green-500" />
              </div>
              <div>
                <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Destino</p>
                <p className="text-xs font-bold text-slate-300 line-clamp-1">{data.toAddress}</p>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-slate-800 rounded-xl flex items-center justify-center text-slate-400">
                <User size={20} />
              </div>
              <div>
                <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Motorista</p>
                <p className="text-xs font-black italic tracking-tighter uppercase">{data.driverName}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest flex items-center justify-end gap-1">
                <Clock size={10} /> Atualizado
              </p>
              <p className="text-xs font-bold text-slate-300">{updatedLabel}</p>
            </div>
          </div>
        </div>
      </div>

      {/* FOOTER */}
      <div className="p-4 bg-slate-900 text-center border-t border-slate-800">
        <p className="text-[9px] font-black text-slate-600 uppercase tracking-[0.2em]">
          Plataforma Segura &bull; TRAZZ Logística Urbanas
        </p>
      </div>
    </div>
  );
}

