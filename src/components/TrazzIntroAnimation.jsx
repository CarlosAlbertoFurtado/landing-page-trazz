import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Gavel, ShieldCheck, Truck } from 'lucide-react';
import TrazzLogo from './TrazzLogo';

/**
 * Transição profissional de entrada no App (exibida antes de abrir o painel).
 * Design sóbrio em motion UI — sem elementos infantis.
 */
export default function TrazzIntroAnimation({ onFinish }) {
  const [step, setStep] = useState(0);
  const [exiting, setExiting] = useState(false);

  const handleClose = () => {
    if (exiting) return;
    setExiting(true);
    setTimeout(() => {
      onFinish?.();
    }, 350);
  };

  useEffect(() => {
    const t1 = setTimeout(() => setStep(1), 750);
    const t2 = setTimeout(() => setStep(2), 1550);
    const tEnd = setTimeout(() => handleClose(), 2600);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(tEnd);
    };
  }, []);

  const events = [
    {
      icon: Gavel,
      color: 'text-blue-400',
      title: 'Leilão Inteligente ativo',
      sub: 'Motoristas da sua região conectados 24h',
    },
    {
      icon: Truck,
      color: 'text-[#F97316]',
      title: 'Rotas com Carga Dupla',
      sub: 'Ida e volta otimizadas em tempo real',
    },
    {
      icon: ShieldCheck,
      color: 'text-emerald-400',
      title: 'Custódia & PIN verificados',
      sub: 'Pagamentos protegidos até a entrega',
    },
  ];

  return (
    <div
      className={`fixed inset-0 z-[10000] bg-[#070B14] text-white flex flex-col items-center justify-between px-6 py-8 transition-opacity duration-300 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{ fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif" }}
    >
      <div className="w-full max-w-md flex justify-end">
        <button
          type="button"
          onClick={handleClose}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white px-3 py-1.5 rounded-full bg-white/5 border border-white/10 transition-colors"
        >
          Pular <ArrowRight size={13} />
        </button>
      </div>

      <div className="w-full max-w-sm flex flex-col items-center text-center">
        {/* Marca central com anel de pulso sutil */}
        <div className="relative mb-6">
          <div className="absolute -inset-4 rounded-full bg-blue-600/15 blur-xl animate-pulse" />
          <TrazzLogo size={64} />
        </div>

        <h2 className="text-2xl font-extrabold tracking-tight mb-1">
          Tra<span className="text-[#3B82F6]">zz</span>
        </h2>
        <p className="text-xs text-slate-400 mb-8">Preparando seu painel operacional...</p>

        {/* Feed limpo de status estilo fintech/mobilidade */}
        <div className="w-full space-y-2.5 text-left">
          {events.map((ev, idx) => {
            const Icon = ev.icon;
            const visible = step >= idx;
            return (
              <div
                key={ev.title}
                className={`flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border transition-all duration-300 ${
                  visible
                    ? 'opacity-100 translate-y-0 bg-slate-900/90 border-slate-800'
                    : 'opacity-20 translate-y-1 bg-slate-900/40 border-slate-900'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Icon size={18} className={`${ev.color} shrink-0`} />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">{ev.title}</div>
                    <div className="text-[11px] text-slate-400 truncate">{ev.sub}</div>
                  </div>
                </div>
                {visible && <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />}
              </div>
            );
          })}
        </div>
      </div>

      {/* Barra de carregamento minimalista */}
      <div className="w-full max-w-xs">
        <div className="h-1 w-full bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#3B82F6] transition-all duration-500 ease-out"
            style={{ width: `${((step + 1) / 3) * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}
