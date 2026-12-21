import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Gavel,
  Lock,
  MapPin,
  Moon,
  Package,
  Repeat,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Video,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { AuthService } from '../services/api';

const AUCTION_SCENARIOS = [
  {
    id: 'rapido',
    label: 'Entrega Agora',
    badge: 'IA leu a foto em 1,2s',
    mode: 'PRECISO AGORA',
    route: 'Campinas • Cambuí → Barão Geraldo (11 km)',
    detected: '1x Geladeira Duplex 420L (~72kg • 1,78m)',
    vehicle: 'Fiorino ou Pickup',
    basePrice: 'R$ 145,00',
    baseNote: 'Preço base calculado por peso, distância e demanda atual',
    bids: [
      { id: 'b1', name: 'Marcos V.', rating: '4.9', trips: 312, vehicle: 'Fiorino Furgão', distance: '1,1 km', price: 'R$ 119,00', eta: '9 min', highlight: true },
      { id: 'b2', name: 'Rafael S.', rating: '4.8', trips: 184, vehicle: 'Saveiro Cab. Simples', distance: '2,4 km', price: 'R$ 128,00', eta: '13 min', highlight: false },
      { id: 'b3', name: 'Eduardo L.', rating: '5.0', trips: 97, vehicle: 'Kangoo Express', distance: '3,0 km', price: 'R$ 136,00', eta: '15 min', highlight: false },
    ],
  },
  {
    id: 'mudanca',
    label: 'Mudança Agendada',
    badge: 'Vídeo de 20s da casa',
    mode: 'QUERO AGENDAR • SÁB 14H',
    route: 'São Paulo • Vila Mariana → Pinheiros (9 km)',
    detected: 'Sofá 3 lugares, cama casal, geladeira, 12 caixas • 3º andar s/ elevador',
    vehicle: 'VUC / Caminhão Pequeno + 2 ajudantes',
    basePrice: 'R$ 420,00',
    baseNote: 'Inclui 2 ajudantes, opção de desmontagem e sinal de 20%',
    bids: [
      { id: 'b1', name: 'Carlos & Equipe', rating: '4.9', trips: 540, vehicle: 'HR Baú + 2 ajudantes', distance: '2,2 km', price: 'R$ 365,00', eta: 'Sáb 14:00', highlight: true },
      { id: 'b2', name: 'TransSilva', rating: '4.7', trips: 229, vehicle: 'Bongo Baú + 2 ajudantes', distance: '4,1 km', price: 'R$ 390,00', eta: 'Sáb 14:00', highlight: false },
      { id: 'b3', name: 'Juliano M.', rating: '4.8', trips: 118, vehicle: 'Master Furgão + 2 ajud.', distance: '5,0 km', price: 'R$ 405,00', eta: 'Sáb 14:00', highlight: false },
    ],
  },
  {
    id: 'madrugada',
    label: '24h / Madrugada',
    badge: 'Operação 24h ativa',
    mode: 'ENTREGA ÀS 02:30',
    route: 'Campinas • Distrito Industrial → Centro (14 km)',
    detected: '6 caixas urgentes de reposição (~45kg)',
    vehicle: 'Carro Hatch / Sedan ou Fiorino',
    basePrice: 'R$ 95,00',
    baseNote: 'Adicional noturno (+15%) já ajustado no preço base',
    bids: [
      { id: 'b1', name: 'Thiago N. (Noturno)', rating: '5.0', trips: 410, vehicle: 'Fiat Uno Furgão', distance: '1,8 km', price: 'R$ 84,00', eta: '11 min', highlight: true },
      { id: 'b2', name: 'Bruno R.', rating: '4.8', trips: 152, vehicle: 'Logan Sedan', distance: '3,2 km', price: 'R$ 92,00', eta: '16 min', highlight: false },
    ],
  },
];

const MARKET_COMPARISON = [
  { feature: 'IA lê foto/vídeo da carga e preenche tudo', trazz: true, apps: false, grupos: false },
  { feature: 'Leilão inteligente com Preço Base justo', trazz: true, apps: false, grupos: false },
  { feature: 'De uma caixa até mudança completa com ajudantes', trazz: true, apps: false, grupos: true },
  { feature: 'Funcionamento 24 horas (inclusive madrugada)', trazz: true, apps: false, grupos: false },
  { feature: 'Carga dupla na rota (motorista não volta vazio)', trazz: true, apps: false, grupos: false },
  { feature: 'Pagamento em custódia + fotos + PIN de 4 dígitos', trazz: true, apps: true, grupos: false },
];

