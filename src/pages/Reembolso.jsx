import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Shield, RefreshCw, AlertCircle, Send, Loader2 } from 'lucide-react';
import { AuthService, RefundService } from '../services/api';
import { useToast } from '../components/Toast';

export default function Reembolso() {
  const navigate = useNavigate();
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    freightId: '',
    reason: '',
    details: '',
  });

  useEffect(() => {
    const user = AuthService.getUser();
    if (user) {
      setForm(prev => ({
        ...prev,
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
      }));
    }
  }, []);

  const handleChange = (field) => (event) => {
    setForm(prev => ({ ...prev, [field]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setLoading(true);
      await RefundService.requestRefund(form);
      toast.success('Pedido enviado! Retornaremos em ate 48h uteis.');
      setForm(prev => ({ ...prev, reason: '', details: '', freightId: '' }));
    } catch (err) {
      toast.error(err.response?.data?.error || 'Nao foi possivel enviar o pedido de reembolso.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-12">
      <div className="max-w-4xl mx-auto">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-slate-500 hover:text-blue-600 transition-colors mb-8 font-black uppercase tracking-widest text-xs"
        >
          <ArrowLeft size={16} /> Voltar
        </button>

        <div className="bg-white rounded-[3rem] p-10 md:p-16 shadow-premium border border-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-orange-500/5 rounded-full blur-3xl -mr-32 -mt-32"></div>

          <div className="text-center mb-12">
            <div className="w-20 h-20 bg-orange-600 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-orange-500/20 rotate-3">
              <RefreshCw size={40} className="text-white" />
            </div>
            <h1 className="text-5xl font-black italic uppercase tracking-tighter text-slate-900 leading-none">Politica de Reembolso</h1>
            <p className="text-orange-600 text-sm font-black mt-4 tracking-[0.2em] uppercase text-center bg-orange-50 inline-block px-4 py-2 rounded-full">Transparencia e Confianca</p>
          </div>

          <div className="space-y-8 text-slate-600 leading-relaxed font-medium text-justify">
            <div className="bg-gradient-to-br from-orange-50 to-amber-50 p-8 rounded-[2.5rem] border-2 border-orange-200 text-slate-800 shadow-lg relative overflow-hidden group">
              <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:scale-110 transition-transform">
                <Shield size={120} className="text-orange-600" />
              </div>
              <h2 className="text-2xl font-black italic uppercase tracking-tight mb-4 flex items-center gap-3 text-orange-600">
                <Shield size={24} className="fill-orange-600" /> Nosso compromisso com voce
              </h2>
              <p className="text-sm font-bold leading-relaxed mb-4 opacity-90">
                A TRAZZ se compromete a analisar cada pedido de forma justa, com prazo de retorno e trilha de atendimento registrada.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                <h3 className="text-slate-900 font-black uppercase tracking-tight mb-4 italic flex items-center gap-2 text-sm">
                  <RefreshCw size={18} className="text-green-600" /> Quando voce pode pedir reembolso
                </h3>
                <ul className="space-y-3 text-xs font-bold text-slate-500">
                  <li className="flex items-start gap-2"><div className="w-1.5 h-1.5 rounded-full bg-green-500 mt-1.5 shrink-0" />Motorista nao apareceu no local e horario combinados.</li>
                  <li className="flex items-start gap-2"><div className="w-1.5 h-1.5 rounded-full bg-green-500 mt-1.5 shrink-0" />Motorista recusou realizar o frete apos aceitar.</li>
                  <li className="flex items-start gap-2"><div className="w-1.5 h-1.5 rounded-full bg-green-500 mt-1.5 shrink-0" />Houve dano relevante durante o transporte.</li>
                  <li className="flex items-start gap-2"><div className="w-1.5 h-1.5 rounded-full bg-green-500 mt-1.5 shrink-0" />Frete nao foi realizado por motivo alheio ao cliente.</li>
                </ul>
              </div>

              <div className="bg-red-50/30 p-8 rounded-[2rem] border border-red-100 shadow-sm">
                <h3 className="text-red-900 font-black uppercase tracking-tight mb-4 italic flex items-center gap-2 text-sm">
                  <AlertCircle size={18} className="text-red-600" /> Quando nao ha reembolso
                </h3>
                <ul className="space-y-3 text-xs font-bold text-red-700/70">
                  <li className="flex items-start gap-2"><div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />Cancelamento apos deslocamento do motorista.</li>
                  <li className="flex items-start gap-2"><div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />Ausencia no local de coleta no horario acordado.</li>
                  <li className="flex items-start gap-2"><div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />Itens enviados divergem do combinado no anuncio.</li>
                </ul>
              </div>
            </div>

            <div className="p-8 bg-slate-50 rounded-[2rem] border border-slate-200">
              <h3 className="text-slate-900 font-black uppercase tracking-tight mb-3 italic flex items-center gap-2 text-sm">
                <RefreshCw size={18} className="text-blue-600" /> Solicitar reembolso
              </h3>
              <p className="text-xs font-bold text-slate-500 leading-relaxed mb-6">
                Preencha o formulario abaixo. O pedido vai direto para o time responsavel e voce recebe retorno em ate 48 horas uteis.
              </p>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <input
                    value={form.name}
                    onChange={handleChange('name')}
                    placeholder="Seu nome"
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500"
                    required
                  />
                  <input
                    value={form.email}
                    onChange={handleChange('email')}
                    type="email"
                    placeholder="Seu e-mail"
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500"
                    required
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <input
                    value={form.phone}
                    onChange={handleChange('phone')}
                    placeholder="Telefone (opcional)"
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500"
                  />
                  <input
                    value={form.freightId}
                    onChange={handleChange('freightId')}
                    placeholder="ID do frete (opcional)"
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500"
                  />
                </div>

                <input
                  value={form.reason}
                  onChange={handleChange('reason')}
                  placeholder="Motivo principal do reembolso"
                  className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500"
                  required
                />

                <textarea
                  value={form.details}
                  onChange={handleChange('details')}
                  placeholder="Descreva o ocorrido com detalhes (datas, valores, contexto)."
                  className="w-full min-h-36 bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-semibold outline-none focus:border-blue-500 resize-y"
                  required
                />

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-blue-600 text-white py-3.5 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-blue-700 transition-all disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {loading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                  {loading ? 'Enviando...' : 'Enviar pedido de reembolso'}
                </button>
              </form>
            </div>

            <div className="pt-8 text-center">
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 animate-pulse">
                SUA SOLICITACAO SERA ANALISADA COM PRIORIDADE
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
