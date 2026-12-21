import { Shield, CheckCircle2, MessageSquare, Star, AlertTriangle, Lock, Banknote } from 'lucide-react';

/**
 * Componente de Segurança, Pagamento e Confiança
 * 
 * A TRAZZ NÃO processa pagamentos nem retém dinheiro.
 * O pagamento é feito entre cliente e motorista (PIX, dinheiro).
 * A plataforma cobra comissão do motorista separadamente.
 * Segurança: PINs + GPS + Fotos + Rating + Confirmação Mútua.
 */
export default function SecurityBadge({ freight, isOwner }) {
  // Cálculo baseado nas taxas oficiais: 10% taxa cliente e 10% comissão motorista
  // driverAmount = valor do lance original do motorista
  const bidAmount = freight?.delivery ? 
    Math.round((freight.price || 0) / 1.10) : null; 

  const platformFeeFromDriver = bidAmount ? Math.ceil(bidAmount * 0.10) : 0;
  const driverReceives = bidAmount ? bidAmount - platformFeeFromDriver : 0;

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
      {/* HEADER */}
      <div className="bg-gradient-to-r from-green-600 to-emerald-600 text-white p-6">
        <div className="flex items-center gap-3">
          <Shield size={24} />
          <div>
            <h3 className="font-black text-sm uppercase tracking-widest">Pagamento Local</h3>
            <p className="text-green-200 text-[9px] font-bold mt-0.5">Pagamento entre as partes · Sem taxas ocultas</p>
          </div>
        </div>
      </div>

      <div className="p-6 space-y-4">
        {/* VALOR ACORDADO */}
        {freight?.price && (
          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100">
            <div className="flex items-center justify-between mb-4">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Valor acordado</span>
              <span className="text-2xl font-black text-slate-900">R$ {(freight.price / 100).toFixed(2)}</span>
            </div>
            
            {/* Breakdown para o motorista (ele vê quanto recebe vs comissão) */}
            {!isOwner && bidAmount && (
              <div className="space-y-2 pt-3 border-t border-slate-200">
                <div className="flex justify-between">
                  <span className="text-[10px] font-bold text-slate-400">Você recebe</span>
                  <span className="text-sm font-black text-green-600">R$ {(driverReceives / 100).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[10px] font-bold text-slate-400">Taxa de serviço TRAZZ</span>
                  <span className="text-sm font-black text-slate-400">R$ {(platformFeeFromDriver / 100).toFixed(2)}</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* COMO PAGAR */}
        <div className="bg-blue-50 rounded-2xl p-5 border border-blue-100">
          <h4 className="text-xs font-black text-blue-700 uppercase tracking-widest mb-3 flex items-center gap-2">
            <Banknote size={14} /> Como funciona
          </h4>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-[10px] font-black flex-shrink-0 mt-0.5">1</div>
              <p className="text-xs text-slate-600 font-bold">
                {isOwner ? 'Pague diretamente ao motorista via PIX ou dinheiro na entrega' : 'O cliente paga diretamente a você via PIX ou dinheiro'}
              </p>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-[10px] font-black flex-shrink-0 mt-0.5">2</div>
              <p className="text-xs text-slate-600 font-bold">
                {isOwner ? 'Confirme o código PIN antes de entregar a carga' : 'Peça os códigos PIN ao cliente em cada etapa'}
              </p>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-[10px] font-black flex-shrink-0 mt-0.5">3</div>
              <p className="text-xs text-slate-600 font-bold">Avalie o serviço ao final — sua nota conta</p>
            </div>
          </div>
        </div>

        {/* PROTEÇÕES */}
        <div>
          <h4 className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3">🛡️ Suas proteções</h4>
          <div className="grid grid-cols-2 gap-2">
            {[
              { icon: <Lock size={14} className="text-blue-500" />, text: 'Códigos PIN' },
              { icon: <Shield size={14} className="text-green-500" />, text: 'GPS ao vivo' },
              { icon: <MessageSquare size={14} className="text-purple-500" />, text: 'Chat registrado' },
              { icon: <Star size={14} className="text-yellow-500" />, text: 'Avaliações reais' },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-2 p-3 bg-slate-50 rounded-xl border border-slate-100">
                {item.icon}
                <p className="text-[10px] font-black text-slate-600">{item.text}</p>
              </div>
            ))}
          </div>
        </div>

        {/* DICA */}
        <div className="bg-amber-50 rounded-2xl p-4 border border-amber-100">
          <div className="flex items-start gap-2">
            <AlertTriangle size={14} className="text-amber-600 mt-0.5 flex-shrink-0" />
            <p className="text-[10px] text-amber-600 font-bold">
              {isOwner 
                ? 'Só entregue os códigos PIN após confirmar o pagamento. Tire fotos da carga como garantia.'
                : 'Só libere a carga após receber o pagamento. Os PINs garantem que a carga foi coletada e entregue corretamente.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
