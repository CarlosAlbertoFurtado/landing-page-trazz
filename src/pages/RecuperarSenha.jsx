import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Mail, Lock, KeyRound, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import api from '../services/api';

export default function RecuperarSenha() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1=email, 2=codigo, 3=nova senha, 4=sucesso
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [countdown, setCountdown] = useState(0);

  const startCountdown = () => {
    setCountdown(60);
    const t = setInterval(() => {
      setCountdown(prev => { if (prev <= 1) { clearInterval(t); return 0; } return prev - 1; });
    }, 1000);
  };

  const handleSendCode = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post('/api/auth/forgot-password', { email });
      setStep(2);
      startCountdown();
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Erro ao enviar código');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async (e) => {
    e.preventDefault();
    setError('');
    if (code.length < 4) { setError('Código deve ter pelo menos 4 dígitos'); return; }
    setLoading(true);
    try {
      await api.post('/api/auth/verify-reset-code', { email, code });
      setStep(3);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Código inválido');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 6) { setError('Senha deve ter pelo menos 6 caracteres'); return; }
    if (newPassword !== confirmPassword) { setError('As senhas não coincidem'); return; }
    setLoading(true);
    try {
      await api.post('/api/auth/reset-password', { email, code, newPassword });
      setStep(4);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Erro ao redefinir senha');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[90vh] flex items-center justify-center p-6 page-fade">
      <div className="max-w-[420px] w-full">
        <button onClick={() => step > 1 && step < 4 ? setStep(step - 1) : navigate('/login')} className="flex items-center gap-2 text-slate-500 hover:text-blue-600 font-bold text-sm mb-6 transition-colors">
          <ArrowLeft size={16} /> {step === 1 || step === 4 ? 'Voltar ao Login' : 'Voltar'}
        </button>

        <div className="bg-white p-8 rounded-[2rem] shadow-2xl border border-slate-100">
          {/* STEP 1: Email */}
          {step === 1 && (
            <>
              <div className="text-center mb-8">
                <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <KeyRound className="text-blue-600" size={28} />
                </div>
                <h1 className="text-2xl font-black tracking-tighter text-slate-900">Recuperar Senha</h1>
                <p className="text-slate-500 text-sm mt-2">Digite seu e-mail para receber o código de recuperação</p>
              </div>
              {error && <div className="bg-red-50 text-red-600 p-3 rounded-xl text-sm font-semibold border border-red-200 mb-4 flex items-center gap-2"><AlertCircle size={16} />{error}</div>}
              <form onSubmit={handleSendCode} className="space-y-4">
                <div className="relative">
                  <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input type="email" placeholder="Seu e-mail" value={email} onChange={e => setEmail(e.target.value)} required disabled={loading}
                    className="w-full pl-12 pr-4 py-4 bg-slate-50 border-2 border-slate-200 rounded-2xl text-base font-medium outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all disabled:opacity-50" />
                </div>
                <button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-2xl text-base transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2">
                  {loading ? <><Loader2 className="animate-spin" size={18} /> Enviando...</> : 'Enviar Código de Recuperação'}
                </button>
              </form>
            </>
          )}

          {/* STEP 2: Código */}
          {step === 2 && (
            <>
              <div className="text-center mb-8">
                <div className="w-16 h-16 bg-green-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Mail className="text-green-600" size={28} />
                </div>
                <h1 className="text-2xl font-black tracking-tighter text-slate-900">Verifique seu E-mail</h1>
                <p className="text-slate-500 text-sm mt-2">Enviamos um código para <strong>{email}</strong></p>
              </div>
              {error && <div className="bg-red-50 text-red-600 p-3 rounded-xl text-sm font-semibold border border-red-200 mb-4 flex items-center gap-2"><AlertCircle size={16} />{error}</div>}
              <form onSubmit={handleVerifyCode} className="space-y-4">
                <input type="text" placeholder="Código de 6 dígitos" value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} required disabled={loading} maxLength={6}
                  className="w-full text-center py-5 bg-slate-50 border-2 border-slate-200 rounded-2xl text-3xl font-black tracking-[0.5em] outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all disabled:opacity-50" />
                <button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-2xl text-base transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2">
                  {loading ? <><Loader2 className="animate-spin" size={18} /> Verificando...</> : 'Verificar Código'}
                </button>
                <p className="text-center text-sm text-slate-400">
                  {countdown > 0 ? `Reenviar em ${countdown}s` :
                    <button type="button" onClick={handleSendCode} className="text-blue-600 hover:underline font-bold">Reenviar código</button>}
                </p>
              </form>
            </>
          )}

          {/* STEP 3: Nova senha */}
          {step === 3 && (
            <>
              <div className="text-center mb-8">
                <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Lock className="text-indigo-600" size={28} />
                </div>
                <h1 className="text-2xl font-black tracking-tighter text-slate-900">Nova Senha</h1>
                <p className="text-slate-500 text-sm mt-2">Escolha uma senha forte com pelo menos 6 caracteres</p>
              </div>
              {error && <div className="bg-red-50 text-red-600 p-3 rounded-xl text-sm font-semibold border border-red-200 mb-4 flex items-center gap-2"><AlertCircle size={16} />{error}</div>}
              <form onSubmit={handleResetPassword} className="space-y-4">
                <div className="relative">
                  <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input type="password" placeholder="Nova senha" value={newPassword} onChange={e => setNewPassword(e.target.value)} required minLength={6} disabled={loading}
                    className="w-full pl-12 pr-4 py-4 bg-slate-50 border-2 border-slate-200 rounded-2xl text-base font-medium outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all disabled:opacity-50" />
                </div>
                <div className="relative">
                  <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input type="password" placeholder="Confirmar nova senha" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required minLength={6} disabled={loading}
                    className="w-full pl-12 pr-4 py-4 bg-slate-50 border-2 border-slate-200 rounded-2xl text-base font-medium outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all disabled:opacity-50" />
                </div>
                <button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-2xl text-base transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2">
                  {loading ? <><Loader2 className="animate-spin" size={18} /> Salvando...</> : 'Redefinir Senha'}
                </button>
              </form>
            </>
          )}

          {/* STEP 4: Sucesso */}
          {step === 4 && (
            <div className="text-center py-6">
              <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle2 className="text-green-500" size={40} />
              </div>
              <h1 className="text-2xl font-black tracking-tighter text-slate-900 mb-2">Senha Redefinida!</h1>
              <p className="text-slate-500 text-sm mb-6">Sua senha foi atualizada com sucesso. Faça login com a nova senha.</p>
              <button onClick={() => navigate('/login')} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-2xl text-base transition-all active:scale-[0.98]">
                Ir para Login
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
