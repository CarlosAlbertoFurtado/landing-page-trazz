import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Camera,
  Check,
  Clock,
  Gavel,
  Lock,
  MapPin,
  Moon,
  Play,
  Repeat,
  ShieldCheck,
  Star,
  Truck,
  Wallet,
} from 'lucide-react';
import { AuthService } from '../services/api';
import TrazzIntroAnimation from '../components/TrazzIntroAnimation';

const PHONE_STEPS = [
  { id: 0, label: '1. Foto & IA' },
  { id: 1, label: '2. Leilão' },
  { id: 2, label: '3. Em Rota' },
  { id: 3, label: '4. Concluído' },
];

export default function Home() {
  const navigate = useNavigate();
  const isLoggedIn = AuthService.isLoggedIn();
  const [showIntro, setShowIntro] = useState(true);
  const [phoneStep, setPhoneStep] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);

  useEffect(() => {
    if (!autoPlay) return;
    const timer = setInterval(() => {
      setPhoneStep((prev) => (prev + 1) % 4);
    }, 3600);
    return () => clearInterval(timer);
  }, [autoPlay]);

  const handleSelectStep = (stepId) => {
    setAutoPlay(false);
    setPhoneStep(stepId);
  };

  return (
    <>
      {showIntro && <TrazzIntroAnimation onFinish={() => setShowIntro(false)} />}
      <div
        className="min-h-screen bg-[#F8FAFC] text-slate-900 overflow-x-hidden"
        style={{ fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif" }}
      >
      {/* === 1. HERO COM SMARTPHONE 3D DO APP FUNCIONANDO === */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 sm:pt-16 pb-16 sm:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* Lado Esquerdo: Mensagem humana e direta */}
          <div className="lg:col-span-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 bg-blue-50 text-[#1877F2] px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-bold mb-5">
              <span className="w-2 h-2 rounded-full bg-[#1877F2] animate-pulse" />
              O primeiro app de fretes com IA + Leilão ao vivo 24h
            </div>

            <h1 className="text-[2rem] sm:text-5xl lg:text-[3.4rem] font-extrabold tracking-tight leading-[1.08] text-slate-950 mb-5">
              Mostre o que vai levar.{' '}
              <span className="text-[#1877F2]">Motoristas disputam</span> quem faz mais barato.
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl mx-auto lg:mx-0 mb-8">
              De uma caixa às 3h da manhã até a mudança da casa inteira: basta uma foto ou vídeo. A{' '}
              <strong className="text-slate-900">IA do Trazz</strong> monta tudo sozinha, motoristas dão lances em
              tempo real e o dinheiro só é liberado quando a carga chega inteira.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 mb-8">
              <button
                onClick={() => navigate(isLoggedIn ? '/publicar' : '/cadastro')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-[#1877F2] hover:bg-blue-600 text-white font-bold px-7 py-4 rounded-2xl text-base transition-all shadow-lg shadow-blue-600/25 active:scale-[0.98]"
              >
                {isLoggedIn ? 'Publicar frete agora' : 'Quero enviar pagando menos'}
                <ArrowRight size={18} />
              </button>

              <button
                onClick={() => navigate(isLoggedIn ? '/buscar' : '/cadastro')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-slate-950 hover:bg-slate-800 text-white font-bold px-7 py-4 rounded-2xl text-base transition-all active:scale-[0.98]"
              >
                <Truck size={18} className="text-[#F97316]" />
                {isLoggedIn ? 'Dar lances no mural' : 'Quero lucrar dirigindo'}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2 text-xs sm:text-sm font-semibold text-slate-600">
              <span className="flex items-center gap-1.5">
                <Check size={16} className="text-emerald-600" /> IA preenche pela foto/vídeo
              </span>
              <span className="flex items-center gap-1.5">
                <Check size={16} className="text-emerald-600" /> Carga dupla (sem volta vazia)
              </span>
              <span className="flex items-center gap-1.5">
                <Check size={16} className="text-emerald-600" /> Pagamento seguro com PIN
              </span>
            </div>
          </div>

          {/* Lado Direito: SMARTPHONE 3D INTERATIVO */}
          <div className="lg:col-span-6 flex flex-col items-center">
            {/* Controles da demonstração */}
            <div className="flex flex-wrap justify-center gap-1.5 mb-6 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm">
              {PHONE_STEPS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleSelectStep(s.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    phoneStep === s.id
                      ? 'bg-[#1877F2] text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {/* Molde do Celular em 3D */}
            <div className="relative py-2">
              {/* Sombra projetada realista no chão */}
              <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 w-[260px] h-10 bg-slate-900/25 blur-2xl rounded-full pointer-events-none" />

              <div className="phone-3d relative w-[275px] sm:w-[320px] h-[570px] sm:h-[610px] rounded-[42px] sm:rounded-[46px] bg-gradient-to-b from-slate-800 via-slate-950 to-slate-900 p-[10px] sm:p-[11px] shadow-[20px_25px_50px_rgba(15,23,42,0.32),-2px_-2px_10px_rgba(255,255,255,0.8)] border border-slate-700/80">
                {/* Botões laterais físicos */}
                <div className="absolute -left-[3px] top-28 w-[3px] h-10 bg-slate-700 rounded-l" />
                <div className="absolute -left-[3px] top-42 w-[3px] h-12 bg-slate-700 rounded-l" />
                <div className="absolute -right-[3px] top-36 w-[3px] h-16 bg-slate-700 rounded-r" />

                {/* Tela interna do app */}
                <div className="relative w-full h-full bg-white rounded-[36px] overflow-hidden flex flex-col">
                  {/* Dynamic Island + Barra de status */}
                  <div className="pt-3 pb-2 px-5 flex items-center justify-between bg-slate-950 text-white">
                    <span className="text-[11px] font-bold">21:40</span>
                    <div className="w-24 h-5 bg-black rounded-full border border-slate-800 flex items-center justify-end px-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    </div>
                    <span className="text-[10px] font-bold text-slate-300">5G</span>
                  </div>

                  {/* Cabeçalho do App Trazz dentro da tela */}
                  <div className="px-4 py-3 bg-slate-950 text-white flex items-center justify-between border-b border-slate-800">
                    <span className="font-extrabold italic tracking-tight text-lg">
                      Tra<span className="text-[#3B82F6]">zz</span>
                    </span>
                    <span className="text-[10px] font-bold bg-blue-600/20 text-blue-300 px-2.5 py-1 rounded-full">
                      {phoneStep === 0 && 'IA por Foto'}
                      {phoneStep === 1 && 'Leilão ao vivo'}
                      {phoneStep === 2 && 'Motorista a caminho'}
                      {phoneStep === 3 && 'Entrega confirmada'}
                    </span>
                  </div>

                  {/* Conteúdo animado por etapa */}
                  <div className="flex-1 p-4 bg-slate-50 flex flex-col justify-between overflow-hidden">
                    {phoneStep === 0 && (
                      <div className="space-y-3 animate-[fadeIn_0.35s_ease-out]">
                        <div className="relative h-40 rounded-2xl bg-slate-900 overflow-hidden flex flex-col items-center justify-center text-white p-4">
                          {/* Mira de câmera da IA */}
                          <div className="absolute inset-3 border-2 border-dashed border-blue-400/70 rounded-xl pointer-events-none" />
                          <Camera size={28} className="text-[#F97316] mb-2 animate-bounce" />
                          <span className="text-xs font-bold">Geladeira Duplex 420L</span>
                          <span className="text-[10px] text-emerald-400 mt-1 font-semibold">
                            ✓ Peso (~72kg) e medidas detectadas
                          </span>
                        </div>

                        <div className="bg-white rounded-2xl p-3.5 border border-slate-200 space-y-2 shadow-sm">
                          <div className="flex justify-between text-xs">
                            <span className="text-slate-500">Veículo ideal</span>
                            <span className="font-bold text-slate-900">Fiorino ou Pickup</span>
                          </div>
                          <div className="flex justify-between text-xs">
                            <span className="text-slate-500">Trajeto</span>
                            <span className="font-bold text-slate-900">11 km • Cambuí → Barão</span>
                          </div>
                          <div className="pt-2 border-t border-slate-100 flex justify-between items-center">
                            <span className="text-xs font-semibold text-slate-500">Preço Base</span>
                            <span className="text-lg font-extrabold text-[#1877F2]">R$ 145,00</span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleSelectStep(1)}
                          className="w-full bg-[#1877F2] text-white font-bold text-xs py-3 rounded-xl shadow-md"
                        >
                          Receber lances agora →
                        </button>
                      </div>
                    )}

                    {phoneStep === 1 && (
                      <div className="space-y-2.5 animate-[fadeIn_0.35s_ease-out]">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-700">3 lances recebidos</span>
                          <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                            Base: R$ 145
                          </span>
                        </div>

                        {[
                          { name: 'Marcos V.', car: 'Fiorino Furgão', stars: '4.9', price: 'R$ 119', best: true },
                          { name: 'Rafael S.', car: 'Saveiro', stars: '4.8', price: 'R$ 128', best: false },
                          { name: 'Thiago N.', car: 'Kangoo', stars: '5.0', price: 'R$ 136', best: false },
                        ].map((bid) => (
                          <div
                            key={bid.name}
                            className={`p-3 rounded-2xl border flex items-center justify-between ${
                              bid.best
                                ? 'bg-blue-50/70 border-[#1877F2] shadow-sm'
                                : 'bg-white border-slate-200'
                            }`}
                          >
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-extrabold text-slate-900">{bid.name}</span>
                                <span className="text-[10px] font-bold text-amber-500 flex items-center gap-0.5">
                                  <Star size={10} className="fill-amber-400" />
                                  {bid.stars}
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-500">{bid.car} • a 900m</div>
                            </div>
                            <div className="text-right">
                              <div className="text-sm font-extrabold text-emerald-600">{bid.price}</div>
                              {bid.best && (
                                <span className="text-[9px] font-bold text-[#1877F2]">Melhor lance</span>
                              )}
                            </div>
                          </div>
                        ))}

                        <button
                          type="button"
                          onClick={() => handleSelectStep(2)}
                          className="w-full bg-slate-950 text-white font-bold text-xs py-3 rounded-xl mt-1"
                        >
                          Escolher Marcos (R$ 119) →
                        </button>
                      </div>
                    )}

                    {phoneStep === 2 && (
                      <div className="space-y-3 animate-[fadeIn_0.35s_ease-out]">
                        <div className="bg-slate-900 text-white rounded-2xl p-4 relative overflow-hidden">
                          <div className="flex items-center justify-between text-[11px] text-slate-300 mb-3">
                            <span className="flex items-center gap-1">
                              <MapPin size={12} className="text-[#3B82F6]" /> Em trânsito
                            </span>
                            <span className="text-emerald-400 font-bold">Chega em 6 min</span>
                          </div>

                          {/* Estrada animada dentro do celular */}
                          <div className="relative h-14 bg-slate-800 rounded-xl flex items-center px-3 overflow-hidden">
                            <div className="w-full h-1 bg-slate-700 rounded-full relative">
                              <div className="h-1 bg-[#3B82F6] rounded-full w-3/4" />
                            </div>
                            <div className="absolute left-3 right-3 flex items-center">
                              <div className="trazz-van-track bg-[#F97316] text-white p-1.5 rounded-lg shadow">
                                <Truck size={16} />
                              </div>
                            </div>
                          </div>

                          <div className="mt-3 flex items-center justify-between text-[11px]">
                            <span className="text-slate-400">Foto coleta: OK ✓</span>
                            <span className="text-blue-300 font-bold">Pix protegido em custódia</span>
                          </div>
                        </div>

                        <div className="bg-white border border-slate-200 rounded-2xl p-4 text-center">
                          <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">
                            Código PIN para liberar entrega
                          </div>
                          <div className="text-2xl font-extrabold tracking-[0.3em] text-slate-950">4829</div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleSelectStep(3)}
                          className="w-full bg-emerald-600 text-white font-bold text-xs py-3 rounded-xl"
                        >
                          Confirmar entrega com PIN →
                        </button>
                      </div>
                    )}

                    {phoneStep === 3 && (
                      <div className="space-y-3 animate-[fadeIn_0.35s_ease-out]">
                        <div className="bg-emerald-600 text-white rounded-2xl p-4 text-center">
                          <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-2">
                            <Check size={22} />
                          </div>
                          <div className="text-sm font-extrabold">Entrega 100% concluída!</div>
                          <div className="text-[11px] text-emerald-100 mt-0.5">
                            Fotos registradas e PIN confirmado
                          </div>
                        </div>

                        <div className="bg-white border border-slate-200 rounded-2xl p-3 flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-blue-100 text-[#1877F2] font-extrabold text-xs flex items-center justify-center shrink-0">
                            CL
                          </div>
                          <div className="text-[11px]">
                            <div className="font-bold text-slate-900">Cliente satisfeito ★ 5.0</div>
                            <div className="text-slate-500">&ldquo;Chegou inteiro e paguei menos!&rdquo;</div>
                          </div>
                        </div>

                        <div className="bg-white border border-slate-200 rounded-2xl p-3 flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-orange-100 text-[#F97316] font-extrabold text-xs flex items-center justify-center shrink-0">
                            MV
                          </div>
                          <div className="text-[11px]">
                            <div className="font-bold text-slate-900">Motorista recebeu na hora</div>
                            <div className="text-emerald-600 font-bold">+R$ 119,00 + carga de volta!</div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Rodapé interno do app */}
                    <div className="pt-2 flex items-center justify-center gap-1.5">
                      {PHONE_STEPS.map((s) => (
                        <span
                          key={s.id}
                          className={`h-1.5 rounded-full transition-all ${
                            phoneStep === s.id ? 'w-5 bg-[#1877F2]' : 'w-1.5 bg-slate-300'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* === 2. ANIMAÇÃO DA ENTREGA: CLIENTE & MOTORISTA SATISFEITOS === */}
      <section className="bg-white border-y border-slate-200 py-14 sm:py-20 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-950">
              Bom para quem envia. Melhor ainda para quem dirige.
            </h2>
            <p className="text-slate-600 text-sm sm:text-base mt-2">
              O cliente acompanha tranquilo e paga um preço justo. O motorista não roda vazio e recebe na hora.
            </p>
          </div>

          <div className="bg-slate-950 rounded-3xl p-6 sm:p-10 text-white grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            {/* Cliente Satisfeito (Ilustração SVG autoral) */}
            <div className="md:col-span-4 bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center gap-4">
              <svg viewBox="0 0 64 64" className="w-16 h-16 shrink-0">
                <circle cx="32" cy="32" r="30" fill="#1E3A8A" />
                <circle cx="32" cy="25" r="10" fill="#FDE68A" />
                <path d="M16 54c2-10 10-14 16-14s14 4 16 14" fill="#3B82F6" />
                <path d="M27 26c2 3 8 3 10 0" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" fill="none" />
                <circle cx="28" cy="22" r="1.5" fill="#0F172A" />
                <circle cx="36" cy="22" r="1.5" fill="#0F172A" />
                <circle cx="50" cy="14" r="9" fill="#10B981" />
                <path d="M46 14l3 3 5-5" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              </svg>
              <div>
                <div className="text-xs font-bold text-blue-400 uppercase">Cliente</div>
                <div className="text-base font-extrabold mt-0.5">&ldquo;Chegou perfeito!&rdquo;</div>
                <p className="text-xs text-slate-400 mt-1">
                  Escolheu o menor lance, acompanhou no mapa e só liberou o Pix com o PIN.
                </p>
              </div>
            </div>

            {/* Estrada animada ida e volta (Carga Dupla) */}
            <div className="md:col-span-4 flex flex-col items-center justify-center py-2">
              <div className="w-full relative h-16 bg-slate-900 border border-slate-800 rounded-2xl px-4 flex items-center overflow-hidden">
                <div className="w-full border-t-2 border-dashed border-slate-700" />
                <div className="absolute left-3 right-3 flex items-center">
                  <div className="trazz-van-track bg-[#1877F2] text-white px-2.5 py-2 rounded-xl shadow-lg shadow-blue-600/30 flex items-center gap-1">
                    <Truck size={18} />
                  </div>
                </div>
              </div>
              <div className="mt-3 inline-flex items-center gap-2 text-xs font-bold text-[#F97316]">
                <Repeat size={14} />
                Ida com sua carga • Volta com Carga Dupla
              </div>
            </div>

            {/* Motorista Satisfeito (Ilustração SVG autoral) */}
            <div className="md:col-span-4 bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center gap-4">
              <svg viewBox="0 0 64 64" className="w-16 h-16 shrink-0">
                <circle cx="32" cy="32" r="30" fill="#7C2D12" />
                <circle cx="32" cy="26" r="10" fill="#FDBA74" />
                <path d="M21 21c2-7 20-7 22 0" fill="#F97316" />
                <path d="M16 54c2-10 10-14 16-14s14 4 16 14" fill="#EA580C" />
                <path d="M27 27c2 3 8 3 10 0" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" fill="none" />
                <circle cx="28" cy="23" r="1.5" fill="#0F172A" />
                <circle cx="36" cy="23" r="1.5" fill="#0F172A" />
                <circle cx="50" cy="14" r="9" fill="#10B981" />
                <text x="50" y="18" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="bold">$</text>
              </svg>
              <div>
                <div className="text-xs font-bold text-[#F97316] uppercase">Motorista</div>
                <div className="text-base font-extrabold mt-0.5">&ldquo;Pix caiu na hora!&rdquo;</div>
                <p className="text-xs text-slate-400 mt-1">
                  Só pegou o que coube no carro, não voltou vazio e sacou na hora.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* === 3. OS DIFERENCIAIS QUE NINGUÉM TEM (LIMPO E DIRETO) === */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200 rounded-3xl p-7">
            <div className="w-11 h-11 rounded-2xl bg-blue-50 text-[#1877F2] flex items-center justify-center mb-5">
              <Gavel size={22} />
            </div>
            <h3 className="text-xl font-extrabold text-slate-950 mb-2">
              Leilão Inteligente + Preço Base
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              O sistema calcula o preço base pela carga, distância e demanda do horário. Os motoristas dão lances e
              você escolhe pelo valor, estrelas e veículo.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-3xl p-7">
            <div className="w-11 h-11 rounded-2xl bg-orange-50 text-[#F97316] flex items-center justify-center mb-5">
              <Moon size={22} />
            </div>
            <h3 className="text-xl font-extrabold text-slate-950 mb-2">
              Agora (24h) ou Mudança Agendada
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Chame às 3h da manhã ou agende a mudança completa de sábado com 20% de sinal, ajudantes inclusos e opção
              de desmontagem.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-3xl p-7">
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-5">
              <ShieldCheck size={22} />
            </div>
            <h3 className="text-xl font-extrabold text-slate-950 mb-2">
              Tríplice Prova e Custódia
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Fotos obrigatórias na coleta e na entrega, rastreio em tempo real e Pix em custódia que só é liberado com
              o PIN de 4 dígitos.
            </p>
          </div>
        </div>
      </section>

      {/* === 4. CHAMADA FINAL + RODAPÉ === */}
      <footer className="bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <h3 className="text-2xl font-extrabold text-slate-950">
              Pronto para testar o Trazz?
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              Crie sua conta grátis ou veja os fretes disponíveis no mural agora mesmo.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => navigate(isLoggedIn ? '/publicar' : '/cadastro')}
              className="bg-[#1877F2] hover:bg-blue-600 text-white font-bold px-6 py-3.5 rounded-2xl text-sm transition-colors"
            >
              {isLoggedIn ? 'Publicar frete' : 'Criar conta grátis'}
            </button>
            <Link
              to="/buscar"
              className="bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold px-6 py-3.5 rounded-2xl text-sm transition-colors"
            >
              Ver mural de fretes
            </Link>
          </div>
        </div>

        <div className="border-t border-slate-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <div>
              <strong className="text-slate-900">TRAZZ</strong> — Plataforma tecnológica de intermediação de fretes e entregas 24h.
            </div>
            <div className="flex flex-wrap gap-5 font-semibold items-center">
              <button
                type="button"
                onClick={() => setShowIntro(true)}
                className="inline-flex items-center gap-1 text-[#1877F2] hover:underline"
              >
                <Play size={12} /> Ver animação
              </button>
              <Link to="/termos" className="hover:text-slate-900">Termos</Link>
              <Link to="/privacidade" className="hover:text-slate-900">Privacidade</Link>
              <Link to="/reembolso" className="hover:text-slate-900">Reembolso</Link>
              <Link to="/bazar" className="hover:text-slate-900">Bazar</Link>
            </div>
          </div>
        </div>
      </footer>
      </div>
    </>
  );
}
