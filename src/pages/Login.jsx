import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthService } from '../services/api';
import { ShieldCheck, ArrowRight, Mail, Lock, Loader2 } from 'lucide-react';

export default function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await AuthService.login(form);
      sessionStorage.removeItem('trazz_app_intro_seen');
      sessionStorage.setItem('user_nome', data.user.name);
      sessionStorage.setItem('user_tipo', data.user.isDriver ? 'motorista' : 'cliente');
      navigate('/dashboard');
    } catch (err) {
      if (err.code === 'ERR_NETWORK' || err.message?.includes('Network')) {
        setError('Sem conexÃ£o com o servidor. O backend pode estar iniciando - aguarde ~30s e tente de novo.');
      } else if (err.response?.status >= 500) {
        setError('Servidor indisponivel no momento. Tente novamente em instantes.');
      } else {
        setError(err.response?.data?.error || 'E-mail ou senha incorretos.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 page-fade mesh-gradient relative overflow-hidden">
      {/* Elementos decorativos de fundo para profundidade - Engenharia de Atmosfera */}
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-blue-600/10 rounded-full blur-[140px] -mr-64 -mt-64 animate-pulse"></div>
      <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-orange-600/10 rounded-full blur-[140px] -ml-64 -mb-64 animate-pulse" style={{ animationDelay: '1s' }}></div>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-[0.02] pointer-events-none"></div>

      <div className="max-w-[420px] w-full relative z-10">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/80 backdrop-blur-xl text-blue-600 text-[10px] font-black uppercase tracking-[0.2em] mb-8 shadow-premium border border-blue-100/50 animate-bounce-subtle">
            <ShieldCheck size={14} className="fill-blue-50" />
            Acesso Criptografado & Seguro
          </div>
          <h1 className="text-slate-900 text-7xl font-black mb-4 tracking-tighter italic leading-none drop-shadow-sm">
            Tra<span className="text-blue-600">zz</span>
          </h1>
        <p className="text-slate-500 text-lg font-medium leading-tight px-4">
            Maximize seu <span className="text-slate-900 font-black">Tempo e Dinheiro</span> <br/>
            com a facilidade do <span className="text-blue-600 font-black">Mural de Fretes.</span>
          </p>
        </div>

        <div className="bg-white/90 backdrop-blur-3xl p-10 rounded-[3rem] shadow-premium border border-white relative group transition-all duration-700 hover:shadow-elevation-lg">
          {/* Efeito de brilho no card */}
          <div className="absolute -inset-[1px] bg-gradient-to-br from-blue-500/20 via-transparent to-orange-500/20 rounded-[3rem] -z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>

          {error && (
            <div className="bg-red-50 text-red-600 p-4 rounded-2xl text-sm font-bold border border-red-100 mb-6 text-center animate-shake">
              {error}
            </div>
          )}
          
          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">IdentificaÃ§Ã£o</label>
              <div className="relative group">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={20} />
                <input 
                  type="email" 
                  placeholder="Seu e-mail cadastrado" 
                  className="w-full pl-12 pr-4 py-4 bg-slate-50/50 border border-slate-200 rounded-2xl text-lg outline-none focus:ring-8 focus:ring-blue-500/5 focus:border-blue-500 transition-all font-bold placeholder:text-slate-300 placeholder:font-medium" 
                  required 
                  value={form.email}
                  onChange={e => setForm({...form, email: e.target.value})}
                  disabled={loading}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-2">Chave de SeguranÃ§a</label>
              <div className="relative group">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={20} />
                <input 
                  type="password" 
                  placeholder="Sua senha secreta" 
                  className="w-full pl-12 pr-4 py-4 bg-slate-50/50 border border-slate-200 rounded-2xl text-lg outline-none focus:ring-8 focus:ring-blue-500/5 focus:border-blue-500 transition-all font-bold placeholder:text-slate-300 placeholder:font-medium" 
                  required 
                  value={form.password}
                  onChange={e => setForm({...form, password: e.target.value})}
                  disabled={loading}
                />
              </div>
            </div>

            <button 
              type="submit" 
              disabled={loading} 
              className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-black py-5 rounded-2xl text-xl transition-all active:scale-[0.97] shadow-xl shadow-blue-500/30 flex items-center justify-center gap-3 group disabled:opacity-50 relative overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
              {loading ? (
                <Loader2 className="animate-spin" size={24} />
              ) : (
                <>
                  Entrar no Comando
                  <ArrowRight size={22} className="group-hover:translate-x-2 transition-transform" />
                </>
              )}
            </button>

            <div className="relative py-4">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-100"></div></div>
              <div className="relative flex justify-center text-[10px] uppercase font-black tracking-[0.3em] text-slate-300">
                <span className="bg-white px-4">Ou continue com</span>
              </div>
            </div>

            <button 
              type="button" 
              disabled
              className="w-full bg-white border-2 border-slate-200 text-slate-400 font-black py-5 rounded-2xl text-lg transition-all shadow-lg flex items-center justify-center gap-3 cursor-not-allowed"
            >
              {/* Ãcone do Google */}
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M18.9 10.2c0-.6 0-1.2-.1-1.7H10v3.2h5.1c-.2 1.2-.9 2.2-1.9 2.9v2.4h3c1.8-1.6 2.7-4 2.7-6.8z" fill="#4285F4"/>
                <path d="M10 19c2.4 0 4.4-.8 5.9-2.2l-3-2.4c-.8.5-1.8.9-2.9.9-2.2 0-4.1-1.5-4.8-3.5H2.1v2.5C3.6 17 6.5 19 10 19z" fill="#34A853"/>
                <path d="M5.2 11.8c-.4-1.1-.4-2.4 0-3.5V5.8H2.1C.8 8.3.8 11.2 2.1 13.7l3.1-1.9z" fill="#FBBC05"/>
                <path d="M10 3.8c1.2 0 2.3.4 3.2 1.3l2.4-2.4C14.4 1 12.3 0 10 0 6.5 0 3.6 1.6 2.1 4l3.1 2.4c.7-2 2.6-3.6 4.8-3.6z" fill="#EA4335"/>
              </svg>
              <span className="relative z-10">Google (em breve)</span>
            </button>

            <div className="text-center">
               <button 
                 type="button" 
                 onClick={() => navigate('/recuperar-senha')} 
                 className="text-slate-400 text-xs hover:text-blue-600 transition-colors font-black uppercase tracking-widest"
               >
                 Esqueceu seus dados de acesso?
               </button>
            </div>

            <div className="relative py-4">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-100"></div></div>
              <div className="relative flex justify-center text-[10px] uppercase font-black tracking-[0.3em] text-slate-300">
                <span className="bg-white px-4">Primeira Vez?</span>
              </div>
            </div>

            <div className="flex justify-center">
              <button 
                type="button" 
                onClick={() => navigate('/cadastro')} 
                className="w-full bg-slate-900 hover:bg-black text-white font-black py-5 rounded-2xl text-lg transition-all active:scale-[0.97] shadow-2xl relative group overflow-hidden"
              >
                <span className="relative z-10">Criar Conta GrÃ¡tis</span>
                <div className="absolute inset-0 bg-gradient-to-br from-blue-500 to-indigo-600 opacity-0 group-hover:opacity-10 transition-opacity"></div>
              </button>
            </div>
          </form>
        </div>

        <div className="mt-10 flex flex-col items-center gap-6">
          <div className="flex flex-col items-center gap-4">
            <div className="flex -space-x-3">
              {[1,2,3,4].map(i => (
                <div key={i} className="w-8 h-8 rounded-full border-2 border-white bg-slate-200 overflow-hidden shadow-sm">
                  <img src={`https://i.pravatar.cc/100?img=${i+10}`} alt="" />
                </div>
              ))}
              <div className="w-8 h-8 rounded-full border-2 border-white bg-blue-600 flex items-center justify-center text-[10px] font-black text-white shadow-sm">
                +5k
              </div>
            </div>
            <p className="text-center text-slate-400 text-[10px] font-black uppercase tracking-[0.2em] leading-relaxed">
              Junte-se a mais de <span className="text-slate-900 font-black">5.420 usuÃ¡rios</span> <br/>
              ativos na plataforma hoje
            </p>
          </div>

          <div className="pt-6 border-t border-slate-200 w-full text-center">
            <div className="bg-blue-600/5 p-6 rounded-[2rem] border border-blue-500/10 mb-4">
              <p className="text-[10px] text-blue-900 font-black leading-tight uppercase tracking-widest mb-2">
                ðŸ”’ Ambiente de IntermediaÃ§Ã£o TecnolÃ³gica Protegido
              </p>
              <p className="text-[9px] text-slate-500 font-bold leading-relaxed">
                Ao entrar, vocÃª concorda que o TRAZZ Ã© uma ferramenta de conexÃ£o e nÃ£o se responsabiliza por cargas, pagamentos ou condutas de terceiros. Sua privacidade Ã© garantida pelo nosso protocolo de <span className="text-blue-600">Zero Coleta de Documentos SensÃ­veis</span>.
              </p>
              <button onClick={() => navigate('/termos')} className="text-blue-600 underline mt-3 font-black text-[9px] uppercase tracking-widest block mx-auto">
                Ler Termos de IsenÃ§Ã£o Total e BenefÃ­cios
              </button>
            </div>
            <p className="text-[8px] text-slate-300 font-bold uppercase tracking-[0.3em]">
              Protocolo de SeguranÃ§a Ativo
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

