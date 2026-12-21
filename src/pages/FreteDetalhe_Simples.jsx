import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, MapPin, Truck, Phone, MessageSquare, Loader2, CheckCircle2, Star, User } from 'lucide-react';
import { FreightService, AuthService } from '../services/api';
import { useToast } from '../components/Toast';

export default function FreteDetalhe_Simples() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [freight, setFreight] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pin, setPin] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const currentUser = AuthService.getUser();
  const isOwner = !!(currentUser?.id && freight?.clientId && currentUser.id === freight.clientId);
  const isDriverAssigned = !!(currentUser?.id && freight?.delivery?.driverId && currentUser.id === freight.delivery.driverId);

  const loadFreight = useCallback(async () => {
    try {
      setLoading(true);
      const data = await FreightService.getById(id);
      setFreight(data);
    } catch {
      toast.error('Frete não encontrado');
    } finally {
      setLoading(false);
    }
  }, [id, toast]);

  useEffect(() => {
    loadFreight();
  }, [id, loadFreight]);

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

  const handleAcceptBid = async (bidId) => {
    try {
      await FreightService.acceptBid(bidId);
      toast.success('Proposta aceita!');
      loadFreight();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro ao aceitar proposta');
    }
  };

  if (loading) {
    return (
      <div className="h-screen w-screen bg-white flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
      </div>
    );
  }

  if (!freight) {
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
  const driver = freight.delivery?.driver;

  return (
    <div className="h-screen w-screen bg-white flex flex-col overflow-hidden">
      {/* CABEÇALHO */}
      <div className="flex items-center gap-4 p-4 border-b border-slate-100">
        <button onClick={() => navigate('/dashboard')} className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center">
          <ArrowLeft size={20} className="text-slate-700" />
        </button>
        <div>
          <p className="font-bold text-slate-800">{freight.itemType}</p>
          <p className="text-sm text-slate-500">
            {status === 'aberto' ? 'Aguardando motoristas' : status}
          </p>
        </div>
        <div className="ml-auto text-right">
          <p className="font-black text-blue-600">
            R$ {((freight.price || 0) / 100).toFixed(2)}
          </p>
        </div>
      </div>

      {/* CORPO */}
      <div className="flex-1 overflow-y-auto p-4">
        {/* ROTAS */}
        <div className="flex items-center gap-4 mb-6">
          <div className="flex flex-col items-center gap-1">
            <div className="w-3 h-3 rounded-full bg-green-500"></div>
            <div className="w-0.5 h-10 bg-slate-200"></div>
            <div className="w-3 h-3 rounded-full bg-red-500"></div>
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-slate-800 truncate">{freight.fromAddress}</p>
            <p className="text-sm font-medium text-slate-800 truncate mt-1">{freight.toAddress}</p>
          </div>
        </div>

        {/* MOTORISTA (se houver) */}
        {driver && (
          <div className="bg-slate-50 rounded-2xl p-4 mb-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-slate-200 rounded-full flex items-center justify-center">
                <User size={24} className="text-slate-600" />
              </div>
              <div className="flex-1">
                <p className="font-bold text-slate-800">{driver.name}</p>
                <div className="flex items-center gap-1 mt-1">
                  <Star size={14} className="text-yellow-500 fill-yellow-500" />
                  <span className="text-sm font-medium text-slate-600">{driver.avgRating || '4.9'}</span>
                </div>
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
          </div>
        )}

        {/* PROPOSTAS (se for dono e frete aberto) */}
        {isOwner && status === 'aberto' && (
          <div className="mb-6">
            <p className="text-sm font-bold text-slate-700 mb-3">Propostas</p>
            {freight.bids?.length === 0 ? (
              <p className="text-sm text-slate-500">Aguardando motoristas...</p>
            ) : (
              <div className="space-y-3">
                {freight.bids?.map((bid) => (
                  <div key={bid.id} className="bg-slate-50 rounded-2xl p-4 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-slate-800">{bid.driver?.name}</p>
                      <div className="flex items-center gap-1 mt-1">
                        <Star size={12} className="text-yellow-500 fill-yellow-500" />
                        <span className="text-xs text-slate-600">{bid.driver?.avgRating || '4.9'}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-black text-blue-600">
                        R$ {((bid.amount || bid.totalPrice) / 100).toFixed(2)}
                      </p>
                      <button
                        onClick={() => handleAcceptBid(bid.id)}
                        className="mt-1 bg-blue-600 text-white px-4 py-1.5 rounded-xl text-xs font-bold"
                      >
                        Aceitar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* AÇÕES DO MOTORISTA */}
        {isDriverAssigned && ['aceito', 'buscando', 'em_transito'].includes(status) && (
          <div className="space-y-4">
            {status === 'aceito' && (
              <button
                onClick={() => handleUpdateStatus('buscando')}
                disabled={updatingStatus}
                className="w-full bg-orange-500 text-white py-4 rounded-2xl font-black text-sm flex items-center justify-center gap-2"
              >
                {updatingStatus ? <Loader2 className="animate-spin" /> : <Truck size={18} />}
                Iniciar Coleta
              </button>
            )}

            {status === 'buscando' && (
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
                  {updatingStatus ? <Loader2 className="animate-spin" /> : <CheckCircle2 size={18} />}
                  Confirmar PIN e Iniciar Viagem
                </button>
              </div>
            )}

            {status === 'em_transito' && (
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
                  {updatingStatus ? <Loader2 className="animate-spin" /> : <CheckCircle2 size={18} />}
                  Confirmar PIN e Finalizar
                </button>
              </div>
            )}
          </div>
        )}

        {/* PINs DO CLIENTE */}
        {isOwner && ['aceito', 'buscando', 'em_transito'].includes(status) && (
          <div className="grid grid-cols-2 gap-4">
            <div className={`p-4 rounded-2xl border-2 ${status === 'buscando' ? 'border-blue-500 bg-blue-50' : 'border-slate-200 bg-slate-50'}`}>
              <p className="text-xs font-bold text-slate-500 mb-1">PIN Coleta</p>
              <p className="text-2xl font-black text-slate-800">{freight.delivery?.pickupCode || '----'}</p>
            </div>
            <div className={`p-4 rounded-2xl border-2 ${status === 'em_transito' ? 'border-green-500 bg-green-50' : 'border-slate-200 bg-slate-50'}`}>
              <p className="text-xs font-bold text-slate-500 mb-1">PIN Entrega</p>
              <p className="text-2xl font-black text-slate-800">{freight.delivery?.deliveryCode || '----'}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
