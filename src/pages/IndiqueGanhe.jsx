import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Users, Gift, Copy, Share2, CheckCircle2,
  Loader2, TrendingUp, DollarSign, UserPlus, Repeat,
  ChevronRight, Sparkles, Crown, Zap
} from 'lucide-react';
import { ReferralService } from '../services/api';
import { useToast } from '../components/Toast';

export default function IndiqueGanhe() {
  const navigate = useNavigate();
  const toast = useToast();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  const loadStats = useCallback(async () => {
    try {
      setLoading(true);
      const data = await ReferralService.getStats();
      setStats(data);
    } catch {
      toast.error('Erro ao carregar dados de indicação');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const handleCopy = () => {
    if (!stats?.referralCode) return;
    const link = `${window.location.origin}/cadastro?ref=${stats.referralCode}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    toast.success('Link copiado!');
    setTimeout(() => setCopied(false), 3000);
  };

  const handleShare = () => {
    if (!stats?.referralCode) return;
    const link = `${window.location.origin}/cadastro?ref=${stats.referralCode}`;
    const text = `🚚 Baixe o TRAZZ e ganhe R$ 10 de bônus! Use meu código: ${stats.referralCode}\n\n${link}`;
    
    if (navigator.share) {
      navigator.share({ title: 'TRAZZ — Indique e Ganhe', text }).catch(() => {});
    } else {
      navigator.clipboard.writeText(text);
      toast.success('Texto de convite copiado!');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0A0F1A]">
        <Loader2 className="animate-spin text-blue-600" size={32} />
      </div>
    );
  }

  const totalEarnedBRL = ((stats?.totalEarned || 0) / 100).toFixed(2);
  const signupBonusBRL = ((stats?.totalSignupBonus || 0) / 100).toFixed(2);
  const recurringBRL = ((stats?.totalRecurringEarned || 0) / 100).toFixed(2);

  return (
    <div className="min-h-screen bg-[#0A0F1A] text-white pb-24 page-fade">
      <div className="max-w-md mx-auto">
        {/* HEADER */}
        <div className="flex items-center gap-3 px-4 pt-6 pb-4">
          <button onClick={() => navigate(-1)} className="p-2 bg-white/5 rounded-xl hover:bg-white/10 transition-all">
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-xl font-black italic uppercase tracking-tighter">Indique & Ganhe</h1>
            <p className="text-[8px] font-black text-blue-400 uppercase tracking-widest">Renda passiva para sempre</p>
          </div>
        </div>

        <div className="px-4 space-y-4">

          {/* HERO CARD — Quanto já ganhou */}
          <div className="bg-gradient-to-br from-emerald-600 via-emerald-700 to-green-800 rounded-2xl p-5 shadow-lg shadow-emerald-500/20 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-40 h-40 bg-white/5 rounded-full -mr-16 -mt-16 blur-xl"></div>
            <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/5 rounded-full -ml-12 -mb-12 blur-xl"></div>
            
            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 bg-white/10 rounded-lg flex items-center justify-center">
                  <Crown size={18} className="text-yellow-300" />
                </div>
                <p className="text-green-100 text-[9px] font-black uppercase tracking-widest">Total acumulado</p>
              </div>
              <h2 className="text-3xl font-black tracking-tighter mb-1">R$ {totalEarnedBRL}</h2>
              <p className="text-green-200 text-[10px] font-bold">
                {stats?.totalReferred || 0} pessoa(s) indicadas
              </p>
            </div>
          </div>

          {/* BREAKDOWN — Bônus vs Recorrente */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="bg-[#1E293B] p-3.5 rounded-xl border border-white/5">
              <div className="w-8 h-8 bg-blue-500/10 rounded-lg flex items-center justify-center text-blue-500 mb-2">
                <UserPlus size={16} />
              </div>
              <p className="text-[8px] text-slate-400 font-bold uppercase tracking-widest mb-0.5">Bônus Cadastro</p>
              <p className="text-base font-black text-blue-400">R$ {signupBonusBRL}</p>
              <p className="text-[7px] text-slate-500 font-bold mt-1">R$ 10 por indicação</p>
            </div>
            <div className="bg-[#1E293B] p-3.5 rounded-xl border border-white/5">
              <div className="w-8 h-8 bg-emerald-500/10 rounded-lg flex items-center justify-center text-emerald-500 mb-2">
                <Repeat size={16} />
              </div>
              <p className="text-[8px] text-slate-400 font-bold uppercase tracking-widest mb-0.5">Recorrente</p>
              <p className="text-base font-black text-emerald-400">R$ {recurringBRL}</p>
              <p className="text-[7px] text-slate-500 font-bold mt-1">10% da taxa por frete</p>
            </div>
          </div>

          {/* MEU CÓDIGO — Compartilhar */}
          <div className="bg-[#1E293B]/70 rounded-2xl p-5 border border-white/5">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles size={16} className="text-yellow-400" />
              <h3 className="text-sm font-black uppercase tracking-tighter italic">Seu código exclusivo</h3>
            </div>
            
            <div className="bg-[#0F172A] rounded-xl p-4 mb-4 text-center border border-white/10">
              <p className="text-2xl font-black tracking-[0.3em] text-blue-400">
                {stats?.referralCode || '---'}
              </p>
            </div>

            <div className="flex gap-2.5">
              <button
                onClick={handleCopy}
                className={`flex-1 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all active:scale-95 flex items-center justify-center gap-1.5 ${
                  copied 
                    ? 'bg-green-600 text-white' 
                    : 'bg-white/5 text-white hover:bg-white/10 border border-white/10'
                }`}
              >
                {copied ? <CheckCircle2 size={14} /> : <Copy size={14} />}
                {copied ? 'Copiado!' : 'Copiar Link'}
              </button>
              <button
                onClick={handleShare}
                className="flex-1 bg-blue-600 text-white py-3 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-blue-500 transition-all active:scale-95 flex items-center justify-center gap-1.5"
              >
                <Share2 size={14} />
                Compartilhar
              </button>
            </div>
          </div>

          {/* COMO FUNCIONA */}
          <div className="bg-[#1E293B]/50 rounded-2xl p-5 border border-white/5">
            <h3 className="text-sm font-black uppercase tracking-tighter italic mb-4 flex items-center gap-2">
              <Zap size={16} className="text-yellow-400" /> Como funciona
            </h3>
            <div className="space-y-4">
              {[
                { step: '1', icon: <Share2 size={14} />, title: 'Compartilhe seu link', desc: 'Envie para amigos motoristas ou clientes' },
                { step: '2', icon: <UserPlus size={14} />, title: 'Amigo se cadastra', desc: 'Vocês dois ganham R$ 10 de bônus na hora' },
                { step: '3', icon: <Repeat size={14} />, title: 'Amigo faz fretes', desc: 'Você ganha 10% da taxa de cada frete dele — para sempre' },
              ].map((item) => (
                <div key={item.step} className="flex items-start gap-3">
                  <div className="w-7 h-7 bg-blue-600/20 rounded-lg flex items-center justify-center text-blue-400 font-black text-xs flex-shrink-0 mt-0.5">
                    {item.step}
                  </div>
                  <div>
                    <p className="font-black text-[11px] text-white">{item.title}</p>
                    <p className="text-[9px] text-slate-400 font-bold mt-0.5">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* GANHOS RECORRENTES RECENTES */}
          {stats?.recentRecurring?.length > 0 && (
            <div className="bg-[#1E293B]/50 rounded-2xl p-4 border border-white/5">
              <h3 className="text-sm font-black uppercase tracking-tighter italic mb-3 flex items-center gap-1.5">
                <TrendingUp size={16} className="text-emerald-400" /> Ganhos Recorrentes
              </h3>
              <div className="space-y-2">
                {stats.recentRecurring.map((t) => (
                  <div key={t.id} className="flex items-center justify-between p-2.5 bg-[#0F172A] rounded-xl border border-white/5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 bg-emerald-500/10 rounded-lg flex items-center justify-center text-emerald-500">
                        <DollarSign size={14} />
                      </div>
                      <div>
                        <p className="font-black text-[10px] text-white truncate max-w-[180px]">{t.description}</p>
                        <p className="text-[8px] text-slate-500 font-bold">
                          {new Date(t.createdAt).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                    </div>
                    <p className="text-[11px] font-black text-emerald-400">
                      +R$ {(t.amount / 100).toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* INDICAÇÕES — Lista */}
          <div className="bg-[#1E293B]/50 rounded-2xl p-4 border border-white/5">
            <h3 className="text-sm font-black uppercase tracking-tighter italic mb-3 flex items-center gap-1.5">
              <Users size={16} className="text-blue-400" /> Pessoas indicadas ({stats?.totalReferred || 0}/{stats?.maxReferrals || 50})
            </h3>
            
            {(!stats?.referrals || stats.referrals.length === 0) ? (
              <div className="text-center py-8 opacity-40">
                <Gift size={32} className="mx-auto mb-2 text-slate-500" />
                <p className="text-[10px] font-bold text-slate-500">Nenhuma indicação ainda</p>
                <p className="text-[8px] text-slate-600 font-bold mt-1">Compartilhe seu link e comece a ganhar!</p>
              </div>
            ) : (
              <div className="space-y-2">
                {stats.referrals.map((r) => (
                  <div key={r.id} className="flex items-center justify-between p-2.5 bg-[#0F172A] rounded-xl border border-white/5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 bg-blue-500/10 rounded-lg flex items-center justify-center text-blue-400">
                        <UserPlus size={14} />
                      </div>
                      <div>
                        <p className="text-[8px] text-slate-500 font-bold uppercase">
                          {new Date(r.createdAt).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                    </div>
                    <p className="text-[11px] font-black text-blue-400">
                      +R$ {(r.creditEarned / 100).toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