export default function Home() {
  const navigate = useNavigate();
  const isLoggedIn = AuthService.isLoggedIn();
  const [scenarioId, setScenarioId] = useState('rapido');
  const [chosenBidId, setChosenBidId] = useState(null);
  const [flowRole, setFlowRole] = useState('cliente');

  const scenario = AUCTION_SCENARIOS.find((s) => s.id === scenarioId) || AUCTION_SCENARIOS[0];

  const handleSelectScenario = (id) => {
    setScenarioId(id);
    setChosenBidId(null);
  };

  const chosenBid = scenario.bids.find((b) => b.id === chosenBidId);

  return (
    <div className="min-h-screen bg-white text-slate-950">
      {/* === HERO: ESCURO INDUSTRIAL + SIMULADOR DE LEILÃO AO VIVO === */}
      <section className="relative bg-[#070B14] text-white overflow-hidden border-b border-slate-800">
        {/* Grade técnica sutil de fundo */}
        <div
          className="absolute inset-0 opacity-[0.07] pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-10 sm:pt-16 pb-16 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Esquerda: Tese central */}
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 bg-slate-900 border border-slate-700/80 px-3.5 py-1.5 rounded-lg mb-6">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span
                  className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-300"
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                >
                  IA por Foto • Leilão Inteligente • 24h
                </span>
              </div>

              <h1
                className="text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-[-0.03em] leading-[1.06] mb-6"
                style={{ fontFamily: "'Space Grotesk', 'Inter', sans-serif" }}
              >
                Tire uma foto da carga.{' '}
                <span className="text-[#3B82F6]">Receba lances na hora.</span>{' '}
                Escolha quem leva.
              </h1>

              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl mb-8">
                De uma caixa às 2h da manhã até uma mudança inteira agendada: a{' '}
                <strong className="text-white">IA do Trazz</strong> preenche tudo pela foto, calcula um{' '}
                <strong className="text-white">Preço Base</strong> justo e os motoristas competem com lances reais —
                com pagamento em custódia liberado só no <strong className="text-white">PIN de entrega</strong>.
              </p>

              {/* CTAs principais */}
              <div className="flex flex-col sm:flex-row gap-3.5 mb-8">
                <button
                  onClick={() => navigate(isLoggedIn ? '/publicar' : '/cadastro')}
                  className="inline-flex items-center justify-center gap-2.5 bg-[#1877F2] hover:bg-blue-500 text-white font-bold px-7 py-4 rounded-xl text-base transition-all shadow-lg shadow-blue-600/25"
                >
                  {isLoggedIn ? 'Publicar um frete agora' : 'Publicar frete grátis'}
                  <ArrowRight size={18} />
                </button>

                <button
                  onClick={() => navigate(isLoggedIn ? '/buscar' : '/cadastro')}
                  className="inline-flex items-center justify-center gap-2.5 bg-[#F97316] hover:bg-orange-500 text-white font-bold px-7 py-4 rounded-xl text-base transition-all"
                >
                  <Gavel size={18} />
                  {isLoggedIn ? 'Dar lances no mural' : 'Quero dirigir e dar lances'}
                </button>
              </div>

              {/* Métricas/Provas rápidas reais da arquitetura */}
              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-800 max-w-lg">
                <div>
                  <div
                    className="text-xl sm:text-2xl font-bold text-white"
                    style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                  >
                    24/7
                  </div>
                  <div className="text-xs text-slate-400">Manhã, noite e madrugada</div>
                </div>
                <div>
                  <div
                    className="text-xl sm:text-2xl font-bold text-emerald-400"
                    style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                  >
                    Escrow
                  </div>
                  <div className="text-xs text-slate-400">Pix só libera com PIN</div>
                </div>
                <div>
                  <div
                    className="text-xl sm:text-2xl font-bold text-[#F97316]"
                    style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                  >
                    0%
                  </div>
                  <div className="text-xs text-slate-400">Conversa fiada ou chute</div>
                </div>
              </div>
            </div>

            {/* Direita: Simulador Vivo do Leilão Inteligente */}
            <div className="lg:col-span-6">
              <div className="bg-slate-900/95 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden">
                {/* Cabeçalho do painel */}
                <div className="px-5 py-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Gavel size={16} className="text-[#F97316]" />
                    <span
                      className="text-xs font-bold uppercase tracking-wider text-slate-200"
                      style={{ fontFamily: "'JetBrains Mono', monospace" }}
                    >
                      Leilão Inteligente ao vivo
                    </span>
                  </div>
                  <span
                    className="text-[11px] font-semibold text-emerald-400"
                    style={{ fontFamily: "'JetBrains Mono', monospace" }}
                  >
                    {scenario.badge}
                  </span>
                </div>

                {/* Abas de cenários */}
                <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex flex-wrap gap-2">
                  {AUCTION_SCENARIOS.map((item) => {
                    const active = item.id === scenario.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectScenario(item.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                          active
                            ? 'bg-[#1877F2] text-white'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                {/* Corpo do simulador */}
                <div className="p-5 space-y-4">
                  {/* Leitura da IA + Preço Base */}
                  <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span
                        className="text-[11px] font-bold uppercase tracking-wider text-blue-400"
                        style={{ fontFamily: "'JetBrains Mono', monospace" }}
                      >
                        {scenario.mode}
                      </span>
                      <span className="text-xs text-slate-400 flex items-center gap-1">
                        <MapPin size={13} className="text-slate-400" />
                        {scenario.route}
                      </span>
                    </div>

                    <div className="flex items-start gap-2.5 text-sm text-white font-semibold">
                      <Camera size={16} className="text-[#F97316] shrink-0 mt-0.5" />
                      <span>{scenario.detected}</span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
                      <div className="text-xs text-slate-400">
                        Veículo: <span className="text-slate-200 font-semibold">{scenario.vehicle}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[11px] text-slate-400 block">Preço Base (referência)</span>
                        <span
                          className="text-base font-bold text-slate-200"
                          style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                        >
                          {scenario.basePrice}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Lista de Lances Competindo */}
                  <div>
                    <div className="flex items-center justify-between mb-2.5">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Motoristas dando lance agora (clique para escolher):
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {scenario.bids.map((bid) => {
                        const isSelected = chosenBidId === bid.id;
                        return (
                          <button
                            key={bid.id}
                            type="button"
                            onClick={() => setChosenBidId(bid.id)}
                            className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                              isSelected
                                ? 'bg-emerald-950/60 border-emerald-400 ring-1 ring-emerald-400'
                                : bid.highlight
                                ? 'bg-slate-800/90 border-slate-600 hover:border-blue-400'
                                : 'bg-slate-800/40 border-slate-800 hover:border-slate-600'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-sm text-white">{bid.name}</span>
                                <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-400">
                                  <Star size={12} className="fill-amber-400" />
                                  {bid.rating}
                                </span>
                                <span className="text-[11px] text-slate-400">({bid.trips} fretes)</span>
                              </div>
                              <div className="text-xs text-slate-300 mt-1 truncate">
                                {bid.vehicle} • a {bid.distance} • chega em {bid.eta}
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <div
                                className={`text-lg font-bold ${
                                  bid.highlight ? 'text-emerald-400' : 'text-white'
                                }`}
                                style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                              >
                                {bid.price}
                              </div>
                              <div className="text-[11px] font-semibold text-blue-400">
                                {isSelected ? 'Selecionado ✓' : 'Escolher'}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Confirmação interativa ao escolher um lance */}
                  {chosenBid ? (
                    <div className="bg-emerald-950/70 border border-emerald-500/50 rounded-xl p-3.5 flex items-center justify-between gap-3">
                      <div className="text-xs text-emerald-100 leading-relaxed">
                        <strong className="text-emerald-300 block">
                          {chosenBid.name} escolhido por {chosenBid.price}!
                        </strong>
                        Frete travado para outros motoristas. Pix fica em custódia e só libera após fotos + PIN.
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate('/cadastro')}
                        className="shrink-0 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs px-3.5 py-2.5 rounded-lg transition-colors"
                      >
                        Testar no app →
                      </button>
                    </div>
                  ) : (
                    <div className="text-[11px] text-slate-400 flex items-center justify-between pt-1">
                      <span>{scenario.baseNote}</span>
                      <span className="text-emerald-400 font-semibold hidden sm:inline">
                        Economia real pelo leilão
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* === OS 4 PULOS DO GATO (O QUE NINGUÉM JUNTOU ANTES) === */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
        <div className="max-w-2xl mb-12">
          <span
            className="text-xs font-bold uppercase tracking-[0.18em] text-[#1877F2]"
            style={{ fontFamily: "'JetBrains Mono', monospace" }}
          >
            O pulo do gato do Trazz
          </span>
          <h2
            className="text-3xl sm:text-4xl font-bold tracking-[-0.02em] text-slate-950 mt-2 leading-tight"
            style={{ fontFamily: "'Space Grotesk', 'Inter', sans-serif" }}
          >
            4 ideias que resolvem o que nenhum app de entrega ou frete resolveu até hoje.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Pilar 1 */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-7 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="w-11 h-11 rounded-xl bg-[#1877F2] text-white flex items-center justify-center mb-5">
                <Gavel size={22} />
              </div>
              <h3
                className="text-xl sm:text-2xl font-bold text-slate-950 mb-3"
                style={{ fontFamily: "'Space Grotesk', sans-serif" }}
              >
                Leilão Inteligente com Preço Base
              </h3>
              <p className="text-slate-600 leading-relaxed text-sm sm:text-base">
                O Trazz calcula um <strong>Preço Base</strong> automático pela carga, distância, horário e oferta vs.
                demanda do bairro. Os motoristas dão lances competitivos e{' '}
                <strong>você escolhe pelo preço, estrelas e veículo</strong> — sem aceitar preço único nem ficar
                mendigando orçamento no WhatsApp.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-200 text-xs font-semibold text-slate-500">
              Motoristas sempre no mural: sem botão &ldquo;estou ocupado&rdquo; — só dá lance quem quer rodar.
            </div>
          </div>

          {/* Pilar 2 */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-7 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="w-11 h-11 rounded-xl bg-[#F97316] text-white flex items-center justify-center mb-5">
                <Video size={22} />
              </div>
              <h3
                className="text-xl sm:text-2xl font-bold text-slate-950 mb-3"
                style={{ fontFamily: "'Space Grotesk', sans-serif" }}
              >
                Foto ou vídeo da casa → IA preenche tudo
              </h3>
              <p className="text-slate-600 leading-relaxed text-sm sm:text-base">
                Não sabe o peso, as medidas ou se cabe numa Fiorino? Tire uma foto do móvel ou{' '}
                <strong>grave um vídeo curto andando pela sala</strong>. A IA identifica os itens, estima volume,
                indica o veículo e quantos ajudantes precisa — e você ainda pode editar qualquer campo manualmente.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-200 text-xs font-semibold text-slate-500">
              Publicar uma carga ou mudança completa leva menos de 60 segundos.
            </div>
          </div>

          {/* Pilar 3 */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-7 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="w-11 h-11 rounded-xl bg-slate-950 text-white flex items-center justify-center mb-5">
                <Moon size={22} />
              </div>
              <h3
                className="text-xl sm:text-2xl font-bold text-slate-950 mb-3"
                style={{ fontFamily: "'Space Grotesk', sans-serif" }}
              >
                De uma caixa às 3h da manhã a uma mudança no sábado
              </h3>
              <p className="text-slate-600 leading-relaxed text-sm sm:text-base">
                Precisa agora? Chama na hora, <strong>24h por dia, 7 dias por semana</strong> (com motoristas noturnos
                dedicados). Vai mudar no fim de semana? Agende com sinal de 20%, checklist de desmontagem, opção de
                kit de embalagem e confirmação automática 2h antes.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-200 text-xs font-semibold text-slate-500">
              Cobre tudo: entrega pequena rápida, móveis avulsos e mudança residencial.
            </div>
          </div>

          {/* Pilar 4 */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-7 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center mb-5">
                <Repeat size={22} />
              </div>
              <h3
                className="text-xl sm:text-2xl font-bold text-slate-950 mb-3"
                style={{ fontFamily: "'Space Grotesk', sans-serif" }}
              >
                Carga Dupla na Rota + Dinheiro na hora
              </h3>
              <p className="text-slate-600 leading-relaxed text-sm sm:text-base">
                Motorista não precisa cobrar o dobro por medo de voltar vazio: o Trazz cruza a rota e sugere{' '}
                <strong>cargas compatíveis para a volta</strong>. E assim que o cliente digita o PIN de entrega, o
                dinheiro sai da custódia e cai na carteira do motorista em segundos, com saque via Pix.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-200 text-xs font-semibold text-slate-500">
              Mais ganho por km rodado para o motorista e frete mais justo para o cliente.
            </div>
          </div>
        </div>
      </section>

      {/* === FLUXO PARA CADA LADO (CLIENTE / MOTORISTA) === */}
      <section className="bg-slate-950 text-white py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-xl">
              <span
                className="text-xs font-bold uppercase tracking-[0.18em] text-[#F97316]"
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
              >
                Sem complicação
              </span>
              <h2
                className="text-3xl sm:text-4xl font-bold tracking-[-0.02em] mt-2"
                style={{ fontFamily: "'Space Grotesk', 'Inter', sans-serif" }}
              >
                Como funciona na prática
              </h2>
            </div>

            <div className="inline-flex bg-slate-900 border border-slate-800 p-1 rounded-xl self-start">
              <button
                type="button"
                onClick={() => setFlowRole('cliente')}
                className={`px-5 py-2.5 rounded-lg text-sm font-bold transition-colors ${
                  flowRole === 'cliente' ? 'bg-[#1877F2] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Para quem envia
              </button>
              <button
                type="button"
                onClick={() => setFlowRole('motorista')}
                className={`px-5 py-2.5 rounded-lg text-sm font-bold transition-colors ${
                  flowRole === 'motorista' ? 'bg-[#F97316] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Para quem dirige
              </button>
            </div>
          </div>

          {flowRole === 'cliente' ? (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
              {[
                {
                  step: '01',
                  icon: Zap,
                  title: 'Agora ou Agendar',
                  text: 'Escolha "Preciso Agora" para atendimento imediato 24h ou "Quero Agendar" para outro dia/mudança.',
                },
                {
                  step: '02',
                  icon: Camera,
                  title: 'Foto ou Vídeo',
                  text: 'A IA detecta itens, peso, andar e veículo ideal e calcula o Preço Base na hora. Você edita se quiser.',
                },
                {
                  step: '03',
                  icon: Gavel,
                  title: 'Escolha o Lance',
                  text: 'Veja os lances dos motoristas em tempo real com estrelas, placa e distância. Você decide quem leva.',
                },
                {
                  step: '04',
                  icon: Lock,
                  title: 'Custódia + PIN',
                  text: 'Pague via Pix protegido em custódia. Acompanhe no mapa e só libere o dinheiro com o PIN de 4 dígitos.',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.step} className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                    <div className="flex items-center justify-between mb-5">
                      <Icon size={20} className="text-[#3B82F6]" />
                      <span
                        className="text-xs font-bold text-slate-500"
                        style={{ fontFamily: "'JetBrains Mono', monospace" }}
                      >
                        PASSO {item.step}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold mb-2">{item.title}</h3>
                    <p className="text-sm text-slate-400 leading-relaxed">{item.text}</p>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
              {[
                {
                  step: '01',
                  icon: Truck,
                  title: 'Tudo no mural',
                  text: 'Sem botão "estou ocupado". Veja fretes compatíveis com o tamanho do seu veículo, com andar e carga já detalhados.',
                },
                {
                  step: '02',
                  icon: Gavel,
                  title: 'Dê seu lance',
                  text: 'Use o Preço Base como referência e informe o valor líquido que você quer receber. Competição justa e transparente.',
                },
                {
                  step: '03',
                  icon: Repeat,
                  title: 'Carga dupla',
                  text: 'Receba sugestões de cargas compatíveis na rota de volta para não rodar vazio e multiplicar o lucro do dia.',
                },
                {
                  step: '04',
                  icon: Wallet,
                  title: 'Pix em segundos',
                  text: 'Tirou foto na coleta e na entrega e o cliente confirmou o PIN? O saldo cai na carteira na hora para sacar via Pix.',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.step} className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                    <div className="flex items-center justify-between mb-5">
                      <Icon size={20} className="text-[#F97316]" />
                      <span
                        className="text-xs font-bold text-slate-500"
                        style={{ fontFamily: "'JetBrains Mono', monospace" }}
                      >
                        PASSO {item.step}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold mb-2">{item.title}</h3>
                    <p className="text-sm text-slate-400 leading-relaxed">{item.text}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* === COMPARATIVO DE MERCADO REAL === */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
        <div className="max-w-2xl mb-10">
          <span
            className="text-xs font-bold uppercase tracking-[0.18em] text-[#1877F2]"
            style={{ fontFamily: "'JetBrains Mono', monospace" }}
          >
            Comparativo direto
          </span>
          <h2
            className="text-3xl sm:text-4xl font-bold tracking-[-0.02em] text-slate-950 mt-2"
            style={{ fontFamily: "'Space Grotesk', 'Inter', sans-serif" }}
          >
            Por que o Trazz não é &ldquo;só mais um app de entrega&rdquo;
          </h2>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-2xl">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                <th className="py-4 px-5 font-bold">Recurso</th>
                <th className="py-4 px-5 font-bold text-[#1877F2] bg-blue-50/60">TRAZZ</th>
                <th className="py-4 px-5 font-bold">Apps de Entrega Comuns</th>
                <th className="py-4 px-5 font-bold">Grupos de WhatsApp / Classificados</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {MARKET_COMPARISON.map((row) => (
                <tr key={row.feature} className="hover:bg-slate-50/60">
                  <td className="py-4 px-5 font-semibold text-slate-900">{row.feature}</td>
                  <td className="py-4 px-5 bg-blue-50/30">
                    <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700">
                      <CheckCircle2 size={17} className="text-emerald-600" />
                      Sim
                    </span>
                  </td>
                  <td className="py-4 px-5 text-slate-500">
                    {row.apps ? (
                      <span className="inline-flex items-center gap-1 text-slate-700 font-medium">
                        <Check size={16} /> Parcial
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-slate-400">
                        <X size={16} /> Não
                      </span>
                    )}
                  </td>
                  <td className="py-4 px-5 text-slate-500">
                    {row.grupos ? (
                      <span className="inline-flex items-center gap-1 text-slate-700 font-medium">
                        <Check size={16} /> Sem padrão
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-slate-400">
                        <X size={16} /> Não
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* === TRAZZ SAFE LOCK (CONFIANÇA) === */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16 sm:pb-24">
        <div className="bg-slate-950 text-white rounded-3xl p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-emerald-400 mb-3">
              <ShieldCheck size={16} />
              Trazz Safe Lock
            </div>
            <h2
              className="text-2xl sm:text-3xl font-bold leading-tight mb-4"
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}
            >
              Tríplice Prova em cada frete. Dinheiro protegido até o final.
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              O Trazz conecta cliente e motorista com regras claras para os dois lados: ninguém paga no escuro e ninguém
              trabalha sem garantia de recebimento.
            </p>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { icon: Camera, title: 'Fotos Antes e Depois', desc: 'Registro obrigatório na coleta e na entrega para proteger carga e motorista.' },
              { icon: Lock, title: 'PIN de 4 Dígitos', desc: 'O saldo em custódia só é liberado quando o destinatário confirma o código.' },
              { icon: MapPin, title: 'GPS + Rastreio ao Vivo', desc: 'Acompanhe o trajeto ou receba apenas os avisos essenciais sem spam.' },
              { icon: Calendar, title: 'Proteção no Agendamento', desc: 'Sinal de 20% + check-in 2h antes para evitar furo de última hora.' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                  <Icon size={18} className="text-[#3B82F6] mb-2.5" />
                  <h3 className="font-bold text-sm text-white mb-1">{item.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* === RODAPÉ / CTA FINAL === */}
      <footer className="border-t border-slate-200 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-10 border-b border-slate-200">
            <div>
              <h2
                className="text-2xl sm:text-3xl font-bold text-slate-950"
                style={{ fontFamily: "'Space Grotesk', sans-serif" }}
              >
                Teste o Leilão Inteligente agora mesmo.
              </h2>
              <p className="text-slate-600 text-sm sm:text-base mt-1">
                Crie sua conta grátis em segundos ou confira os fretes abertos no mural.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => navigate(isLoggedIn ? '/publicar' : '/cadastro')}
                className="bg-[#1877F2] hover:bg-blue-600 text-white font-bold px-6 py-3.5 rounded-xl text-sm transition-colors"
              >
                {isLoggedIn ? 'Publicar frete' : 'Criar conta grátis'}
              </button>
              <Link
                to="/buscar"
                className="bg-white border border-slate-300 hover:border-slate-400 text-slate-900 font-bold px-6 py-3.5 rounded-xl text-sm transition-colors"
              >
                Ver mural de fretes
              </Link>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
            <div>
              <span className="font-bold text-slate-900">TRAZZ</span> — Plataforma tecnológica de intermediação de fretes, mudanças e entregas 24h.
            </div>
            <div className="flex flex-wrap gap-5 font-medium">
              <Link to="/termos" className="hover:text-slate-900">Termos de Uso</Link>
              <Link to="/privacidade" className="hover:text-slate-900">Privacidade</Link>
              <Link to="/reembolso" className="hover:text-slate-900">Reembolso</Link>
              <Link to="/bazar" className="hover:text-slate-900">Bazar</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
