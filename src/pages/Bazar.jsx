import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShoppingBag, Tag, MapPin, Search, Star, ShieldCheck, ArrowLeft, Package, PlusCircle, Camera, DollarSign, FileText, X, Image } from 'lucide-react';
import { useToast } from '../components/Toast';
import api from '../services/api';

function Bazar() {
  const navigate = useNavigate();
  const toast = useToast();
  const fileInputRef = useRef(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [buyingItemId, setBuyingItemId] = useState(null);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [showBuyModal, setShowBuyModal] = useState(false);

  // Estados para Publicação
  const [showPostModal, setShowPostModal] = useState(false);
  const [postForm, setPostForm] = useState({ title: '', description: '', price: '' });
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    try {
      setLoading(true);
      const { data } = await api.getMarketplaceItems();
      setItems(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Erro ao buscar itens:', error);
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredItems = items.filter(item =>
    item.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (item.description && item.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const openBuyModal = (item) => {
    setBuyingItemId(item.id);
    setShowBuyModal(true);
  };

  const closeBuyModal = () => {
    setBuyingItemId(null);
    setShowBuyModal(false);
    setDeliveryAddress('');
  };

  const handleBuy = async (e) => {
    e.preventDefault();
    if (!deliveryAddress.trim()) {
      toast.error('Informe o endereço de entrega');
      return;
    }
    try {
      toast.info('Processando compra...');
      await api.buyMarketplaceItem(buyingItemId, { deliveryAddress });
      toast.success('Compra realizada com sucesso!');
      closeBuyModal();
      fetchItems();
    } catch (error) {
      console.error('Erro na compra:', error);
      toast.error(error.response?.data?.error || 'Erro ao realizar a compra');
    }
  };

  const handlePhotoSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('A foto deve ter no máximo 5MB');
      return;
    }

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Use fotos JPG, PNG ou WebP');
      return;
    }

    setSelectedPhoto(file);
    const reader = new FileReader();
    reader.onload = (ev) => setPhotoPreview(ev.target.result);
    reader.readAsDataURL(file);
  };

  const removePhoto = () => {
    setSelectedPhoto(null);
    setPhotoPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handlePost = async (e) => {
    e.preventDefault();
    if (!postForm.title.trim() || !postForm.price) {
      toast.error('Preencha título e preço');
      return;
    }
    try {
      setPosting(true);
      await api.createMarketplaceItem({
        title: postForm.title,
        description: postForm.description,
        price: Math.round(parseFloat(postForm.price) * 100),
        photo: selectedPhoto || null,
      });
      toast.success('Anúncio publicado com sucesso! 🎉');
      setShowPostModal(false);
      setPostForm({ title: '', description: '', price: '' });
      removePhoto();
      fetchItems();
    } catch (error) {
      console.error('Erro ao publicar:', error);
      toast.error(error.response?.data?.error || 'Erro ao publicar anúncio');
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* HEADER */}
      <div className="bg-slate-900 pt-10 pb-8 px-5 rounded-b-[2rem] shadow-xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0">
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-indigo-500/20 rounded-full blur-3xl"></div>
          <div className="absolute top-20 -left-10 w-32 h-32 bg-purple-500/20 rounded-full blur-2xl"></div>
          <div className="absolute bottom-0 right-20 w-24 h-24 bg-pink-500/15 rounded-full blur-2xl"></div>
        </div>

        <div className="relative z-10">
          <div className="flex items-center justify-between mb-6">
            <button
              onClick={() => navigate(-1)}
              className="w-10 h-10 bg-white/10 backdrop-blur flex items-center justify-center rounded-2xl text-white hover:bg-white/20 transition"
            >
              <ArrowLeft size={20} />
            </button>
            <button
              onClick={() => setShowPostModal(true)}
              className="flex items-center gap-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white px-4 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/50 active:scale-95 transition-all"
            >
              <PlusCircle size={16} />
              Anunciar
            </button>
          </div>

          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-gradient-to-br from-indigo-400 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
              <ShoppingBag className="text-white" size={24} />
            </div>
            <div>
              <h1 className="text-2xl font-black text-white italic tracking-tighter uppercase">Bazar Trazz</h1>
            </div>
          </div>
          <p className="text-slate-300 text-xs font-medium leading-relaxed max-w-[280px]">
            O desapego que paga o frete! Compre itens usados com frete barato aproveitando as rotas ativas.
          </p>
        </div>
      </div>

      <div className="px-5 mt-6 relative z-10">
        {/* BARRA DE PESQUISA */}
        <div className="bg-white p-2 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-3 mb-6 focus-within:ring-2 focus-within:ring-indigo-100 transition-all">
          <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center">
            <Search size={18} className="text-slate-400" />
          </div>
          <input
            type="text"
            placeholder="O que você está buscando?"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 bg-transparent border-none outline-none text-slate-700 text-sm font-bold placeholder:text-slate-300"
          />
        </div>

        {/* LISTAGEM */}
        {loading ? (
          <div className="flex flex-col gap-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-white rounded-3xl p-4 flex gap-4 animate-pulse">
                <div className="w-24 h-24 bg-slate-200 rounded-2xl"></div>
                <div className="flex-1 space-y-3 py-2">
                  <div className="h-4 bg-slate-200 rounded w-3/4"></div>
                  <div className="h-3 bg-slate-200 rounded w-1/2"></div>
                  <div className="h-6 bg-slate-200 rounded w-1/3 mt-2"></div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="bg-white rounded-[2rem] p-10 text-center border border-dashed border-slate-200 shadow-sm mt-8">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Package size={32} className="text-slate-300" />
            </div>
            <h3 className="text-lg font-black text-slate-800 uppercase italic mb-2">Nada por aqui</h3>
            <p className="text-xs font-medium text-slate-400 leading-relaxed max-w-[200px] mx-auto mb-4">
              {searchTerm ? 'Nenhum item encontrado para a sua busca.' : 'O bazar está vazio no momento. Seja o primeiro a anunciar!'}
            </p>
            <button
              onClick={() => setShowPostModal(true)}
              className="inline-flex items-center gap-2 bg-indigo-600 text-white px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-wider shadow-lg shadow-indigo-600/30 hover:bg-indigo-700 active:scale-95 transition-all"
            >
              <PlusCircle size={16} />
              Publicar Primeiro Anúncio
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredItems.map(item => (
              <div key={item.id} className="bg-white rounded-3xl overflow-hidden shadow-sm border border-slate-100 transition-all hover:shadow-md">
                <div className="flex">
                  <div className="w-32 h-auto relative shrink-0">
                    {item.photoUrl ? (
                      <img src={item.photoUrl} alt={item.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-indigo-50 to-purple-50 flex items-center justify-center border-r border-slate-50 min-h-[120px]">
                        <ShoppingBag size={24} className="text-indigo-200" />
                      </div>
                    )}
                    <div className="absolute top-2 left-2 bg-white/90 backdrop-blur px-2 py-1 rounded-lg flex items-center gap-1 shadow-sm">
                      <Star size={10} className="text-yellow-400 fill-yellow-400" />
                      <span className="text-[9px] font-black text-slate-700">{item.seller?.avgRating?.toFixed(1) || 'Novo'}</span>
                    </div>
                  </div>

                  <div className="flex-1 p-4 flex flex-col justify-between">
                    <div>
                      <h3 className="font-black text-slate-800 text-sm mb-1 leading-tight">{item.title}</h3>
                      {item.description && (
                        <p className="text-[10px] text-slate-400 line-clamp-2 leading-relaxed mb-2">{item.description}</p>
                      )}
                      {item.freight && (
                        <div className="flex items-center gap-1.5 mt-2 bg-slate-50 p-1.5 rounded-lg border border-slate-100">
                          <MapPin size={10} className="text-indigo-400 shrink-0" />
                          <p className="text-[9px] font-bold text-slate-500 truncate">
                            Rota: {item.freight.fromAddress?.split(',')[0]} → {item.freight.toAddress?.split(',')[0]}
                          </p>
                        </div>
                      )}
                    </div>
                    <div className="mt-3 flex items-end justify-between">
                      <div>
                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">Valor</p>
                        <p className="text-lg font-black text-indigo-600 italic tracking-tighter">
                          R$ {(item.price / 100).toFixed(2)}
                        </p>
                      </div>
                      <button
                        onClick={() => openBuyModal(item)}
                        className="bg-slate-900 text-white w-10 h-10 rounded-xl flex items-center justify-center hover:bg-slate-800 active:scale-95 transition-all shadow-md shadow-slate-900/20"
                      >
                        <Tag size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MODAL DE COMPRA */}
      {showBuyModal && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={closeBuyModal}></div>
          <div className="bg-white w-full max-w-md rounded-[2.5rem] p-6 relative z-10 animate-slide-up">
            <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto mb-6"></div>
            <div className="flex items-center gap-4 mb-6 pb-6 border-b border-slate-100">
              <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center shrink-0">
                <ShieldCheck size={24} className="text-indigo-600" />
              </div>
              <div>
                <h2 className="text-lg font-black text-slate-800 uppercase italic">Confirmar Compra</h2>
                <p className="text-xs text-slate-400 font-medium">O motorista deixará o item na sua casa.</p>
              </div>
            </div>
            <form onSubmit={handleBuy} className="space-y-4">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Endereço de Entrega</label>
                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2"><MapPin size={16} className="text-indigo-400" /></div>
                  <input type="text" required value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} placeholder="Rua, Número, Bairro, Cidade" className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-12 pr-4 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 transition-all" />
                </div>
              </div>
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 space-y-2 mt-4">
                <div className="flex justify-between text-xs font-bold text-slate-500">
                  <span>Valor do Item</span>
                  <span>R$ {((items.find(i => i.id === buyingItemId)?.price || 0) / 100).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-xs font-bold text-slate-500">
                  <span>Taxa do Motorista (Desvio)</span>
                  <span>R$ 30,00</span>
                </div>
                <div className="h-px bg-slate-200 w-full my-2"></div>
                <div className="flex justify-between items-center">
                  <span className="text-xs font-black uppercase tracking-widest text-slate-800">Total Pago</span>
                  <span className="text-lg font-black text-indigo-600 italic">R$ {(((items.find(i => i.id === buyingItemId)?.price || 0) / 100) + 30).toFixed(2)}</span>
                </div>
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={closeBuyModal} className="flex-1 py-4 text-sm font-black text-slate-400 bg-slate-50 hover:bg-slate-100 rounded-2xl uppercase tracking-widest transition-all">Cancelar</button>
                <button type="submit" className="flex-1 py-4 text-sm font-black text-white bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-600/30 rounded-2xl uppercase tracking-widest transition-all active:scale-95">Pagar Agora</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DE PUBLICAÇÃO */}
      {showPostModal && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowPostModal(false)}></div>
          <div className="bg-white w-full max-w-md rounded-[2.5rem] p-6 relative z-10 animate-slide-up max-h-[90vh] overflow-y-auto">
            <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto mb-6"></div>

            <div className="flex items-center justify-between mb-6 pb-6 border-b border-slate-100">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-gradient-to-br from-pink-100 to-purple-100 rounded-2xl flex items-center justify-center shrink-0">
                  <ShoppingBag size={24} className="text-purple-600" />
                </div>
                <div>
                  <h2 className="text-lg font-black text-slate-800 uppercase italic">Anunciar</h2>
                  <p className="text-xs text-slate-400 font-medium">Venda algo que não usa mais!</p>
                </div>
              </div>
              <button onClick={() => { setShowPostModal(false); removePhoto(); }} className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center hover:bg-slate-100 transition">
                <X size={18} className="text-slate-400" />
              </button>
            </div>

            <form onSubmit={handlePost} className="space-y-4">
              {/* FOTO - Upload real */}
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Foto do Item</label>
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />

                {photoPreview ? (
                  <div className="relative rounded-2xl overflow-hidden border-2 border-purple-200 shadow-md">
                    <img src={photoPreview} alt="Preview" className="w-full h-48 object-cover" />
                    <button
                      type="button"
                      onClick={removePhoto}
                      className="absolute top-3 right-3 w-8 h-8 bg-red-500 text-white rounded-full flex items-center justify-center shadow-lg hover:bg-red-600 active:scale-90 transition-all"
                    >
                      <X size={14} />
                    </button>
                    <div className="absolute bottom-3 left-3 bg-green-500 text-white px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shadow-lg">
                      ✓ Foto pronta
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full h-36 border-2 border-dashed border-purple-200 rounded-2xl flex flex-col items-center justify-center gap-3 bg-purple-50/50 hover:bg-purple-50 hover:border-purple-300 transition-all group"
                  >
                    <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center shadow-sm group-hover:shadow-md transition-all">
                      <Camera size={24} className="text-purple-400" />
                    </div>
                    <div className="text-center">
                      <p className="text-xs font-black text-purple-600 uppercase tracking-wider">Toque para tirar foto</p>
                      <p className="text-[10px] text-slate-400 font-medium mt-1">JPG, PNG ou WebP • máx 5MB</p>
                    </div>
                  </button>
                )}
              </div>

              {/* NOME */}
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Nome do Item</label>
                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2"><FileText size={16} className="text-purple-400" /></div>
                  <input type="text" required value={postForm.title} onChange={(e) => setPostForm(prev => ({ ...prev, title: e.target.value }))} placeholder="Ex: Sofá Retrátil, Mesa de Jantar..." className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-12 pr-4 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-purple-100 focus:border-purple-400 transition-all" />
                </div>
              </div>

              {/* DESCRIÇÃO */}
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Descrição</label>
                <textarea value={postForm.description} onChange={(e) => setPostForm(prev => ({ ...prev, description: e.target.value }))} placeholder="Conte mais sobre o item..." rows={3} className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 px-4 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-purple-100 focus:border-purple-400 transition-all resize-none" />
              </div>

              {/* PREÇO */}
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Preço (R$)</label>
                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2"><DollarSign size={16} className="text-green-500" /></div>
                  <input type="number" required step="0.01" min="1" value={postForm.price} onChange={(e) => setPostForm(prev => ({ ...prev, price: e.target.value }))} placeholder="150.00" className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-12 pr-4 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-purple-100 focus:border-purple-400 transition-all" />
                </div>
              </div>

              <div className="bg-purple-50 rounded-2xl p-4 border border-purple-100 mt-2">
                <p className="text-[10px] font-bold text-purple-600 leading-relaxed">
                  💡 O motorista que já estiver na rota ganha R$ 30 extra para desviar e entregar o seu item. O comprador paga o valor + a taxa de desvio.
                </p>
              </div>

              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => { setShowPostModal(false); removePhoto(); }} className="flex-1 py-4 text-sm font-black text-slate-400 bg-slate-50 hover:bg-slate-100 rounded-2xl uppercase tracking-widest transition-all">Cancelar</button>
                <button type="submit" disabled={posting} className="flex-1 py-4 text-sm font-black text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 shadow-lg shadow-purple-600/30 rounded-2xl uppercase tracking-widest transition-all active:scale-95 disabled:opacity-50">
                  {posting ? 'Enviando...' : 'Publicar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Bazar;
