import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Wallet, ArrowUpRight, ArrowDownLeft, 
  History, Loader2, ArrowLeft, TrendingUp, 
  DollarSign, CheckCircle2, Clock, AlertCircle,
  TrendingDown, PlusCircle, CreditCard, Banknote, Package, Gift
} from 'lucide-react';
import { ProfileService } from '../services/api';
import { useToast } from '../components/Toast';

export default function Carteira() {
  const navigate = useNavigate();
  const toast = useToast();
  const [wallet, setWallet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [pixKey, setPixKey] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);

  const loadWallet = useCallback(async () => {
    try {
      setLoading(true);
      const data = await ProfileService.getWallet();
      setWallet(data);
    } catch {
      toast.error('Erro ao carregar carteira');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadWallet();
  }, [loadWallet]);

  const handleWithdraw = async (e) => {
    e.preventDefault();
    if (!withdrawAmount || !pixKey) return;

    try {
      setWithdrawing(true);
      await ProfileService.requestWithdrawal(withdrawAmount, pixKey);
      toast.success('Saque solicitado com sucesso!');
      setShowWithdrawModal(false);
      setWithdrawAmount('');
      setPixKey('');
      loadWallet();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erro ao processar saque');
    } finally {
      setWithdrawing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0A0F1A]">
        <Loader2 className="animate-spin text-blue-600" size={32} />
      </div>
    );
  }

  const balanceBRL = ((wallet?.balance || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const allTransactions = wallet?.transactions || [];
  
  const monthlyEarnings = allTransactions
    .filter(t => t.amount > 0 && new Date(t.createdAt) >= startOfMonth)
    .reduce((sum, t) => sum + t.amount, 0);
  
  const totalWithdrawals = allTransactions
    .filter(t => t.type === 'withdrawal')
    .length;

  return (
    <div className="min-h-screen bg-[#0A0F1A] text-white pb-24 page-fade">
      <div className="max-w-md mx-auto">
        {/* HEADER */}
        <div className="flex items-center gap-3 px-4 pt-6 pb-4">
          <button onClick={() => navigate(-1)} className="p-2 bg-white/5 rounded-xl hover:bg-white/10 transition-all">
            <ArrowLeft size={18} />
          </button>
          <h1 className="text-xl font-black italic uppercase tracking-tighter">Minha Grana</h1>
        </div>

        <div className="px-4 space-y-4">
          {/* BALANCE CARD COMPACTO */}
          <div className="bg-gradient-to-br from-blue-600 to-blue-800 rounded-2xl p-5 shadow-lg shadow-blue-500/20 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-6 opacity-10">
              <Wallet size={80} />
            </div>
            <p className="text-blue-100 text-[9px] font-black uppercase tracking-widest mb-1">Saldo Disponível</p>
            <h2 className="text-3xl font-black tracking-tighter mb-4">{balanceBRL}</h2>
            
            <div className="flex gap-2">
              <button 
                onClick={() => setShowWithdrawModal(true)}
                className="bg-white text-blue-600 px-4 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest hover:scale-105 active:scale-95 transition-all flex items-center gap-1.5"
              >
                <ArrowUpRight size={14} /> Sacar PIX
              </button>
              <div className="flex-1 bg-blue-900/30 rounded-xl p-3 border border-blue-400/20 flex items-center justify-between">
                <div>
                  <p className="text-[8px] text-blue-200 font-bold uppercase">Taxa</p>
                  <p className="text-[10px] font-black">GRÁTIS</p>
                </div>
                <CheckCircle2 size={14} className="text-blue-300" />
              </div>
            </div>
          </div>

          {/* BANNER INDIQUE & GANHE */}
          <button 
            onClick={() => navigate('/indique')}
            className="w-full bg-gradient-to-r from-emerald-600 to-green-700 rounded-2xl p-4 shadow-lg shadow-emerald-500/20 relative overflow-hidden text-left flex items-center justify-between group active:scale-95 transition-all"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-10 -mt-10 blur-xl"></div>
            <div className="relative z-10 flex items-center gap-4">
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                <Gift size={20} className="text-white" />
              </div>
              <div>
                <h3 className="font-black italic uppercase tracking-tighter text-white text-sm">Indique & Ganhe</h3>
                <p className="text-green-100 text-[9px] font-bold mt-0.5">R$ 10 agora + 10% de tudo para sempre!</p>
              </div>
            </div>
            <div className="bg-white/20 p-2 rounded-lg relative z-10 group-hover:bg-white/30 transition-colors">
              <ArrowUpRight size={16} className="text-white" />
            </div>
          </button>

          {/* CALCULADORA DE LUCRO - MIGRADA DO DASHBOARD */}
          <div className="bg-[#1E293B]/70 rounded-2xl p-4 border border-white/5">
            <h2 className="text-sm font-black flex items-center gap-2 text-white uppercase tracking-tighter italic mb-3">
              <TrendingUp size={16} className="text-emerald-400" /> Calculadora de Lucro
            </h2>
            <div className="space-y-2.5">
              <div>
                <label className="text-[7px] font-black text-slate-400 uppercase tracking-widest mb-1 block">Valor do Lance (R$)</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 font-black text-slate-500">R$</span>
                  <input 
                    type="number" 
                    step="0.01" 
                    placeholder="0,00" 
                    id="profit-bid"
                    className="w-full bg-[#0F172A] border border-white/5 rounded-xl p-2.5 pl-9 font-black text-sm focus:border-blue-500 focus:outline-none transition-all"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[7px] font-black text-slate-400 uppercase tracking-widest mb-1 block">Distância (km)</label>
                  <input 
                    type="number" 
                    step="0.1" 
                    placeholder="0" 
                    id="profit-distance"
                    className="w-full bg-[#0F172A] border border-white/5 rounded-xl p-2.5 font-black text-sm focus:border-blue-500 focus:outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="text-[7px] font-black text-slate-400 uppercase tracking-widest mb-1 block">Combustível (R$/L)</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    placeholder="6,50" 
                    defaultValue="6.50"
                    id="profit-fuel"
                    className="w-full bg-[#0F172A] border border-white/5 rounded-xl p-2.5 font-black text-sm focus:border-blue-500 focus:outline-none transition-all"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[7px] font-black text-slate-400 uppercase tracking-widest mb-1 block">Autonomia (km/L)</label>
                  <input 
                    type="number" 
                    step="0.1" 
                    placeholder="10" 
                    defaultValue="10"
                    id="profit-autonomy"
                    className="w-full bg-[#0F172A] border border-white/5 rounded-xl p-2.5 font-black text-sm focus:border-blue-500 focus:outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="text-[7px] font-black text-slate-400 uppercase tracking-widest mb-1 block">Outros Custos (R$)</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    placeholder="0" 
                    defaultValue="0"
                    id="profit-other"
                    className="w-full bg-[#0F172A] border border-white/5 rounded-xl p-2.5 font-black text-sm focus:border-blue-500 focus:outline-none transition-all"
                  />
                </div>
              </div>
              <button 
                type="button" 
                onClick={() => {
                  const bid = parseFloat(document.getElementById('profit-bid')?.value) || 0;
                  const distance = parseFloat(document.getElementById('profit-distance')?.value) || 0;
                  const fuelPrice = parseFloat(document.getElementById('profit-fuel')?.value) || 6.5;
                  const autonomy = parseFloat(document.getElementById('profit-autonomy')?.value) || 10;
                  const otherCosts = parseFloat(document.getElementById('profit-other')?.value) || 0;

                  const totalKm = distance * 2;
                  const fuelCost = (totalKm / autonomy) * fuelPrice;
                  const totalCosts = fuelCost + otherCosts;
                  const profit = bid - totalCosts;

                  toast.success(`Lucro: R$ ${profit.toFixed(2)} | Custos: R$ ${totalCosts.toFixed(2)}`);
                }}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-lg font-black text-[9px] uppercase tracking-widest transition-all active:scale-[0.97] shadow-sm shadow-emerald-600/25"
              >
                Calcular Lucro
              </button>
            </div>
          </div>

          {/* QUICK STATS COMPACTOS */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="bg-[#1E293B] p-3.5 rounded-xl border border-white/5">
              <div className="w-8 h-8 bg-green-500/10 rounded-lg flex items-center justify-center text-green-500 mb-2">
                <TrendingUp size={16} />
              </div>
              <p className="text-[8px] text-slate-400 font-bold uppercase tracking-widest mb-0.5">Ganhos (Mês)</p>
              <p className="text-base font-black">{(monthlyEarnings / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</p>
            </div>
            <div className="bg-[#1E293B] p-3.5 rounded-xl border border-white/5">
              <div className="w-8 h-8 bg-blue-500/10 rounded-lg flex items-center justify-center text-blue-500 mb-2">
                <History size={16} />
              </div>
              <p className="text-[8px] text-slate-400 font-bold uppercase tracking-widest mb-0.5">Saques</p>
              <p className="text-base font-black">{String(totalWithdrawals).padStart(2, '0')}</p>
            </div>
          </div>

          {/* HISTORY COMPACTO */}
          <div className="bg-[#1E293B]/50 rounded-2xl p-4 border border-white/5">
            <h3 className="text-sm font-black uppercase tracking-tighter mb-3 flex items-center gap-1.5">
              <History size={16} className="text-blue-500" /> Últimas Transações
            </h3>

            <div className="space-y-2">
              {wallet?.transactions?.length === 0 ? (
                <div className="text-center py-6 opacity-30">
                  <p className="text-2xl mb-1">📭</p>
                  <p className="font-bold text-[10px]">Nenhuma transação</p>
                </div>
              ) : (
                wallet?.transactions?.slice(0, 6).map((t) => (
                  <div key={t.id} className="flex items-center justify-between p-2.5 bg-[#0F172A] rounded-xl border border-white/5 group hover:border-blue-500/30 transition-all">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        t.amount > 0 ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'
                      }`}>
                        {t.amount > 0 ? <ArrowDownLeft size={14} /> : <ArrowUpRight size={14} />}
                      </div>
                      <div className="min-w-0">
                        <p className="font-black text-[11px] text-white group-hover:text-blue-400 transition-colors truncate">{t.description}</p>
                        <p className="text-[8px] text-slate-500 font-bold uppercase">
                          {new Date(t.createdAt).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`font-black text-[11px] ${t.amount > 0 ? 'text-green-500' : 'text-white'}`}>
                        {t.amount > 0 ? '+' : ''}{(t.amount / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                      </p>
                      <span className={`text-[7px] font-black uppercase px-1.5 py-0.5 rounded-full ${
                        t.status === 'completed' ? 'bg-green-500/10 text-green-500' : 'bg-amber-500/10 text-amber-500'
                      }`}>
                        {t.status === 'completed' ? 'Ok' : 'Pend'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* WITHDRAW MODAL COMPACTO */}
      {showWithdrawModal && (
        <div className="fixed inset-0 bg-[#0A0F1A]/90 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#1E293B] w-full max-w-sm rounded-2xl p-6 border border-white/10 shadow-xl animate-in fade-in zoom-in duration-300">
            <h2 className="text-xl font-black italic uppercase tracking-tighter mb-1">Solicitar Saque</h2>
            <p className="text-slate-400 text-[10px] font-bold mb-5">Valor enviado para sua chave PIX em até 24h.</p>

            <form onSubmit={handleWithdraw} className="space-y-4">
              <div>
                <label className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1.5 block">Valor do Saque</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 font-black text-slate-500">R$</span>
                  <input 
                    type="number" 
                    step="0.01"
                    min="20"
                    required
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    className="w-full bg-[#0F172A] border border-white/5 rounded-xl p-3 pl-9 font-black text-base focus:border-blue-500 focus:outline-none transition-all"
                    placeholder="0,00"
                  />
                </div>
                <p className="text-[7px] text-slate-500 font-bold mt-1 italic">* Mínimo: R$ 20,00</p>
              </div>

              <div>
                <label className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1.5 block">Sua Chave PIX</label>
                <input 
                  type="text" 
                  required
                  value={pixKey}
                  onChange={(e) => setPixKey(e.target.value)}
                  className="w-full bg-[#0F172A] border border-white/5 rounded-xl p-3 font-black text-sm focus:border-blue-500 focus:outline-none transition-all"
                  placeholder="CPF, E-mail ou Celular"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button 
                  type="button"
                  onClick={() => setShowWithdrawModal(false)}
                  className="flex-1 bg-white/5 text-white py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-white/10 transition-all"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  disabled={withdrawing}
                  className="flex-1 bg-blue-600 text-white px-4 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-blue-500 disabled:opacity-50 transition-all flex items-center justify-center gap-1.5"
                >
                  {withdrawing ? <Loader2 className="animate-spin" size={14} /> : <CheckCircle2 size={14} />}
                  Confirmar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
