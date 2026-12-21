import { useNavigate } from 'react-router-dom';
import { ShieldCheck, ArrowLeft, Lock, User, Eye, Trash2 } from 'lucide-react';

export default function Privacidade() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-12">
      <div className="max-w-4xl mx-auto">
        <button 
          onClick={() => navigate(-1)} 
          className="flex items-center gap-2 text-slate-500 hover:text-blue-600 transition-colors mb-8 font-black uppercase tracking-widest text-xs"
        >
          <ArrowLeft size={16} /> Voltar
        </button>

        <div className="bg-white rounded-[3rem] p-10 md:p-16 shadow-premium border border-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/5 rounded-full blur-3xl -mr-32 -mt-32"></div>
          
          <div className="text-center mb-12">
            <div className="w-20 h-20 bg-blue-600 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-blue-500/20 rotate-3">
              <Lock size={40} className="text-white" />
            </div>
            <h1 className="text-5xl font-black italic uppercase tracking-tighter text-slate-900 leading-none">Política de Privacidade</h1>
            <p className="text-blue-600 text-sm font-black mt-4 tracking-[0.2em] uppercase text-center bg-blue-50 inline-block px-4 py-2 rounded-full">Compromisso com a Segurança dos Seus Dados</p>
          </div>

          <div className="space-y-8 text-slate-600 leading-relaxed font-medium text-justify">
            
            {/* 1. INTRODUÇÃO */}
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-8 rounded-[2.5rem] border-2 border-blue-200 text-slate-800 shadow-lg relative overflow-hidden group">
              <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:scale-110 transition-transform">
                <ShieldCheck size={120} className="text-blue-600" />
              </div>
              <h2 className="text-2xl font-black italic uppercase tracking-tight mb-4 flex items-center gap-3 text-blue-600">
                <ShieldCheck size={24} className="fill-blue-600" /> Compromisso com a Sua Privacidade
              </h2>
              <p className="text-sm font-bold leading-relaxed mb-4 opacity-90">
                A TRAZZ respeita a sua privacidade e se compromete a proteger os seus dados pessoais. Esta Política de Privacidade explica como coletamos, usamos e compartilhamos os seus dados.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {/* 2. DADOS QUE COLETAMOS */}
              <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                <h3 className="text-slate-900 font-black uppercase tracking-tight mb-4 italic flex items-center gap-2 text-sm">
                  <User size={18} className="text-blue-600" /> Dados que Coletamos
                </h3>
                <ul className="space-y-3 text-xs font-bold text-slate-500">
                  <li className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                    Dados de cadastro: Nome, e-mail, telefone, CPF (para verificação), foto de perfil.
                  </li>
                  <li className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                    Dados do veículo (Motoristas): Modelo, placa, ano, seguro.
                  </li>
                  <li className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                    Dados de localização: Para rastreamento em tempo real durante o frete.
                  </li>
                  <li className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                    Dados de fretes: Origem, destino, tipo de carga, valor, etc.
                  </li>
                </ul>
              </div>

              {/* 3. COMO USAMOS OS DADOS */}
              <div className="bg-green-50/30 p-8 rounded-[2rem] border border-green-100 shadow-sm">
                <h3 className="text-green-900 font-black uppercase tracking-tight mb-4 italic flex items-center gap-2 text-sm">
                  <Eye size={18} className="text-green-600" /> Como Usamos os Seus Dados
                </h3>
                <ul className="space-y-3 text-xs font-bold text-green-700/70">
                  <li className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-500 mt-1.5 shrink-0" />
                    Para conectar Cliente e Motorista.
                  </li>
                  <li className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-500 mt-1.5 shrink-0" />
                    Para processar pagamentos via Mercado Pago.
                  </li>
                  <li className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-500 mt-1.5 shrink-0" />
                    Para enviar notificações importantes.
                  </li>
                  <li className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-500 mt-1.5 shrink-0" />
                    Para melhorar a plataforma TRAZZ.
                  </li>
                </ul>
              </div>
            </div>

            {/* 4. COMPARTILHAMENTO DE DADOS */}
            <div className="p-8 bg-slate-50 rounded-[2rem] border border-slate-200">
              <h3 className="text-slate-900 font-black uppercase tracking-tight mb-3 italic flex items-center gap-2 text-sm">
                <ShieldCheck size={18} className="text-blue-600" /> Compartilhamento de Dados
              </h3>
              <p className="text-xs font-bold text-slate-500 leading-relaxed">
                - <b>Entre Cliente e Motorista</b>: Compartilhamos apenas os dados necessários para realizar o frete (nome, telefone, localização durante o frete).<br/>
                - <b>Parceiros de pagamento</b>: Compartilhamos dados com o Mercado Pago para processar pagamentos (TRAZZ não armazena dados de cartão de crédito).<br/>
                - <b>Autoridades legais</b>: Compartilhamos dados se exigido por lei ou ordem judicial.
              </p>
            </div>

            {/* 5. SEUS DIREITOS */}
            <div className="bg-gradient-to-br from-slate-900 to-slate-800 p-8 rounded-[2.5rem] border-2 border-yellow-500/30 text-white shadow-2xl relative overflow-hidden group">
              <h3 className="text-2xl font-black italic uppercase tracking-tight mb-4 flex items-center gap-3 text-yellow-400">
                <Trash2 size={24} className="fill-yellow-400" /> Seus Direitos
              </h3>
              <ul className="space-y-3 text-xs font-bold text-slate-300">
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-yellow-400 mt-1.5 shrink-0" />
                  Acessar os seus dados pessoais.
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-yellow-400 mt-1.5 shrink-0" />
                  Corrigir dados incorretos.
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-yellow-400 mt-1.5 shrink-0" />
                  Excluir a sua conta e dados pessoais.
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-yellow-400 mt-1.5 shrink-0" />
                  Para exercer esses direitos, entre em contato conosco via e-mail: <b className="text-yellow-400">privacidade@trazz.com.br</b>.
                </li>
              </ul>
            </div>

            <div className="pt-8 text-center">
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">
                Última atualização: 19/05/2026
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
