import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../components/Toast';
import { ArrowLeft, MapPin, Calendar, Weight, Info, Loader2, CheckCircle2, Truck } from 'lucide-react';
import AddressInput from '../components/AddressInput';
import api from '../services/api';

export default function PublicarRota() {
  const navigate = useNavigate();
  const toast = useToast();
  
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [date, setDate] = useState('');
  const [space, setSpace] = useState('');
  const [notes, setNotes] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!origin || !destination || !date || !space) {
      toast.error('Preencha os campos obrigatórios');
      return;
    }

    try {
      setLoading(true);
      await api.post('/api/shared-routes', {
        originAddress: origin,
        destinationAddress: destination,
        departureDate: new Date(date).toISOString(),
        availableSpaceKg: Number(space),
        notes: notes
      });
      
      setSuccess(true);
      setTimeout(() => {
        navigate('/dashboard');
      }, 2000);
      
    } catch (error) {
      toast.error(error.response?.data?.error || 'Erro ao publicar rota');
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6 page-fade">
        <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mb-6 animate-in zoom-in">
          <CheckCircle2 size={48} className="text-green-600" />
        </div>
        <h2 className="text-2xl font-black italic tracking-tighter uppercase text-slate-800 mb-2">Rota Anunciada!</h2>
        <p className="text-sm font-bold text-slate-500 text-center">
          Sua viagem foi publicada com sucesso. Clientes agora podem encontrar seu caminhão e enviar cargas fracionadas.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24 page-fade">
      {/* Header */}
      <div className="bg-[#0F172A] text-white pt-12 pb-8 px-4 rounded-b-[2.5rem] shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500 rounded-full blur-[100px] opacity-20 -translate-y-1/2 translate-x-1/2"></div>
        <div className="max-w-md mx-auto relative z-10">
          <button 
            onClick={() => navigate(-1)}
            className="w-10 h-10 bg-white/10 backdrop-blur-md rounded-full flex items-center justify-center mb-6 hover:bg-white/20 transition-all border border-white/10"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/30">
              <Truck size={24} className="text-white" />
            </div>
            <div>
              <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest">BlaBlaCar de Carga</p>
              <h1 className="text-2xl font-black italic tracking-tighter uppercase">Anunciar Viagem</h1>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 -mt-4 relative z-20">
        <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 mb-6 shadow-sm">
          <p className="text-xs font-bold text-blue-800 leading-relaxed">
            Vai fazer uma viagem longa com espaço sobrando? Anuncie sua rota e deixe clientes enviarem cargas fracionadas para aproveitar o espaço ocioso!
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="bg-white p-5 rounded-[2rem] shadow-lg border border-slate-100 space-y-4">
            
            {/* Origem */}
            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                <MapPin size={12} className="text-blue-500" /> Cidade de Origem
              </label>
              <AddressInput 
                value={origin} 
                onChange={(e) => setOrigin(e.target.value)} 
                onSelect={(place) => setOrigin(place.address)}
                placeholder="Ex: São Paulo, SP" 
              />
            </div>

            {/* Destino */}
            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                <MapPin size={12} className="text-green-500" /> Cidade de Destino
              </label>
              <AddressInput 
                value={destination} 
                onChange={(e) => setDestination(e.target.value)} 
                onSelect={(place) => setDestination(place.address)}
                placeholder="Ex: Rio de Janeiro, RJ" 
              />
            </div>

            {/* Data e Espaço */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                  <Calendar size={12} className="text-amber-500" /> Data de Saída
                </label>
                <input 
                  type="date" 
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-sm font-bold text-slate-700 outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>
              
              <div>
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                  <Weight size={12} className="text-purple-500" /> Espaço Livre (Kg)
                </label>
                <input 
                  type="number" 
                  placeholder="Ex: 500"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-sm font-bold text-slate-700 outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all"
                  value={space}
                  onChange={(e) => setSpace(e.target.value)}
                />
              </div>
            </div>

            {/* Observações */}
            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                <Info size={12} className="text-slate-400" /> Observações (Opcional)
              </label>
              <textarea 
                placeholder="Ex: Só aceito caixas secas. Saio de madrugada."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-sm font-bold text-slate-700 outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all min-h-[80px] resize-none"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-slate-900 text-white font-black text-xs uppercase tracking-widest py-4 rounded-2xl shadow-xl shadow-slate-900/20 hover:bg-slate-800 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : 'Publicar Viagem'}
          </button>
        </form>
      </div>
    </div>
  );
}
