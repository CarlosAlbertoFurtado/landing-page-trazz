import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Camera,
  Check,
  Clock,
  Lock,
  MapPin,
  Package,
  Repeat,
  ShieldCheck,
  Truck,
  Wallet,
} from 'lucide-react';
import { AuthService } from '../services/api';

const DISPATCH_SCENARIOS = [
  {
    id: 'geladeira',
    label: 'Geladeira Duplex',
    tag: 'Foto analisada em 1,4s',
    route: 'Campinas • Centro → Barão Geraldo (14 km)',
    itemSummary: '1x Refrigerador 420L (1,78m) • Posição vertical obrigatória',
    vehicle: 'Fiorino Furgão ou Pickup',
    helpers: '1 ajudante incluso',
    clientPrice: 'R$ 138,00',
    driverNet: 'R$ 124,20 líquido',
    eta: '11 min',
    returnMatch: 'Retorno sugerido: +R$ 85,00 (4 caixas na mesma avenida)',
    pinCode: '4829',
  },
  {
    id: 'sofa',
    label: 'Sofá + 4 Caixas',
    tag: 'Dimensão verificada',
    route: 'Cambuí → Taquaral (6,5 km)',
    itemSummary: '1x Sofá 3 lugares (2,10m) + 4 caixas médias • Prédio c/ elevador',
    vehicle: 'Van Utilitária (teto alto)',
    helpers: '2 ajudantes inclusos',
    clientPrice: 'R$ 185,00',
    driverNet: 'R$ 166,50 líquido',
    eta: '14 min',
    returnMatch: 'Sem volta vazia: 2 cargas compatíveis no Taquaral',
    pinCode: '9104',
  },
  {
    id: 'kitnet',
    label: 'Mudança Kitnet',
    tag: 'Rota otimizada',
    route: 'São Paulo • Vila Mariana → Pinheiros (9 km)',
    itemSummary: 'Cama casal, máquina 11kg, mesa e 8 volumes • 3º andar escada',
    vehicle: 'VUC / Caminhão Pequeno',
    helpers: '2 ajudantes inclusos',
    clientPrice: 'R$ 340,00',
    driverNet: 'R$ 306,00 líquido',
    eta: '18 min',
    returnMatch: 'Retorno sugerido: +R$ 140,00 sentido Centro',
    pinCode: '7352',
  },
];

const COMPARISON_ROWS = [
  {
    topic: 'Orçamento',
    oldWay: 'Mandar foto em 5 grupos de WhatsApp e esperar alguém responder com preço chutado.',
    trazzWay: 'Foto ou frase curta → IA identifica o item, escolhe o veículo certo e fecha o preço na hora.',
  },
  {
    topic: 'Pagamento',
    oldWay: 'Pagar adiantado no Pix pessoal sem garantia, ou motorista levar calote na chegada.',
    trazzWay: 'Pix fica em custódia no Trazz. Só cai na carteira do motorista após foto e PIN de 4 dígitos.',
  },
  {
    topic: 'Tamanho da carga',
    oldWay: 'Motorista chega no endereço e descobre que o sofá não cabe ou que tem 4 lances de escada.',
    trazzWay: 'Dimensões, peso, andar e elevador vão na proposta antes do aceite. Só aparece o que cabe.',
  },
  {
    topic: 'Volta vazia',
    oldWay: 'Motorista cobra o dobro porque sabe que vai voltar de caçamba vazia.',
    trazzWay: 'Match de carga dupla sugere outro frete na rota de volta, barateando para quem envia.',
  },
];

const CLIENT_STEPS = [
  {
    num: '01',
    title: 'Foto, endereço e preço na tela',
    desc: 'Você escolhe origem, destino e manda uma foto ou frase do que vai levar. Sem preencher ficha técnica nem adivinhar se precisa de Fiorino ou Van.',
    detail: 'Tempo médio: menos de 60 segundos',
  },
  {
    num: '02',
    title: 'Pix protegido e entrega com PIN',
    desc: 'O valor fica em custódia (escrow). Você acompanha no mapa só se quiser, recebe alertas nos momentos certos e libera o pagamento com o código de 4 dígitos na entrega.',
    detail: 'Sem surpresa no preço final',
  },
];

