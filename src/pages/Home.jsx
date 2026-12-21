import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Camera,
  Check,
  Clock,
  Lock,
  MapPin,
  Moon,
  Navigation,
  Repeat,
  ShieldCheck,
  Star,
  Truck,
} from 'lucide-react';
import { AuthService } from '../services/api';

const CALC_OPTIONS = [
  {
    id: 'caixa',
    label: 'Caixa / Encomenda',
    vehicle: 'Moto ou Carro Hatch',
    dayBase: 48,
    nightBase: 55,
    avgBid: 42,
    dualBonus: 34,
    timeToMatch: '6 min',
  },
  {
    id: 'movel',
    label: 'Geladeira ou Sofá',
    vehicle: 'Fiorino / Pickup',
    dayBase: 145,
    nightBase: 167,
    avgBid: 119,
    dualBonus: 85,
    timeToMatch: '11 min',
  },
  {
    id: 'mudanca',
    label: 'Mudança Completa',
    vehicle: 'VUC / Baú + 2 Ajudantes',
    dayBase: 420,
    nightBase: 483,
    avgBid: 365,
    dualBonus: 190,
    timeToMatch: 'Agendada (20% sinal)',
  },
];

export default function Home() {
  const navigate = useNavigate();
  const isLoggedIn = AuthService.isLoggedIn();
  const [selectedBid, setSelectedBid] = useState(0);
  const [calcId, setCalcId] = useState('movel');
  const [isNight, setIsNight] = useState(false);

  const calc = CALC_OPTIONS.find((c) => c.id === calcId) || CALC_OPTIONS[1];
  const baseValue = isNight ? calc.nightBase : calc.dayBase;
  const bidValue = isNight ? Math.round(calc.avgBid * 1.15) : calc.avgBid;

  const heroBids = [
    { name: 'Marcos V.', car: 'Fiorino Furgão', stars: '4.9', dist: '900m', price: 'R$ 119' },
    { name: 'Rafael S.', car: 'Saveiro', stars: '4.8', dist: '1,8 km', price: 'R$ 128' },
    { name: 'Thiago N.', car: 'Kangoo', stars: '5.0', dist: '2,5 km', price: 'R$ 136' },
  ];

  return (
    <div className="min-h-screen bg-white text-slate-950 overflow-x-hidden">
      {/* === 1. HERO CENTRALIZADO COM CENA DE MAPA E LEILÃO AO VIVO === */}
      <section className="pt-10 sm:pt-16 pb-16 sm:pb-24 px-4 sm:px-6 max-w-6xl mx-auto">
        <div className="text-center max-w-3xl mx-auto">
          <p
            className="text-xs font-bold uppercase tracking-[0.2em] text-[#1877F2] mb-4"
            style={{ fontFamily: "'JetBrains Mono', monospace" }}
          >
            Fretes, entregas e mudanças • 24 horas por dia
          </p>

          <h1
            className="text-4xl sm:text-6xl font-bold tracking-[-0.035em] leading-[1.03] text-slate-950 mb-6"
            style={{ fontFamily: "'Space Grotesk', 'Inter', sans-serif" }}
          >
            Seu frete não precisa de{' '}
            <span className="underline decoration-[#F97316] decoration-4 underline-offset-4">
              10 mensagens no WhatsApp.
            </span>
          </h1>

          <p className="text-base sm:text-xl text-slate-600 leading-relaxed max-w-2xl mx-auto mb-9">
            Mande uma foto ou vídeo do que vai levar. A IA do Trazz calcula o{' '}
            <strong className="text-slate-950">Preço Base</strong> e motoristas da região disputam com lances na hora —
            com Pix protegido até o código PIN da entrega.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 mb-12">
            <button
              onClick={() => navigate(isLoggedIn ? '/publicar' : '/cadastro')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-[#1877F2] hover:bg-blue-600 text-white font-bold px-8 py-4 rounded-full text-base transition-all shadow-lg shadow-blue-600/20"
            >
              {isLoggedIn ? 'Publicar frete agora' : 'Publicar meu frete'}
              <ArrowRight size={18} />
            </button>

            <button
              onClick={() => navigate(isLoggedIn ? '/buscar' : '/cadastro')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-slate-950 hover:bg-slate-800 text-white font-bold px-8 py-4 rounded-full text-base transition-all"
            >
              <Truck size={18} className="text-[#F97316]" />
              {isLoggedIn ? 'Ver fretes e dar lances' : 'Dirigir e dar lances'}
            </button>
          </div>
        </div>

        {/* VITRINE VISUAL: MAPA DE ROTA + LANCES SOBREPOSTOS */}
        <div className="relative rounded-3xl border border-slate-200 bg-[#0B1220] text-white overflow-hidden shadow-2xl">
          {/* Barra superior estilo app de mobilidade */}
          <div className="px-5 py-3.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-[#070B14]">
            <div className="flex items-center gap-2.5 text-xs font-semibold text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>IA identificou pela foto: Geladeira Duplex 420L (Fiorino • 11 km)</span>
            </div>
            <div
              className="text-xs font-bold text-slate-400"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              PREÇO BASE: <span className="text-white">R$ 145,00</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Mapa vetorial estilizado de rota */}
            <div className="lg:col-span-7 relative min-h-[260px] sm:min-h-[340px] bg-[#0F172A] overflow-hidden flex items-center justify-center">
              {/* Ruas estilizadas em SVG */}
              <svg
                viewBox="0 0 600 340"
                className="absolute inset-0 w-full h-full opacity-35"
                preserveAspectRatio="xMidYMid slice"
              >
                <path d="M0 80 H600 M0 170 H600 M0 260 H600" stroke="#334155" strokeWidth="2" />
                <path d="M90 0 V340 M230 0 V340 M390 0 V340 M510 0 V340" stroke="#334155" strokeWidth="2" />
                <path d="M40 310 L200 180 L380 150 L540 50" stroke="#1E293B" strokeWidth="10" fill="none" />
                {/* Rota ativa do frete */}
                <path
                  d="M120 250 C200 240, 260 140, 470 95"
                  stroke="#3B82F6"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray="10 8"
                  fill="none"
                />
              </svg>

              {/* Ponto A: Origem */}
              <div className="absolute left-6 sm:left-14 bottom-12 sm:bottom-16 bg-slate-950/90 border border-slate-700 px-3.5 py-2 rounded-xl flex items-center gap-2 shadow-lg">
                <MapPin size={15} className="text-[#3B82F6]" />
                <div className="text-xs">
                  <div className="font-bold text-white">Coleta • Cambuí</div>
                  <div className="text-[11px] text-slate-400">Foto tirada às 14:02</div>
                </div>
              </div>

              {/* Veículo na rota */}
              <div className="relative z-10 bg-[#1877F2] text-white p-3 rounded-full shadow-lg shadow-blue-500/40 ring-4 ring-blue-500/20">
                <Navigation size={20} className="rotate-45" />
              </div>

              {/* Ponto B: Destino */}
              <div className="absolute right-6 sm:right-12 top-10 sm:top-14 bg-slate-950/90 border border-slate-700 px-3.5 py-2 rounded-xl flex items-center gap-2 shadow-lg">
                <Lock size={15} className="text-emerald-400" />
                <div className="text-xs">
                  <div className="font-bold text-white">Entrega • Barão Geraldo</div>
                  <div className="text-[11px] text-emerald-400">Libera Pix no PIN</div>
                </div>
              </div>

              {/* Selo de carga dupla no mapa */}
              <div className="absolute left-6 top-6 bg-orange-500/15 border border-orange-500/40 text-orange-300 px-3 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1.5">
                <Repeat size={13} />
                Carga dupla disponível na volta (+R$ 85)
              </div>
            </div>

            {/* Painel lateral de lances em tempo real */}
            <div className="lg:col-span-5 p-5 sm:p-6 bg-[#0B1220] border-t lg:border-t-0 lg:border-l border-slate-800 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Lances recebidos agora
                  </span>
                  <span className="text-[11px] font-bold text-emerald-400">
                    Você escolhe quem leva
                  </span>
                </div>

                <div className="space-y-2.5">
                  {heroBids.map((b, idx) => {
                    const active = selectedBid === idx;
                    return (
                      <button
                        key={b.name}
                        type="button"
                        onClick={() => setSelectedBid(idx)}
                        className={`w-full text-left p-3.5 rounded-2xl border transition-all flex items-center justify-between ${
                          active
                            ? 'bg-blue-600/20 border-[#3B82F6]'
                            : 'bg-slate-900/80 border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-white">{b.name}</span>
                            <span className="inline-flex items-center gap-0.5 text-xs text-amber-400 font-bold">
                              <Star size={11} className="fill-amber-400" />
                              {b.stars}
                            </span>
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5">
                            {b.car} • a {b.dist} de você
                          </div>
                        </div>
                        <div className="text-right">
                          <div
                            className="text-lg font-bold text-emerald-400"
                            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                          >
                            {b.price}
                          </div>
                          <div className="text-[11px] text-slate-300">
                            {active ? 'Escolhido ✓' : 'Selecionar'}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                <span>
                  Escolhido: <strong className="text-white">{heroBids[selectedBid].name}</strong>
                </span>
                <Link to="/cadastro" className="text-[#3B82F6] hover:text-blue-400 font-bold">
                  Publicar o meu →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* === 2. SEQUÊNCIA VISUAL: COMO O PULO DO GATO ACONTECE === */}
      <section className="bg-slate-50 border-y border-slate-200 py-16 sm:py-24 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-2xl mb-14">
            <h2
              className="text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-slate-950 leading-tight"
              style={{ fontFamily: "'Space Grotesk', 'Inter', sans-serif" }}
            >
              Três momentos que eliminam toda a dor de cabeça do frete.
            </h2>
          </div>

          <div className="space-y-12 sm:space-y-16">
            {/* Etapa 1 */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-10 items-center">
              <div className="md:col-span-6">
                <span
                  className="text-xs font-bold text-[#1877F2] uppercase tracking-widest"
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                >
                  01 • Preenchimento por Foto ou Vídeo
                </span>
                <h3
                  className="text-2xl sm:text-3xl font-bold text-slate-950 mt-2 mb-3"
                  style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                >
                  Mostre a sala inteira em 20 segundos. A IA faz a lista por você.
                </h3>
                <p className="text-slate-600 leading-relaxed">
                  Ninguém merece ficar medindo sofá com trena ou tentando adivinhar quantos quilos pesa uma geladeira.
                  Tire foto ou grave um vídeo andando pelo cômodo: o Trazz lista os itens, recomenda o veículo e os
                  ajudantes — e deixa você editar qualquer detalhe se quiser.
                </p>
              </div>
              <div className="md:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
                  <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#F97316] flex items-center justify-center">
                    <Camera size={20} />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-950">Vídeo da sala analisado</div>
                    <div className="text-xs text-slate-500">Todos os campos continuam editáveis</div>
                  </div>
                </div>
                <div className="pt-4 space-y-2 text-sm">
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-600">Itens detectados</span>
                    <span className="font-bold text-slate-950">Sofá 3 lug. + Geladeira + 8 caixas</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-600">Veículo &amp; equipe</span>
                    <span className="font-bold text-slate-950">Van Utilitária + 2 ajudantes</span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-slate-600">Dica automática</span>
                    <span className="font-semibold text-[#1877F2]">Proteger cantos com cobertor</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Etapa 2 */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-10 items-center">
              <div className="md:col-span-6 md:order-2">
                <span
                  className="text-xs font-bold text-[#F97316] uppercase tracking-widest"
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                >
                  02 • Leilão Inteligente + Preço Base 24h
                </span>
                <h3
                  className="text-2xl sm:text-3xl font-bold text-slate-950 mt-2 mb-3"
                  style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                >
                  Preço Base justo como norte. Lances reais descendo o valor.
                </h3>
                <p className="text-slate-600 leading-relaxed">
                  O sistema calcula o Preço Base considerando peso, distância, escada, madrugada e oferta do momento.
                  Motoristas sempre conectados no mural dão seus lances de quanto querem receber — sem botão
                  &ldquo;estou ocupado&rdquo; — e você escolhe quem tem melhor preço e avaliação.
                </p>
              </div>
              <div className="md:col-span-6 md:order-1 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-bold uppercase text-slate-400">Competição justa</span>
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md">
                    Funciona às 03:00 da manhã
                  </span>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm bg-slate-50 px-4 py-3 rounded-xl">
                    <span className="text-slate-500">Preço Base calculado</span>
                    <span className="font-bold text-slate-700 line-through">R$ 145,00</span>
                  </div>
                  <div className="flex items-center justify-between text-sm bg-emerald-50 border border-emerald-200 px-4 py-3 rounded-xl">
                    <span className="font-bold text-emerald-900">Lance vencedor (Marcos • 4.9★)</span>
                    <span className="font-bold text-emerald-700 text-lg">R$ 119,00</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Etapa 3 */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-10 items-center">
              <div className="md:col-span-6">
                <span
                  className="text-xs font-bold text-emerald-600 uppercase tracking-widest"
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                >
                  03 • Custódia + Tríplice Prova
                </span>
                <h3
                  className="text-2xl sm:text-3xl font-bold text-slate-950 mt-2 mb-3"
                  style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                >
                  O dinheiro só muda de mão quando a carga chega inteira.
                </h3>
                <p className="text-slate-600 leading-relaxed">
                  Nada de Pix adiantado na conta pessoal de estranho, nem motorista trabalhando com medo de calote. O
                  valor fica em custódia no Trazz, o motorista fotografa na coleta e na entrega, e o cliente digita o
                  PIN de 4 dígitos para liberar o saldo na hora.
                </p>
              </div>
              <div className="md:col-span-6 bg-slate-950 text-white rounded-2xl p-6 shadow-sm">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">
                  Confirmação de entrega
                </div>
                <div className="flex items-center justify-center gap-3 my-4">
                  {['4', '8', '2', '9'].map((digit, i) => (
                    <div
                      key={i}
                      className="w-12 h-14 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center text-2xl font-bold text-emerald-400"
                      style={{ fontFamily: "'JetBrains Mono', monospace" }}
                    >
                      {digit}
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-center gap-2 text-xs text-slate-300 mt-4">
                  <ShieldCheck size={15} className="text-emerald-400" />
                  <span>Fotos antes/depois + GPS + PIN → Pix liberado em segundos</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* === 3. SPLIT 50/50 PONTA A PONTA: CLIENTE vs MOTORISTA === */}
      <section className="grid grid-cols-1 lg:grid-cols-2">
        {/* Lado Azul: Cliente */}
        <div className="bg-[#1877F2] text-white px-6 sm:px-12 lg:px-16 py-16 sm:py-24 flex flex-col justify-between">
          <div className="max-w-lg lg:ml-auto w-full">
            <span
              className="text-xs font-bold uppercase tracking-[0.2em] text-blue-100"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              Para quem precisa enviar
            </span>
            <h2
              className="text-3xl sm:text-4xl font-bold tracking-[-0.02em] mt-3 mb-6 leading-tight"
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}
            >
              De uma caixa urgente até a mudança inteira.
            </h2>

            <ul className="space-y-4 text-blue-50 text-sm sm:text-base mb-10">
              <li className="flex items-start gap-3">
                <Check size={18} className="shrink-0 mt-1 text-white" />
                <span>
                  <strong>Agora ou Agendado:</strong> chame na hora (24h) ou reserve data com apenas 20% de sinal.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Check size={18} className="shrink-0 mt-1 text-white" />
                <span>
                  <strong>Tudo incluso no combinado:</strong> ajudantes, escada e desmontagem já entram no cálculo.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Check size={18} className="shrink-0 mt-1 text-white" />
                <span>
                  <strong>Motorista verificado:</strong> veja foto, placa, estrelas e histórico antes de aceitar o lance.
                </span>
              </li>
            </ul>

            <button
              onClick={() => navigate(isLoggedIn ? '/publicar' : '/cadastro')}
              className="inline-flex items-center gap-2.5 bg-white text-[#1877F2] hover:bg-blue-50 font-bold px-7 py-4 rounded-full text-sm sm:text-base transition-colors"
            >
              Publicar meu frete
              <ArrowRight size={18} />
            </button>
          </div>
        </div>

        {/* Lado Preto: Motorista */}
        <div className="bg-[#070B14] text-white px-6 sm:px-12 lg:px-16 py-16 sm:py-24 flex flex-col justify-between">
          <div className="max-w-lg lg:mr-auto w-full">
            <span
              className="text-xs font-bold uppercase tracking-[0.2em] text-[#F97316]"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              Para quem dirige e quer lucrar
            </span>
            <h2
              className="text-3xl sm:text-4xl font-bold tracking-[-0.02em] mt-3 mb-6 leading-tight"
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}
            >
              Pare de perder viagem voltando de caçamba vazia.
            </h2>

            <ul className="space-y-4 text-slate-300 text-sm sm:text-base mb-10">
              <li className="flex items-start gap-3">
                <Check size={18} className="shrink-0 mt-1 text-[#F97316]" />
                <span>
                  <strong>Só o que cabe no seu carro:</strong> dimensão, peso e andar aparecem antes de dar o lance.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Check size={18} className="shrink-0 mt-1 text-[#F97316]" />
                <span>
                  <strong>Carga Dupla na rota:</strong> o app sugere frete de volta compatível para dobrar o ganho do dia.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Check size={18} className="shrink-0 mt-1 text-[#F97316]" />
                <span>
                  <strong>Dinheiro na carteira em segundos:</strong> confirmou o PIN de entrega, sacou via Pix.
                </span>
              </li>
            </ul>

            <button
              onClick={() => navigate(isLoggedIn ? '/buscar' : '/cadastro')}
              className="inline-flex items-center gap-2.5 bg-[#F97316] hover:bg-orange-500 text-white font-bold px-7 py-4 rounded-full text-sm sm:text-base transition-colors"
            >
              Ver fretes disponíveis
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </section>

      {/* === 4. SIMULADOR INTERATIVO DE PREÇO BASE + CARGA DUPLA === */}
      <section className="py-16 sm:py-24 px-4 sm:px-6 max-w-5xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span
            className="text-xs font-bold uppercase tracking-[0.2em] text-[#1877F2]"
            style={{ fontFamily: "'JetBrains Mono', monospace" }}
          >
            Simule na prática
          </span>
          <h2
            className="text-3xl sm:text-4xl font-bold tracking-[-0.02em] text-slate-950 mt-2"
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            Veja como o Preço Base e o Leilão funcionam juntos
          </h2>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 sm:p-10">
          {/* Controles */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-8 border-b border-slate-200">
            <div className="flex flex-wrap gap-2 justify-center">
              {CALC_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCalcId(opt.id)}
                  className={`px-4 py-2.5 rounded-xl text-sm font-bold transition-colors ${
                    calcId === opt.id
                      ? 'bg-slate-950 text-white'
                      : 'bg-white border border-slate-300 text-slate-700 hover:border-slate-500'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setIsNight(!isNight)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition-colors ${
                isNight
                  ? 'bg-slate-950 text-amber-300 border-slate-950'
                  : 'bg-white text-slate-700 border-slate-300'
              }`}
            >
              {isNight ? <Moon size={15} /> : <Clock size={15} />}
              {isNight ? 'Madrugada 24h (+15%)' : 'Horário Comercial'}
            </button>
          </div>

          {/* Resultado */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-8 text-center sm:text-left">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Veículo indicado
              </div>
              <div className="text-lg font-bold text-slate-950">{calc.vehicle}</div>
              <div className="text-xs text-slate-500 mt-1">Match médio: {calc.timeToMatch}</div>
            </div>

            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Preço Base → Lance médio
              </div>
              <div className="flex items-baseline justify-center sm:justify-start gap-2.5">
                <span className="text-base text-slate-400 line-through">R$ {baseValue}</span>
                <span
                  className="text-3xl font-bold text-emerald-600"
                  style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                >
                  R$ {bidValue}
                </span>
              </div>
              <div className="text-xs text-slate-500 mt-1">Cliente economiza com o leilão</div>
            </div>

            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Bônus Carga Dupla (motorista)
              </div>
              <div
                className="text-3xl font-bold text-[#F97316]"
                style={{ fontFamily: "'Space Grotesk', sans-serif" }}
              >
                +R$ {calc.dualBonus}
              </div>
              <div className="text-xs text-slate-500 mt-1">Com carga compatível na volta</div>
            </div>
          </div>
        </div>
      </section>

      {/* === 5. RODAPÉ SIMPLES E REAL === */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            <span className="font-bold text-slate-950">TRAZZ</span> — Plataforma tecnológica de intermediação de fretes e entregas 24h.
          </div>
          <div className="flex flex-wrap gap-5 font-semibold">
            <Link to="/buscar" className="hover:text-slate-950">Mural de Fretes</Link>
            <Link to="/termos" className="hover:text-slate-950">Termos</Link>
            <Link to="/privacidade" className="hover:text-slate-950">Privacidade</Link>
            <Link to="/reembolso" className="hover:text-slate-950">Reembolso</Link>
            <Link to="/bazar" className="hover:text-slate-950">Bazar</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
