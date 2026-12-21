import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Star, ArrowLeft, Send, Loader2, CheckCircle, Truck, Package, ThumbsUp } from 'lucide-react';
import { RatingService, FreightService, AuthService, ProfileService } from '../services/api';

const TAGS_OPTIONS = [
  'Pontual', 'Boa comunicacao', 'Cuidadoso', 'Simpatico',
  'Rapido', 'Prestativo', 'Seguro', 'Recomendo',
];

export default function Avaliar() {
  const { freightId } = useParams();
  const navigate = useNavigate();
  const [freight, setFreight] = useState(null);
  const [score, setScore] = useState(0);
  const [hoverScore, setHoverScore] = useState(0);
  const [comment, setComment] = useState('');
  const [tags, setTags] = useState([]);
  const [saveAsFavorite, setSaveAsFavorite] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const currentUser = AuthService.getUser();

  const loadFreight = useCallback(async () => {
    try {
      setLoading(true);
      const data = await FreightService.getById(freightId);
      setFreight(data);
    } catch {
      setError('Frete nao encontrado');
    } finally {
      setLoading(false);
    }
  }, [freightId]);

  useEffect(() => {
    if (!AuthService.isLoggedIn()) {
      navigate('/login');
      return;
    }
    loadFreight();
  }, [freightId, navigate, loadFreight]);

  const toggleTag = (tag) => {
    setTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]);
  };

  const handleSubmit = async () => {
    if (score === 0) {
      setError('Selecione uma nota de 1 a 5 estrelas');
      return;
    }

    const isDriver = currentUser?.isDriver;
    const toUserId = isDriver ? freight.clientId : freight.delivery?.driverId;

    if (!toUserId) {
      setError('Nao foi possivel identificar o usuario para avaliar');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      await RatingService.create({
        freightId,
        toUserId,
        score,
        tags,
        comment: comment.trim() || undefined,
      });

      // Salva como favorito se selecionado e nota alta
      if (!isDriver && saveAsFavorite && score >= 4) {
        await ProfileService.addFavorite(toUserId, comment.trim() || 'Motorista excelente');
      }

      setDone(true);
    } catch (err) {
      const msg = err.response?.data?.error || 'Erro ao enviar avaliacao';
      if (msg.includes('already') || msg.includes('ja')) {
        setError('Voce ja avaliou este frete.');
      } else {
        setError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc]">
        <Loader2 className="text-blue-600 animate-spin" size={40} />
      </div>
    );
  }

  if (done) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] page-fade">
        <div className="text-center bg-white p-12 rounded-[3rem] shadow-2xl max-w-md mx-4">
          <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle size={40} className="text-green-500" />
          </div>
          <h2 className="text-3xl font-black italic uppercase tracking-tighter mb-2">Avaliacao Enviada!</h2>
          <p className="text-slate-400 mb-2">Obrigado pelo feedback</p>
          <div className="flex justify-center gap-1 my-4">
            {[1,2,3,4,5].map(s => (
              <Star key={s} size={28} className={s <= score ? 'text-yellow-500' : 'text-slate-200'} fill={s <= score ? 'currentColor' : 'none'} />
            ))}
          </div>
          <button
            onClick={() => navigate('/dashboard')}
            className="bg-blue-600 text-white px-10 py-4 rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-blue-700 transition-all mt-4 active:scale-95"
          >
            Voltar ao Painel
          </button>
        </div>
      </div>
    );
  }

  const isDriver = currentUser?.isDriver;
  const targetName = isDriver ? freight?.client?.name : freight?.delivery?.driver?.name;

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-20 page-fade">
      {/* HEADER */}
      <div className="bg-[#0F172A] text-white pt-12 sm:pt-16 pb-20 sm:pb-24 px-4 sm:px-6 rounded-b-[2rem] sm:rounded-b-[3rem] shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-yellow-500/10 rounded-full blur-3xl -mr-32 -mt-32"></div>
        <div className="max-w-2xl mx-auto relative">
          <button onClick={() => navigate(-1)} className="text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-white transition-colors mb-6 flex items-center gap-1">
            <ArrowLeft size={14} /> Voltar
          </button>
          <h1 className="text-2xl sm:text-4xl font-black italic tracking-tighter uppercase">
            Avaliar {isDriver ? 'Cliente' : 'Motorista'}
          </h1>
          <p className="text-blue-400 text-xs font-bold mt-2">{freight?.itemType} — R$ {(freight?.price / 100).toFixed(2)}</p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 sm:px-6 -mt-12">
        {/* RATING CARD */}
        <div className="bg-white rounded-[2rem] sm:rounded-[2.5rem] p-6 sm:p-8 shadow-xl border border-slate-100 mb-6">
          {/* Target user */}
          <div className="flex items-center gap-4 mb-8 pb-6 border-b border-slate-100">
            <div className="w-14 h-14 sm:w-16 sm:h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center text-white font-black text-xl sm:text-2xl flex-shrink-0">
              {(targetName || 'U')[0]?.toUpperCase()}
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-black">{targetName || 'Usuario'}</h3>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                {isDriver ? 'Solicitante do frete' : 'Motorista da entrega'}
              </p>
            </div>
          </div>

          {/* Stars */}
          <div className="text-center mb-8">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Como foi a experiencia?</p>
            <div className="flex justify-center gap-2">
              {[1, 2, 3, 4, 5].map(s => (
                <button
                  key={s}
                  onMouseEnter={() => setHoverScore(s)}
                  onMouseLeave={() => setHoverScore(0)}
                  onClick={() => setScore(s)}
                  className="transition-transform hover:scale-125 active:scale-90"
                >
                  <Star
                    size={40}
                    className={`transition-colors ${
                      s <= (hoverScore || score)
                        ? 'text-yellow-500'
                        : 'text-slate-200'
                    }`}
                    fill={s <= (hoverScore || score) ? 'currentColor' : 'none'}
                  />
                </button>
              ))}
            </div>
            <p className="text-lg font-black mt-3 text-slate-700">
              {score === 0 ? '' : score === 1 ? 'Ruim' : score === 2 ? 'Regular' : score === 3 ? 'Bom' : score === 4 ? 'Muito Bom' : 'Excelente!'}
            </p>
          </div>

          {/* Tags */}
          <div className="mb-6">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Destaques (opcional)</p>
            <div className="flex flex-wrap gap-2">
              {TAGS_OPTIONS.map(tag => (
                <button
                  key={tag}
                  onClick={() => toggleTag(tag)}
                  className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all active:scale-95 ${
                    tags.includes(tag)
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-50 text-slate-600 border border-slate-200 hover:border-blue-300'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {/* Comment */}
          <div className="mb-6">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Comentario (opcional)</p>
            <textarea
              value={comment}
              onChange={e => setComment(e.target.value)}
              placeholder="Conte como foi a experiencia..."
              rows={3}
              className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-5 py-4 font-medium outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all resize-none"
            />
          </div>

          {/* Favoritar (Apenas para clientes avaliando com 4-5 estrelas) */}
          {!isDriver && score >= 4 && (
            <div className="mb-6 p-4 bg-yellow-50 border-2 border-yellow-100 rounded-2xl flex items-center gap-3 cursor-pointer active:scale-95 transition-all" onClick={() => setSaveAsFavorite(!saveAsFavorite)}>
              <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${saveAsFavorite ? 'bg-yellow-500 border-yellow-500' : 'bg-white border-yellow-200'}`}>
                {saveAsFavorite && <Star size={14} className="text-white" fill="currentColor" />}
              </div>
              <p className="text-xs font-black text-yellow-700 uppercase tracking-tight">⭐ Salvar como motorista favorito</p>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl font-bold text-sm mb-4 text-center">
              {error}
            </div>
          )}

          {/* Submit */}
          <button
            onClick={handleSubmit}
            disabled={submitting || score === 0}
            className="w-full bg-blue-600 text-white py-4 rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-blue-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2 active:scale-95"
          >
            {submitting ? <Loader2 className="animate-spin" size={18} /> : <><ThumbsUp size={18} /> Enviar Avaliacao</>}
          </button>
        </div>
      </div>
    </div>
  );
}