const DRIVER_STEPS = [
  {
    num: '01',
    title: 'Um toque: "Estou disponível"',
    desc: 'Você define seu veículo e o valor mínimo que aceita rodar. O Trazz só manda cargas que cabem na sua caçamba, com andar, peso e valor líquido já descontado.',
    detail: 'Zero leilão para baixo • Zero conversa fiada',
  },
  {
    num: '02',
    title: 'Rota dupla e dinheiro em segundos',
    desc: 'Aceitou? O app abre a rota no GPS, sugere carga compatível para a volta e libera o saldo na sua carteira Trazz assim que o cliente digita o PIN.',
    detail: 'Saque rápido via Pix • Taxa fixa transparente',
  },
];

const TRUST_PILLARS = [
  {
    code: '01',
    title: 'Quem dirige é verificado',
    text: 'Foto, CPF, placa do veículo e histórico visíveis antes de confirmar. Nada de receber estranho sem rastro.',
  },
  {
    code: '02',
    title: 'Tríplice Prova na operação',
    text: 'Registro de GPS, fotos obrigatórias antes de carregar e depois de descarregar, mais PIN de 4 dígitos.',
  },
  {
    code: '03',
    title: 'Custódia justa dos dois lados',
    text: 'Cliente não corre risco de sumirem com o adiantamento. Motorista não corre risco de trabalhar e não receber.',
  },
  {
    code: '04',
    title: 'Regras claras de espera e cancelamento',
    text: 'Check-in antes da coleta e proteção contra desistência de última hora. Menos tempo parado na rua.',
  },
];

