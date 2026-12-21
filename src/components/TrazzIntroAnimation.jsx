import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Star, Truck } from 'lucide-react';

/**
 * Animação de abertura em movimento (Canvas 60fps + SVG animado)
 * Mostra na prática: Foto + Leilão -> Motorista fazendo várias entregas e ganhando dinheiro -> Clientes satisfeitos.
 */
export default function TrazzIntroAnimation({ onFinish }) {
  const canvasRef = useRef(null);
  const [scene, setScene] = useState(0); // 0: Lances, 1: Várias entregas + dinheiro, 2: Clientes satisfeitos
  const [earnings, setEarnings] = useState(0);
  const [deliveriesCount, setDeliveriesCount] = useState(0);
  const [exiting, setExiting] = useState(false);

  const finishIntro = () => {
    if (exiting) return;
    setExiting(true);
    setTimeout(() => {
      onFinish?.();
    }, 450);
  };

  // Controle da linha do tempo das cenas + contador de dinheiro e entregas
  useEffect(() => {
    const t1 = setTimeout(() => setScene(1), 1800);
    const t2 = setTimeout(() => setScene(2), 5200);
    const tEnd = setTimeout(() => finishIntro(), 7600);

    // Simula múltiplas entregas aumentando o saldo do motorista na Cena 1 e 2
    const d1 = setTimeout(() => { setDeliveriesCount(1); setEarnings(119); }, 2100);
    const d2 = setTimeout(() => { setDeliveriesCount(2); setEarnings(204); }, 2900);
    const d3 = setTimeout(() => { setDeliveriesCount(3); setEarnings(344); }, 3600);
    const d4 = setTimeout(() => { setDeliveriesCount(4); setEarnings(510); }, 4300);
    const d5 = setTimeout(() => { setDeliveriesCount(6); setEarnings(850); }, 4950);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(tEnd);
      clearTimeout(d1);
      clearTimeout(d2);
      clearTimeout(d3);
      clearTimeout(d4);
      clearTimeout(d5);
    };
  }, []);

  // Animação contínua em HTML5 Canvas (60fps): cidade em parallax, estrada rápida e partículas de dinheiro
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const buildings = Array.from({ length: 14 }, (_, i) => ({
      x: i * 140,
      w: 65 + (i % 4) * 22,
      h: 70 + (i % 5) * 32,
    }));

    const coins = Array.from({ length: 18 }, (_, i) => ({
      x: (i * 97) % window.innerWidth,
      y: window.innerHeight * 0.55 + (i % 5) * 25,
      vy: 1.2 + (i % 4) * 0.6,
      alpha: 0.2 + (i % 5) * 0.15,
      size: 9 + (i % 3) * 3,
    }));

    let roadOffset = 0;

    const render = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;

      // Fundo gradiente noturno/urbano
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#050814');
      grad.addColorStop(0.65, '#0B132B');
      grad.addColorStop(1, '#0F172A');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Horizonte / Prédios em movimento (parallax)
      const roadY = h * 0.72;
      ctx.fillStyle = 'rgba(30, 41, 59, 0.55)';
      buildings.forEach((b) => {
        b.x -= 1.6;
        if (b.x + b.w < 0) b.x = w + 60;
        ctx.fillRect(b.x, roadY - b.h, b.w, b.h);
      });

      // Estrada
      ctx.fillStyle = '#090D16';
      ctx.fillRect(0, roadY, w, h - roadY);

      // Faixa luminosa da estrada em movimento
      roadOffset = (roadOffset + 9) % 72;
      ctx.fillStyle = 'rgba(59, 130, 246, 0.55)';
      for (let x = -72; x < w + 72; x += 72) {
        ctx.fillRect(x - roadOffset, roadY + 26, 38, 4);
      }

      // Moedas / sinais de dinheiro subindo quando entregas acontecem
      coins.forEach((c) => {
        c.y -= c.vy;
        if (c.y < h * 0.15) {
          c.y = roadY - 10;
          c.x = Math.random() * w;
        }
        ctx.save();
        ctx.globalAlpha = c.alpha;
        ctx.fillStyle = '#10B981';
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#052E16';
        ctx.font = `bold ${c.size}px Inter, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('$', c.x, c.y + 0.5);
        ctx.restore();
      });

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div
      className={`fixed inset-0 z-[10000] bg-[#050814] text-white flex flex-col justify-between transition-opacity duration-500 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{ fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif" }}
    >
      {/* Fundo Canvas 60fps */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

      {/* Topo: Logo + Botão Pular (adaptado para polegar no smartphone) */}
      <div className="relative z-10 flex items-center justify-between px-4 sm:px-8 pt-5 sm:pt-7">
        <div className="flex items-center gap-2">
          <span className="text-2xl sm:text-3xl font-extrabold italic tracking-tight">
            Tra<span className="text-[#3B82F6]">zz</span>
          </span>
          <span className="text-[10px] font-bold uppercase tracking-widest bg-blue-600/20 text-blue-300 px-2.5 py-1 rounded-full border border-blue-500/30">
            Ao vivo
          </span>
        </div>

        <button
          type="button"
          onClick={finishIntro}
          className="inline-flex items-center gap-1.5 bg-white/10 hover:bg-white/20 active:scale-95 text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-full backdrop-blur-md border border-white/15 transition-all"
        >
          Pular
          <ArrowRight size={14} />
        </button>
      </div>

      {/* Palco Central Animado (Mobile-first) */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 text-center max-w-lg mx-auto w-full">
        {/* CENA 0: Foto + Lances competindo */}
        {scene === 0 && (
          <div className="w-full space-y-4 animate-[fadeIn_0.35s_ease-out]">
            <div className="inline-flex items-center gap-2 bg-orange-500/20 border border-orange-400/40 text-orange-200 px-3.5 py-1 rounded-full text-xs font-bold">
              1. Cliente tirou foto da carga
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold leading-tight">
              Em segundos, motoristas disputam o frete!
            </h2>
            <div className="space-y-2 text-left bg-slate-900/90 border border-slate-700/80 rounded-2xl p-4 shadow-2xl">
              <div className="flex items-center justify-between text-xs sm:text-sm py-2 px-3 rounded-xl bg-slate-800/80">
                <span className="font-bold">Marcos V. ★ 4.9</span>
                <span className="font-extrabold text-emerald-400">Lance: R$ 119</span>
              </div>
              <div className="flex items-center justify-between text-xs sm:text-sm py-2 px-3 rounded-xl bg-slate-800/50">
                <span className="font-bold">Rafael S. ★ 4.8</span>
                <span className="font-extrabold text-slate-300">Lance: R$ 128</span>
              </div>
            </div>
          </div>
        )}

        {/* CENA 1: Motorista fazendo várias entregas e ganhando bastante dinheiro */}
        {scene === 1 && (
          <div className="w-full space-y-5 animate-[fadeIn_0.35s_ease-out]">
            <div className="inline-flex items-center gap-2 bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 px-3.5 py-1 rounded-full text-xs font-bold">
              2. Motorista rodando sem volta vazia
            </div>

            {/* Contador de dinheiro subindo */}
            <div className="bg-slate-900/90 border border-emerald-500/40 rounded-3xl p-5 shadow-2xl">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Ganho do motorista hoje ({deliveriesCount} entregas)
              </div>
              <div className="text-4xl sm:text-5xl font-extrabold text-emerald-400 mt-1 tabular-nums">
                R$ {earnings},00
              </div>
              <div className="mt-3 flex items-center justify-center gap-2 text-xs text-orange-300 font-bold">
                <Truck size={15} className="animate-bounce" />
                Carga na ida + Carga dupla na volta!
              </div>
            </div>

            {/* Ilustração SVG do motorista feliz dirigindo */}
            <div className="flex items-center justify-center gap-3">
              <svg viewBox="0 0 64 64" className="w-14 h-14 shrink-0">
                <circle cx="32" cy="32" r="30" fill="#7C2D12" />
                <circle cx="32" cy="26" r="10" fill="#FDBA74" />
                <path d="M21 21c2-7 20-7 22 0" fill="#F97316" />
                <path d="M16 54c2-10 10-14 16-14s14 4 16 14" fill="#EA580C" />
                <path d="M26 27c2 4 10 4 12 0" stroke="#0F172A" strokeWidth="2.2" strokeLinecap="round" fill="none" />
                <circle cx="28" cy="23" r="1.6" fill="#0F172A" />
                <circle cx="36" cy="23" r="1.6" fill="#0F172A" />
              </svg>
              <div className="text-left text-xs sm:text-sm bg-white/10 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-white/15">
                <div className="font-bold text-white">&ldquo;6 fretes hoje, Pix na hora!&rdquo;</div>
                <div className="text-emerald-300 font-semibold">Zero tempo parado</div>
              </div>
            </div>
          </div>
        )}

        {/* CENA 2: Clientes recebendo pedidos e muito satisfeitos */}
        {scene === 2 && (
          <div className="w-full space-y-4 animate-[fadeIn_0.35s_ease-out]">
            <div className="inline-flex items-center gap-2 bg-blue-500/20 border border-blue-400/40 text-blue-200 px-3.5 py-1 rounded-full text-xs font-bold">
              3. Clientes recebendo com 100% de segurança
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
              Pedido inteiro na porta. Todo mundo sai ganhando.
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
              <div className="bg-slate-900/90 border border-slate-700 rounded-2xl p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                  <Check size={20} />
                </div>
                <div>
                  <div className="flex items-center gap-1 text-amber-400 text-xs font-bold">
                    <Star size={12} className="fill-amber-400" /> 5.0 • Ana Paula
                  </div>
                  <div className="text-xs text-slate-200 font-semibold mt-0.5">
                    &ldquo;Geladeira chegou intacta e paguei bem menos!&rdquo;
                  </div>
                </div>
              </div>

              <div className="bg-slate-900/90 border border-slate-700 rounded-2xl p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#1877F2] text-white flex items-center justify-center shrink-0">
                  <Check size={20} />
                </div>
                <div>
                  <div className="flex items-center gap-1 text-amber-400 text-xs font-bold">
                    <Star size={12} className="fill-amber-400" /> 5.0 • Lucas M.
                  </div>
                  <div className="text-xs text-slate-200 font-semibold mt-0.5">
                    &ldquo;Mudança rápida e Pix só saiu no PIN!&rdquo;
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Barra inferior de progresso */}
      <div className="relative z-10 px-6 pb-8 max-w-md mx-auto w-full">
        <div className="flex gap-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex-1 h-1.5 rounded-full bg-white/20 overflow-hidden">
              <div
                className={`h-full bg-[#3B82F6] transition-all duration-500 ${
                  scene > i ? 'w-full' : scene === i ? 'w-full animate-pulse' : 'w-0'
                }`}
              />
            </div>
          ))}
        </div>
        <p className="text-center text-[11px] text-slate-400 mt-3">
          Abrindo experiência Trazz...
        </p>
      </div>
    </div>
  );
}
