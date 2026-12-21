import { useNavigate } from 'react-router-dom';
import { ShieldCheck, ArrowLeft, Scale, AlertCircle, Zap, ThumbsUp } from 'lucide-react';

export default function Termos() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-4 md:px-8 md:py-8">
      <div className="max-w-3xl mx-auto">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-slate-500 hover:text-blue-600 transition-colors mb-5 font-black uppercase tracking-widest text-[10px]"
        >
          <ArrowLeft size={14} /> Voltar
        </button>

        <div className="bg-white rounded-[1.75rem] md:rounded-[2.25rem] p-5 md:p-8 shadow-premium border border-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-52 h-52 bg-blue-500/5 rounded-full blur-3xl -mr-28 -mt-28" />

          <div className="text-center mb-7">
            <div className="w-14 h-14 md:w-16 md:h-16 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xl shadow-blue-500/20 rotate-3">
              <Scale size={28} className="text-white" />
            </div>
            <h1 className="text-2xl md:text-3xl font-black italic uppercase tracking-tight text-slate-900 leading-tight">
              Compromisso Etico e Juridico
            </h1>
            <p className="text-blue-600 text-[10px] md:text-xs font-black mt-3 tracking-[0.12em] uppercase text-center bg-blue-50 inline-block px-3 py-1.5 rounded-full">
              Contrato de Intermediacao Tecnologica
            </p>
          </div>

          <div className="space-y-5 text-slate-600 leading-relaxed font-medium text-justify">
            <div className="bg-gradient-to-br from-slate-900 to-slate-800 p-5 md:p-6 rounded-[1.5rem] md:rounded-[2rem] border-2 border-blue-500/30 text-white shadow-2xl relative overflow-hidden group">
              <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:scale-110 transition-transform">
                <ShieldCheck size={110} />
              </div>
              <h2 className="text-lg md:text-xl font-black italic uppercase tracking-tight mb-3 flex items-center gap-2 text-blue-400">
                <Zap size={18} className="fill-blue-400" /> Seguranca Tecnologica e PIN
              </h2>
              <p className="text-xs md:text-sm font-bold leading-relaxed mb-3 opacity-90">
                Para sua privacidade, nao coletamos nem armazenamos documentos sensiveis em nossos servidores.
              </p>
              <p className="text-[11px] md:text-xs font-medium opacity-75 italic">
                O app utiliza identidade digital por PIN, reputacao e rastreamento em tempo real durante cada operacao.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="bg-white p-5 md:p-6 rounded-[1.25rem] md:rounded-[1.5rem] border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                <h3 className="text-slate-900 font-black uppercase tracking-tight mb-3 italic flex items-center gap-2 text-sm">
                  <ThumbsUp size={18} className="text-green-600" /> Vantagens para voce
                </h3>
                <ul className="space-y-2.5 text-[11px] md:text-xs font-bold text-slate-500">
                  <li className="flex items-start gap-2"><div className="w-1.5 h-1.5 rounded-full bg-green-500 mt-1.5 shrink-0" />Privacidade reforcada e menos exposicao de dados.</li>
                  <li className="flex items-start gap-2"><div className="w-1.5 h-1.5 rounded-full bg-green-500 mt-1.5 shrink-0" />Processo mais simples para cliente e motorista.</li>
                  <li className="flex items-start gap-2"><div className="w-1.5 h-1.5 rounded-full bg-green-500 mt-1.5 shrink-0" />Reputacao baseada no historico real de entregas.</li>
                </ul>
              </div>

              <div className="bg-red-50/30 p-5 md:p-6 rounded-[1.25rem] md:rounded-[1.5rem] border border-red-100 shadow-sm">
                <h3 className="text-red-900 font-black uppercase tracking-tight mb-3 italic flex items-center gap-2 text-sm">
                  <AlertCircle size={18} className="text-red-600" /> Seu compromisso
                </h3>
                <ul className="space-y-2.5 text-[11px] md:text-xs font-bold text-red-700/70">
                  <li className="flex items-start gap-2"><div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />Motorista: cumprir as regras legais de transito e transporte vigentes.</li>
                  <li className="flex items-start gap-2"><div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />Cliente: informar corretamente carga, enderecos e condicoes do servico.</li>
                  <li className="flex items-start gap-2"><div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />Ambos: agir de boa-fe e respeitar os termos de uso da plataforma.</li>
                </ul>
              </div>
            </div>

            <div className="p-5 md:p-6 bg-slate-50 rounded-[1.25rem] md:rounded-[1.5rem] border border-slate-200">
              <h3 className="text-slate-900 font-black uppercase tracking-tight mb-3 italic flex items-center gap-2 text-sm">
                <Scale size={18} className="text-blue-600" /> Isencao de responsabilidade
              </h3>
              <p className="text-[11px] md:text-xs font-bold text-slate-500 leading-relaxed">
                A TRAZZ atua como plataforma de intermediacao entre particulares. O uso do servico implica ciencia das regras, limites e responsabilidades descritas nestes termos.
              </p>
            </div>

            <div className="pt-5 text-center">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
                Plataforma de conexao entre cliente e motorista
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