export default function Home() {
  const navigate = useNavigate();
  const isLoggedIn = AuthService.isLoggedIn();
  const [selectedId, setSelectedId] = useState(DISPATCH_SCENARIOS[0].id);
  const [audienceTab, setAudienceTab] = useState('cliente');

  const scenario = DISPATCH_SCENARIOS.find((s) => s.id === selectedId) || DISPATCH_SCENARIOS[0];
  const activeSteps = audienceTab === 'cliente' ? CLIENT_STEPS : DRIVER_STEPS;

  const handlePrimaryCta = () => {
    navigate(isLoggedIn ? '/publicar' : '/cadastro');
  };

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-[#0B0F17]">
      {/* === HERO EDITORIAL + FICHA DE DESPACHO INTERATIVA === */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 sm:pt-14 pb-14 sm:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Coluna Esquerda — Tese direta */}
          <div className="lg:col-span-6 pt-2">
            <div className="inline-flex items-center gap-2.5 border border-slate-300 bg-white px-3.5 py-1.5 rounded-md mb-6">
              <span className="w-2 h-2 rounded-full bg-[#1877F2]" />
              <span
                className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-700"
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
              >
                Fretes e mudanças • Campinas &amp; São Paulo
              </span>
            </div>

            <h1
              className="text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-[-0.03em] leading-[1.04] text-[#0B0F17] mb-6"
              style={{ fontFamily: "'Space Grotesk', 'Inter', sans-serif" }}
            >
              Frete sem orçamento no escuro.{' '}
              <span className="text-[#1877F2]">Nem conversa fiada.</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl mb-8">
              Você manda uma foto do que precisa levar. O <strong className="text-[#0B0F17]">Trazz</strong> identifica
              o tamanho, escolhe o veículo exato e fecha o preço na hora — com pagamento em custódia que só libera
              quando a entrega chega inteira.
            </p>

            {/* Ações */}
            <div className="flex flex-col sm:flex-row gap-3 mb-8">
              <button
                onClick={handlePrimaryCta}
                className="inline-flex items-center justify-center gap-2.5 bg-[#1877F2] hover:bg-[#1464CC] text-white font-bold px-6 py-4 rounded-xl text-base transition-colors shadow-sm"
              >
                {isLoggedIn ? 'Publicar um frete agora' : 'Pedir ou enviar um frete'}
                <ArrowRight size={18} />
              </button>

              <button
                onClick={() => navigate(isLoggedIn ? '/dashboard' : '/cadastro')}
                className="inline-flex items-center justify-center gap-2.5 bg-[#0B0F17] hover:bg-slate-800 text-white font-bold px-6 py-4 rounded-xl text-base transition-colors"
              >
                <Truck size={18} className="text-[#F97316]" />
                {isLoggedIn ? 'Ir para meu painel' : 'Quero dirigir no Trazz'}
              </button>
            </div>

            {/* Links rápidos reais */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-600 pt-4 border-t border-slate-300/70">
              <Link to="/buscar" className="font-semibold text-[#0B0F17] hover:text-[#1877F2] underline underline-offset-4">
                Ver fretes abertos no mural
              </Link>
              {!isLoggedIn && (
                <Link to="/login" className="font-semibold hover:text-[#0B0F17]">
                  Já tenho conta →
                </Link>
              )}
              <span
                className="text-xs text-slate-500"
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
              >
                Pix em custódia • PIN de entrega
              </span>
            </div>
          </div>

          {/* Coluna Direita — Ficha de Despacho Interativa */}
          <div className="lg:col-span-6">
            <div className="bg-white border-2 border-[#0B0F17] rounded-2xl shadow-[8px_8px_0px_#0B0F17] overflow-hidden">
              {/* Barra superior da ficha */}
              <div className="bg-[#0B0F17] text-white px-5 py-3.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Camera size={16} className="text-[#F97316]" />
                  <span
                    className="text-xs font-bold uppercase tracking-wider"
                    style={{ fontFamily: "'JetBrains Mono', monospace" }}
                  >
                    Simulação do Pulo do Gato
                  </span>
                </div>
                <span
                  className="text-[11px] text-emerald-400 font-semibold"
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                >
                  ● {scenario.tag}
                </span>
              </div>

              {/* Seletor de cenários */}
              <div className="px-5 pt-4 pb-3 border-b border-slate-200 bg-slate-50 flex flex-wrap gap-2">
                {DISPATCH_SCENARIOS.map((item) => {
                  const active = item.id === scenario.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors border ${
                        active
                          ? 'bg-[#0B0F17] text-white border-[#0B0F17]'
                          : 'bg-white text-slate-700 border-slate-300 hover:border-slate-500'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              {/* Conteúdo da ficha */}
              <div className="p-5 sm:p-6 space-y-5">
                {/* Rota e item */}
                <div className="space-y-2">
                  <div className="flex items-start gap-2 text-xs font-semibold text-slate-500">
                    <MapPin size={15} className="text-[#1877F2] shrink-0 mt-0.5" />
                    <span>{scenario.route}</span>
                  </div>
                  <div className="flex items-start gap-2 text-sm font-semibold text-[#0B0F17]">
                    <Package size={16} className="text-slate-700 shrink-0 mt-0.5" />
                    <span>{scenario.itemSummary}</span>
                  </div>
                </div>

                {/* Decisão automática do sistema */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="bg-[#F7F6F2] border border-slate-200 rounded-xl p-3.5">
                    <div className="text-[11px] uppercase tracking-wider font-bold text-slate-500 mb-1">
                      Veículo indicado pela IA
                    </div>
                    <div className="text-sm font-bold text-[#0B0F17]">{scenario.vehicle}</div>
                    <div className="text-xs text-slate-600 mt-0.5">{scenario.helpers}</div>
                  </div>

                  <div className="bg-[#F7F6F2] border border-slate-200 rounded-xl p-3.5">
                    <div className="text-[11px] uppercase tracking-wider font-bold text-slate-500 mb-1">
                      Previsão de chegada
                    </div>
                    <div className="text-sm font-bold text-[#0B0F17] flex items-center gap-1.5">
                      <Clock size={14} className="text-[#1877F2]" />
                      {scenario.eta} na coleta
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">Match verificado na região</div>
                  </div>
                </div>

                {/* Preço fechado vs Líquido do motorista */}
                <div className="border-t border-b border-dashed border-slate-300 py-4 grid grid-cols-2 gap-4 items-center">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Cliente paga (fechado)
                    </div>
                    <div
                      className="text-2xl sm:text-3xl font-bold text-[#0B0F17] mt-0.5"
                      style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                    >
                      {scenario.clientPrice}
                    </div>
                  </div>

                  <div className="border-l border-slate-200 pl-4">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                      Motorista recebe
                    </div>
                    <div
                      className="text-lg sm:text-xl font-bold text-emerald-700 mt-0.5"
                      style={{ fontFamily: "'Space Grotesk', sans-serif" }}
                    >
                      {scenario.driverNet}
                    </div>
                  </div>
                </div>

                {/* Carga dupla + Custódia */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2.5 text-xs font-semibold text-[#0B0F17] bg-orange-50 border border-orange-200 rounded-lg px-3 py-2.5">
                    <Repeat size={15} className="text-[#F97316] shrink-0" />
                    <span>{scenario.returnMatch}</span>
                  </div>

                  <div className="flex items-center justify-between text-xs bg-slate-100 rounded-lg px-3 py-2.5">
                    <span className="flex items-center gap-2 font-semibold text-slate-700">
                      <Lock size={14} className="text-[#1877F2]" />
                      Pix em custódia até a entrega
                    </span>
                    <span
                      className="font-bold text-[#0B0F17] bg-white border border-slate-300 px-2 py-0.5 rounded"
                      style={{ fontFamily: "'JetBrains Mono', monospace" }}
                    >
                      PIN {scenario.pinCode}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* === FAIXA DE CONTRASTE: JEITO ANTIGO VS PULO DO GATO === */}
      <section className="bg-[#0B0F17] text-white py-16 sm:py-20 border-y border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-10 sm:mb-12">
            <span
              className="text-xs font-bold uppercase tracking-[0.18em] text-[#F97316]"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              O pulo do gato
            </span>
            <h2
              className="text-3xl sm:text-4xl font-bold tracking-[-0.02em] mt-2 leading-tight"
              style={{ fontFamily: "'Space Grotesk', 'Inter', sans-serif" }}
            >
              Por que contratar frete sempre deu dor de cabeça — e o que muda aqui.
            </h2>
          </div>

          <div className="divide-y divide-slate-800 border-t border-b border-slate-800">
            {COMPARISON_ROWS.map((row) => (
              <div
                key={row.topic}
                className="py-6 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 items-start"
              >
                <div className="md:col-span-3">
                  <span
                    className="text-sm font-bold uppercase tracking-wider text-slate-300"
                    style={{ fontFamily: "'JetBrains Mono', monospace" }}
                  >
                    {row.topic}
                  </span>
                </div>
                <div className="md:col-span-4 text-sm text-slate-400 leading-relaxed">
                  <span className="text-xs font-bold uppercase text-red-400 block mb-1">
                    Jeito antigo
                  </span>
                  {row.oldWay}
                </div>
                <div className="md:col-span-5 text-sm text-white leading-relaxed font-medium">
                  <span className="text-xs font-bold uppercase text-emerald-400 block mb-1">
                    No Trazz
                  </span>
                  {row.trazzWay}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* === FLUXO MÍNIMO: CLIENTE (2 PASSOS) vs MOTORISTA (1 PASSO) === */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-xl">
            <span
              className="text-xs font-bold uppercase tracking-[0.18em] text-[#1877F2]"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              Sem burocracia
            </span>
            <h2
              className="text-3xl sm:text-4xl font-bold tracking-[-0.02em] text-[#0B0F17] mt-2"
              style={{ fontFamily: "'Space Grotesk', 'Inter', sans-serif" }}
            >
              Dois lados da mesma viagem, sem perder tempo.
            </h2>
          </div>

          {/* Toggle Cliente / Motorista */}
          <div className="inline-flex bg-white border border-slate-300 p-1 rounded-xl self-start">
            <button
              type="button"
              onClick={() => setAudienceTab('cliente')}
              className={`px-4 py-2.5 rounded-lg text-sm font-bold transition-colors ${
                audienceTab === 'cliente'
                  ? 'bg-[#1877F2] text-white'
                  : 'text-slate-600 hover:text-[#0B0F17]'
              }`}
            >
              Para quem envia
            </button>
            <button
              type="button"
              onClick={() => setAudienceTab('motorista')}
              className={`px-4 py-2.5 rounded-lg text-sm font-bold transition-colors ${
                audienceTab === 'motorista'
                  ? 'bg-[#0B0F17] text-white'
                  : 'text-slate-600 hover:text-[#0B0F17]'
              }`}
            >
              Para quem dirige
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {activeSteps.map((step) => (
            <div
              key={step.num}
              className="bg-white border border-slate-300 rounded-2xl p-6 sm:p-8 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-6">
                  <span
                    className="text-3xl font-bold text-[#1877F2]"
                    style={{ fontFamily: "'JetBrains Mono', monospace" }}
                  >
                    {step.num}
                  </span>
                  <span
                    className="text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1 rounded-md"
                    style={{ fontFamily: "'JetBrains Mono', monospace" }}
                  >
                    {step.detail}
                  </span>
                </div>
                <h3
                  className="text-xl sm:text-2xl font-bold text-[#0B0F17] mb-3"
                  style={{ fontFamily: "'Space Grotesk', 'Inter', sans-serif" }}
                >
                  {step.title}
                </h3>
                <p className="text-slate-600 leading-relaxed text-sm sm:text-base">{step.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* === ARQUITETURA DE CONFIANÇA (SAFE LOCK) === */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16 sm:pb-20">
        <div className="bg-white border border-slate-300 rounded-2xl p-6 sm:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-4">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-emerald-700 mb-3">
                <ShieldCheck size={16} />
                Trazz Safe Lock
              </div>
              <h2
                className="text-2xl sm:text-3xl font-bold text-[#0B0F17] leading-tight mb-4"
                style={{ fontFamily: "'Space Grotesk', 'Inter', sans-serif" }}
              >
                Segurança pensada para a vida real de rua.
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed mb-6">
                Quem coloca um móvel caro ou o ganha-pão na estrada precisa de regra clara, não de promessa vaga.
              </p>
              <div className="bg-[#F7F6F2] border border-slate-200 rounded-xl p-4 space-y-2 text-xs font-semibold text-slate-700">
                <div className="flex items-center gap-2">
                  <Wallet size={14} className="text-[#1877F2]" />
                  <span>Cliente paga via Pix → valor fica retido</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check size={14} className="text-emerald-600" />
                  <span>Motorista entrega + foto + PIN de 4 dígitos</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check size={14} className="text-emerald-600" />
                  <span>Saldo liberado na hora para saque</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {TRUST_PILLARS.map((pillar) => (
                <div
                  key={pillar.code}
                  className="bg-[#F7F6F2] border border-slate-200 rounded-xl p-5"
                >
                  <div
                    className="text-xs font-bold text-slate-400 mb-2"
                    style={{ fontFamily: "'JetBrains Mono', monospace" }}
                  >
                    PILAR {pillar.code}
                  </div>
                  <h3 className="text-base font-bold text-[#0B0F17] mb-1.5">{pillar.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{pillar.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* === CHAMADA FINAL + RODAPÉ === */}
      <footer className="border-t border-slate-300 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-10 border-b border-slate-200">
            <div>
              <h2
                className="text-2xl sm:text-3xl font-bold text-[#0B0F17]"
                style={{ fontFamily: "'Space Grotesk', 'Inter', sans-serif" }}
              >
                Pronto para testar na prática?
              </h2>
              <p className="text-slate-600 text-sm sm:text-base mt-1">
                Crie sua conta grátis em menos de 1 minuto ou veja os fretes disponíveis agora.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={handlePrimaryCta}
                className="bg-[#1877F2] hover:bg-[#1464CC] text-white font-bold px-6 py-3.5 rounded-xl text-sm transition-colors"
              >
                {isLoggedIn ? 'Publicar um frete' : 'Criar conta grátis'}
              </button>
              <Link
                to="/buscar"
                className="bg-slate-100 hover:bg-slate-200 text-[#0B0F17] font-bold px-6 py-3.5 rounded-xl text-sm transition-colors"
              >
                Explorar mural de fretes
              </Link>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
            <div>
              <span className="font-bold text-[#0B0F17]">TRAZZ</span> — Plataforma tecnológica de intermediação de fretes e entregas.
            </div>
            <div className="flex flex-wrap gap-5 font-medium">
              <Link to="/termos" className="hover:text-[#0B0F17]">Termos de Uso</Link>
              <Link to="/privacidade" className="hover:text-[#0B0F17]">Privacidade</Link>
              <Link to="/reembolso" className="hover:text-[#0B0F17]">Reembolso</Link>
              <Link to="/bazar" className="hover:text-[#0B0F17]">Bazar</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
