import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Send, Loader2, Truck, Package, MessageSquare, UserCircle } from 'lucide-react';
import { MessageService, FreightService, AuthService } from '../services/api';

export default function Chat() {
  const { freightId } = useParams();
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [freight, setFreight] = useState(null);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const currentUser = AuthService.getUser();

  const loadMessages = useCallback(async () => {
    try {
      const data = await MessageService.listMessages(freightId);
      setMessages(Array.isArray(data) ? data : data.messages || []);
    } catch {
      // silently fail on polling
    }
  }, [freightId]);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [freightData] = await Promise.all([
        FreightService.getById(freightId),
      ]);
      setFreight(freightData);
      await loadMessages();
    } catch {
      setError('Não foi possível carregar o chat');
    } finally {
      setLoading(false);
    }
  }, [freightId, loadMessages]);

  useEffect(() => {
    if (!AuthService.isLoggedIn()) {
      navigate('/login');
      return;
    }
    loadData();
    const interval = setInterval(loadMessages, 5000);
    return () => clearInterval(interval);
  }, [freightId, navigate, loadData, loadMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const isDriver = currentUser?.id === freight?.delivery?.driverId;

  const quickReplies = isDriver 
    ? ["Já estou a caminho! 🚚", "Cheguei no local! ✅", "Carga carregada.", "Estou no trânsito.", "Onde posso estacionar?"]
    : ["Pode subir.", "Estou descendo.", "Onde você está?", "Cuidado com o item frágil! 📦", "Ok, combinado."];

  const handleQuickReply = async (reply) => {
    try {
      setSending(true);
      await MessageService.sendMessage(freightId, reply);
      await loadMessages();
    } catch {
      setError('Erro ao enviar resposta rápida');
    } finally {
      setSending(false);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      setSending(true);
      await MessageService.sendMessage(freightId, text.trim());
      setText('');
      await loadMessages();
      inputRef.current?.focus();
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao enviar mensagem');
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc]">
        <div className="text-center">
          <Loader2 className="text-blue-600 animate-spin mx-auto mb-4" size={40} />
          <p className="text-slate-400 font-bold">Carregando chat...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col page-fade">
      {/* HEADER */}
      <div className="bg-[#0F172A] text-white px-4 py-3 flex items-center gap-3 sticky top-[73px] z-40">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-white/10 rounded-full transition-all">
          <ArrowLeft size={18} />
        </button>
        <div className="flex-1 flex items-center gap-3">
          {(() => {
            const isOwner = freight?.ownerId === currentUser?.id;
            const otherPerson = isOwner ? freight?.delivery?.driver : freight?.owner;
            return (
              <>
                {otherPerson?.photoUrl ? (
                  <img 
                    src={otherPerson.photoUrl} 
                    alt={otherPerson.name} 
                    className="w-10 h-10 rounded-full object-cover border-2 border-white/20"
                  />
                ) : (
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center border-2 border-white/20">
                    <UserCircle size={18} className="text-white" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <h1 className="text-sm font-black tracking-tight truncate">
                    {otherPerson?.name || (isOwner ? 'Motorista' : 'Cliente')}
                  </h1>
                  <p className="text-[9px] font-bold text-blue-400 uppercase tracking-widest mt-0.5">
                    {freight?.itemType || 'Frete'} • {freight?.status === 'aberto' ? 'Negociação' : freight?.status === 'em_transito' ? 'Em trânsito' : freight?.status}
                  </p>
                </div>
              </>
            );
          })()}
        </div>
        {freight && (
          <button
            onClick={() => navigate(`/frete/${freightId}`)}
            className="bg-white/10 px-3 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-white/20 transition-all"
          >
            Ver Frete
          </button>
        )}
      </div>

      {/* FREIGHT INFO BAR */}
      {freight && (
        <div className="bg-white border-b border-slate-100 px-4 py-2.5">
          <div className="max-w-md mx-auto flex items-center justify-between text-[10px]">
            <div className="flex items-center gap-2 min-w-0">
              <Package size={12} className="text-blue-500 flex-shrink-0" />
              <span className="font-bold text-slate-700 truncate">{freight.fromAddress?.split(',')[0]}</span>
              <span className="text-slate-300 flex-shrink-0">→</span>
              <span className="font-bold text-slate-700 truncate">{freight.toAddress?.split(',')[0]}</span>
            </div>
            <span className="font-black text-blue-600 flex-shrink-0 ml-2">R$ {(freight.price / 100).toFixed(2)}</span>
          </div>
        </div>
      )}

      {/* MESSAGES AREA */}
      <div className="flex-1 overflow-y-auto px-4 py-4 max-w-md mx-auto w-full">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl mb-3 font-bold text-center text-[10px]">
            {error}
          </div>
        )}

        {messages.length === 0 ? (
          <div className="text-center py-16">
            <MessageSquare size={36} className="text-slate-200 mx-auto mb-3" />
            <h3 className="text-lg font-black text-slate-300 italic uppercase">Nenhuma mensagem</h3>
            <p className="text-slate-400 text-[10px] mt-1">Inicie a conversa</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {messages.map((msg, i) => {
              const isMine = msg.senderId === currentUser?.id;
              return (
                <div key={msg.id || i} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] p-3 rounded-2xl shadow-sm ${
                    isMine
                      ? 'bg-blue-600 text-white rounded-br-md'
                      : 'bg-white text-slate-800 border border-slate-100 rounded-bl-md'
                  }`}>
                    {!isMine && msg.sender?.name && (
                      <p className={`text-[8px] font-black uppercase tracking-widest mb-0.5 ${isMine ? 'text-blue-200' : 'text-blue-500'}`}>
                        {msg.sender.name}
                      </p>
                    )}
                    <p className="text-sm font-medium leading-relaxed">{msg.text}</p>
                    <p className={`text-[8px] mt-0.5 ${isMine ? 'text-blue-200' : 'text-slate-400'}`}>
                      {new Date(msg.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* QUICK REPLIES */}
      <div className="bg-white px-4 py-2 flex gap-1.5 overflow-x-auto no-scrollbar border-t border-slate-100">
        {quickReplies.map((reply, i) => (
          <button
            key={i}
            onClick={() => handleQuickReply(reply)}
            disabled={sending}
            className="whitespace-nowrap bg-slate-100 hover:bg-blue-50 hover:text-blue-600 text-slate-600 px-3 py-1.5 rounded-full text-[8px] font-black uppercase tracking-widest transition-all active:scale-95 disabled:opacity-50"
          >
            {reply}
          </button>
        ))}
      </div>

      {/* INPUT BAR */}
      <div className="bg-white border-t border-slate-100 px-4 py-3 sticky bottom-0">
        <form onSubmit={handleSend} className="max-w-md mx-auto flex gap-2.5">
          <input
            ref={inputRef}
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Digite sua mensagem..."
            className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 transition-all"
            disabled={sending}
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            className="bg-blue-600 text-white px-4 py-2.5 rounded-xl font-black hover:bg-blue-700 transition-all active:scale-95 disabled:opacity-50 flex items-center gap-1.5"
          >
            {sending ? <Loader2 className="animate-spin" size={14} /> : <Send size={14} />}
          </button>
        </form>
      </div>
    </div>
  );
}

