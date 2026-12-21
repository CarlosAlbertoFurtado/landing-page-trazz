import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Check, User, Truck, ShieldCheck, Mail, Lock, Gift, CheckCircle } from 'lucide-react';
import { AuthService, ReferralService } from '../services/api';

export default function Cadastro() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [termosAceitos, setTermosAceitos] = useState(false);
  const [perfilAtivo, setPerfilAtivo] = useState(null);
  const [form, setForm] = useState({ nome: '', sobrenome: '', email: '', phone: '', password: '', referralCode: '' });
  const [error, setError] = useState('');
  const [referralValid, setReferralValid] = useState(null);
  const [checkingReferral, setCheckingReferral] = useState(false);

  const finalizarCadastro = async (tipo) => {
    if (!termosAceitos || !form.nome || !form.email || !form.password) {
      setError('Preencha os dados e aceite o compromisso de segurança.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (form.password.length < 6) {
      setError('Sua senha deve ter pelo menos 6 letras ou números.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setPerfilAtivo(tipo);
    setLoading(true);
    setError('');

    try {
      let cleanPhone = form.phone ? form.phone.replace(/\D/g, '') : undefined;
      const payload = {
        name: `${form.nome} ${form.sobrenome}`.trim(),
        email: form.email,
        password: form.password,
        isDriver: tipo === 'motorista',
      };
      if (cleanPhone) {
        payload.phone = cleanPhone;
      }
      if (form.referralCode.trim()) {
        payload.referralCode = form.referralCode.trim().toUpperCase();
      }
      const result = await AuthService.register(payload);
      sessionStorage.setItem('user_nome', form.nome);
      sessionStorage.setItem('user_tipo', tipo);
      if (result.user?.id) sessionStorage.setItem('user_id', result.user.id);
      navigate('/dashboard');
    } catch (err) {
      const msg = err.response?.data?.error || err.message || '';
      setError(msg || 'Erro ao criar conta. Tente novamente.');
      setPerfilAtivo(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto py-8 px-4 page-fade">
      <div className="bg-white p-6 md:p-8 rounded-[2rem] shadow-xl border border-slate-100">
        
        <div className="text-center mb-6">
            <div className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-600 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest mb-3 border border-blue-100">
               <ShieldCheck size={12}/> Mural de Anúncios e Oportunidades
            </div>
            <h2 className="text-2xl md:text-3xl font-black italic tracking-tighter text-slate-900 leading-none">Faça parte do time</h2>
            <p className="text-slate-500 text-xs md:text-sm font-bold mt-1.5">Junte-se a milhares de pessoas ganhando dinheiro</p>
          </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-xl text-xs md:text-sm font-semibold border border-red-200 mb-4 text-center">
            ⚠️ {error}
          </div>
        )}

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <input type="text" placeholder="Nome" className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl p-3.5 md:p-4 text-slate-800 font-bold outline-none transition-all focus:border-blue-500 focus:bg-white focus:shadow-lg focus:shadow-blue-500/10" 
              onChange={e => setForm({...form, nome: e.target.value})} disabled={loading} />
            <input type="text" placeholder="Sobrenome" className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl p-3.5 md:p-4 text-slate-800 font-bold outline-none transition-all focus:border-blue-500 focus:bg-white focus:shadow-lg focus:shadow-blue-500/10" 
              onChange={e => setForm({...form, sobrenome: e.target.value})} disabled={loading} />
          </div>
          
          <div className="relative">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input type="email" placeholder="Seu melhor e-mail" className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl p-3.5 md:p-4 pl-12 md:pl-14 text-slate-800 font-bold outline-none transition-all focus:border-blue-500 focus:bg-white focus:shadow-lg focus:shadow-blue-500/10" 
              onChange={e => setForm({...form, email: e.target.value})} disabled={loading} />
          </div>

          <input type="tel" placeholder="WhatsApp para contato" className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl p-3.5 md:p-4 text-slate-800 font-bold outline-none transition-all focus:border-blue-500 focus:bg-white focus:shadow-lg focus:shadow-blue-500/10" 
            onChange={e => setForm({...form, phone: e.target.value})} disabled={loading} />

          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input type="password" placeholder="Crie uma senha segura" className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl p-3.5 md:p-4 pl-12 md:pl-14 text-slate-800 font-bold outline-none transition-all focus:border-blue-500 focus:bg-white focus:shadow-lg focus:shadow-blue-500/10" 
              onChange={e => setForm({...form, password: e.target.value})} disabled={loading} />
          </div>

          {/* BÔNUS (Gatilho: Ganho Imediato) */}
          <div className="p-4 rounded-xl border-2 border-green-100 bg-green-50/30">
            <div className="flex items-center gap-1.5 mb-2.5">
              <Gift size={16} className="text-green-600" />
              <span className="text-[10px] font-black uppercase tracking-widest text-green-700">Tem um código de amigo?</span>
            </div>
            <input 
              type="text" 
              placeholder="Digite aqui para ganhar R$ 10,00" 
              className="w-full bg-white border-2 border-green-200 focus:border-green-400 rounded-xl p-3.5 md:p-4 text-center uppercase tracking-widest text-slate-800 font-bold outline-none transition-all" 
              value={form.referralCode}
              onChange={async (e) => {
                const code = e.target.value.toUpperCase();
                setForm({...form, referralCode: code});
                if (code.length >= 10) {
                  setCheckingReferral(true);
                  try {
                    const result = await ReferralService.validateCode(code);
                    setReferralValid(result);
                  } catch { setReferralValid({ valid: false }); }
                  setCheckingReferral(false);
                }
              }}
            />
            {referralValid?.valid && (
              <p className="text-[10px] text-green-600 mt-2 flex items-center justify-center gap-1 font-bold">
                <CheckCircle size={11} /> Bônus de R$ 10,00 Ativado! 🎉
              </p>
            )}
            {checkingReferral && (
              <p className="text-[10px] text-slate-500 mt-2 text-center font-bold">Validando código...</p>
            )}
          </div>

          {/* ACORDO (Blindagem Sutil) */}
          <div 
            onClick={() => setTermosAceitos(!termosAceitos)}
            className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex items-start gap-3 ${termosAceitos ? 'border-green-500 bg-green-50/50' : 'border-slate-100 bg-slate-50 hover:border-slate-200'}`}
          >
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all shrink-0 ${termosAceitos ? 'bg-green-500 text-white shadow-md' : 'bg-white border-2 border-slate-200'}`}>
              {termosAceitos && <Check size={18} strokeWidth={4} />}
            </div>
            <div>
              <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-800">Compromisso de Privacidade</h4>
              <p className="text-[9px] text-slate-500 leading-tight mt-0.5 font-bold">
                Entendo que o <span className="text-blue-600">TRAZZ</span> protege meus dados e não coleta documentos sensíveis. Aceito que a plataforma é um mural de anúncios e sou responsável pelas minhas negociações.
              </p>
            </div>
          </div>

          <div className="pt-3">
             <p className="text-center font-black text-[9px] uppercase tracking-[0.2em] mb-4 text-slate-400">
                Escolha como quer começar:
             </p>

             <div className="grid grid-cols-2 gap-3">
                <div 
                  onClick={() => finalizarCadastro('cliente')}
                  className={`p-4 rounded-xl border-2 border-slate-100 flex flex-col items-center cursor-pointer hover:border-blue-400 hover:bg-blue-50/30 transition-all group ${loading && perfilAtivo === 'cliente' ? 'opacity-50' : ''}`}
                >
                  <div className="bg-blue-100 p-3 rounded-xl text-blue-600 mb-2 group-hover:scale-110 transition-transform">
                    <User size={24} />
                  </div>
                  <h3 className="font-black text-xs text-slate-800">SOU CLIENTE</h3>
                  <p className="text-[7px] font-bold text-slate-400 uppercase mt-0.5">Preciso de Frete</p>
                  {loading && perfilAtivo === 'cliente' && <Loader2 className="animate-spin mt-1.5 text-blue-600" size={14} />}
                </div>

                <div 
                  onClick={() => finalizarCadastro('motorista')}
                  className={`p-4 rounded-xl border-2 border-slate-100 flex flex-col items-center cursor-pointer hover:border-orange-400 hover:bg-orange-50/30 transition-all group ${loading && perfilAtivo === 'motorista' ? 'opacity-50' : ''}`}
                >
                  <div className="bg-orange-100 p-3 rounded-xl text-orange-600 mb-2 group-hover:scale-110 transition-transform">
                    <Truck size={24} />
                  </div>
                  <h3 className="font-black text-xs text-slate-800">SOU MOTORISTA</h3>
                  <p className="text-[7px] font-bold text-slate-400 uppercase mt-0.5">Quero Trabalhar</p>
                  {loading && perfilAtivo === 'motorista' && <Loader2 className="animate-spin mt-1.5 text-orange-600" size={14} />}
                </div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}
