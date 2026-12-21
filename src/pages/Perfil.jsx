import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, ShieldCheck, MapPin, Edit3, Save, Loader2, Star, Zap, Award, TrendingUp, LogOut, Camera, MessageCircle, Plus, Trash2, Home, Briefcase, MapPin as MapPinIcon, X, Users, CreditCard, Link2, Unlink } from 'lucide-react';
import { AuthService, ProfileService, PaymentService } from '../services/api';
import { useToast } from '../components/Toast';

export default function Perfil() {
  const navigate = useNavigate();
  const toast = useToast();
  const [profile, setProfile] = useState(null);
  const [growth, setGrowth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editando, setEditando] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', phone: '' });
  const [uploading, setUploading] = useState(false);
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [whatsappNotify, setWhatsappNotify] = useState(false);
  const [savingWhatsapp, setSavingWhatsapp] = useState(false);
  const [hasFixedHelper, setHasFixedHelper] = useState(false);
  const fileInputRef = useRef(null);

  const [favoriteAddresses, setFavoriteAddresses] = useState([]);
  const [showAddAddressModal, setShowAddAddressModal] = useState(false);
  const [newAddress, setNewAddress] = useState({ label: '', address: '', lat: null, lng: null });
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [addingAddress, setAddingAddress] = useState(false);
  const [connectingMp, setConnectingMp] = useState(false);
  const [disconnectingMp, setDisconnectingMp] = useState(false);

  useEffect(() => {
    if (!AuthService.isLoggedIn()) {
      navigate('/login');
      return;
    }
    loadProfile();
    loadFavoriteAddresses();
  }, [navigate]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const mpStatus = params.get('mp');
    if (!mpStatus) return;

    if (mpStatus === 'connected') {
      toast.success('Conta Mercado Pago conectada com sucesso!');
      loadProfile();
    } else if (mpStatus === 'error') {
      const reason = params.get('reason');
      toast.error(`Falha ao conectar Mercado Pago${reason ? `: ${reason}` : ''}`);
    }

    navigate('/perfil', { replace: true });
  }, [navigate, toast]);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const [profileData, growthData] = await Promise.all([
        ProfileService.getMyProfile(),
        ProfileService.getGrowthData().catch(() => null)
      ]);
      setProfile(profileData);
      setGrowth(growthData);
      setEditForm({ name: profileData.name || '', phone: profileData.phone || '' });
      setWhatsappNumber(profileData.whatsappNumber || '');
      setWhatsappNotify(profileData.whatsappNotify || false);
      setHasFixedHelper(profileData.hasFixedHelper || false);
    } catch (err) {
      console.error('Erro ao carregar perfil:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      await ProfileService.updateProfile(editForm);
      setEditando(false);
      toast.success('Perfil atualizado com sucesso!');
      loadProfile();
    } catch (err) {
      toast.error('Erro ao salvar: ' + (err.response?.data?.error || err.message));
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Use JPG, PNG ou WebP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Foto muito grande. Máximo 5MB.');
      return;
    }

    try {
      setUploading(true);
      await ProfileService.uploadProfilePhoto(file);
      toast.success('Foto atualizada! 📸');
      loadProfile();
    } catch (err) {
      toast.error('Erro ao enviar foto: ' + (err.response?.data?.error || err.message));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const loadFavoriteAddresses = async () => {
    try {
      setLoadingAddresses(true);
      const addresses = await ProfileService.listFavoriteAddresses();
      setFavoriteAddresses(addresses);
    } catch (err) {
      console.error('Erro ao carregar endereços favoritos:', err);
    } finally {
      setLoadingAddresses(false);
    }
  };

  const handleAddAddress = async () => {
    if (!newAddress.label || !newAddress.address) {
      toast.error('Preencha o rótulo e o endereço');
      return;
    }
    try {
      setAddingAddress(true);
      const added = await ProfileService.addFavoriteAddress(newAddress);
      setFavoriteAddresses([added, ...favoriteAddresses]);
      setNewAddress({ label: '', address: '', lat: null, lng: null });
      setShowAddAddressModal(false);
      toast.success('Endereço adicionado! 📍');
    } catch (err) {
      toast.error('Erro: ' + (err.response?.data?.error || err.message));
    } finally {
      setAddingAddress(false);
    }
  };

  const handleRemoveAddress = async (id) => {
    try {
      await ProfileService.removeFavoriteAddress(id);
      setFavoriteAddresses(favoriteAddresses.filter(addr => addr.id !== id));
      toast.success('Endereço removido!');
    } catch (err) {
      toast.error('Erro: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleConnectMercadoPago = async () => {
    try {
      setConnectingMp(true);
      const data = await PaymentService.getConnectUrl();
      if (!data?.authUrl) {
        toast.error('NÃ£o foi possÃ­vel gerar o link de conexÃ£o.');
        return;
      }
      window.location.href = data.authUrl;
    } catch (err) {
      toast.error('Erro ao conectar Mercado Pago: ' + (err.response?.data?.error || err.message));
    } finally {
      setConnectingMp(false);
    }
  };

  const handleDisconnectMercadoPago = async () => {
    try {
      setDisconnectingMp(true);
      await PaymentService.disconnectConnectedAccount();
      toast.success('Conta Mercado Pago desconectada.');
      await loadProfile();
    } catch (err) {
      toast.error('Erro ao desconectar: ' + (err.response?.data?.error || err.message));
    } finally {
      setDisconnectingMp(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#f8fafc]">
        <Loader2 className="text-blue-600 animate-spin mb-4" size={48} />
        <p className="font-black text-slate-400 uppercase tracking-[0.3em] text-xs">Carregando perfil...</p>
      </div>
    );
  }

  const level = growth?.status?.level || profile?.level || 1;
  const xp = growth?.status?.xp || profile?.xp || 0;

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-20 page-fade">
      <div className="bg-[#0F172A] text-white pt-14 pb-24 px-5 rounded-b-[2.5rem] shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl -mr-48 -mt-48"></div>
        <div className="max-w-4xl mx-auto relative">
          <div className="flex items-center gap-4">
            <div className="relative group flex flex-col items-center">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handlePhotoUpload}
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
              />
              
              <div className={`relative ${!profile?.photoUrl ? 'animate-pulse' : ''}`}>
                <div className={`w-20 h-20 rounded-full p-[2.5px] ${
                  profile?.photoUrl 
                    ? 'bg-gradient-to-br from-green-400 to-emerald-600' 
                    : 'bg-gradient-to-br from-blue-400 via-purple-500 to-pink-500'
                } shadow-lg cursor-pointer`}
                  onClick={() => !uploading && fileInputRef.current?.click()}
                >
                  <div className="w-full h-full rounded-full overflow-hidden bg-[#0F172A] flex items-center justify-center">
                    {profile?.photoUrl ? (
                      <img src={profile.photoUrl} alt="Foto de perfil" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-slate-700 to-slate-800 flex flex-col items-center justify-center gap-0.5">
                        <Camera size={20} className="text-white/60" />
                        <span className="text-[7px] font-black text-white/40 uppercase tracking-widest">Foto</span>
                      </div>
                    )}
                  </div>
                </div>

                <div 
                  className="absolute inset-[2.5px] rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-all duration-300 flex items-center justify-center cursor-pointer"
                  onClick={() => !uploading && fileInputRef.current?.click()}
                >
                  {uploading ? (
                    <Loader2 size={20} className="text-white animate-spin" />
                  ) : (
                    <Camera size={20} className="text-white" />
                  )}
                </div>

                {profile?.emailVerified && (
                  <div className="absolute top-0 right-0 bg-green-500 text-white p-1 rounded-full shadow-lg border-2 border-[#0F172A] z-10">
                    <ShieldCheck size={8} />
                  </div>
                )}
              </div>

              {!profile?.photoUrl && (
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-1.5 text-[8px] font-black text-blue-400 uppercase tracking-widest hover:text-blue-300 transition-all flex items-center gap-1"
                >
                  <Camera size={8} /> Adicione sua foto
                </button>
              )}
            </div>
            <div>
              <h1 className="text-2xl font-black italic tracking-tighter uppercase leading-none">
                {profile?.name || 'Usuário'}
              </h1>
              <div className="flex items-center gap-1.5 mt-1.5">
                <span className="bg-blue-600/30 text-blue-400 text-[8px] font-black tracking-widest px-1.5 py-0.5 rounded-md uppercase">
                  {profile?.isDriver ? 'Motorista' : 'Cliente'}
                </span>
                <span className="bg-white/10 text-white text-[8px] font-black tracking-widest px-1.5 py-0.5 rounded-md uppercase flex items-center gap-1">
                  <Award size={8} /> Nível {level}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-5 -mt-12">
        <div className="space-y-4">
          
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-blue-50 p-3 rounded-xl border border-blue-100 text-center">
              <p className="text-[7px] uppercase font-black text-blue-400 tracking-widest">Avaliação</p>
              <p className="text-lg font-black text-blue-700 flex items-center justify-center gap-1">
                <Star size={14} fill="currentColor" /> {profile?.avgRating?.toFixed(1) || 'N/A'}
              </p>
            </div>
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-center">
              <p className="text-[7px] uppercase font-black text-slate-400 tracking-widest">Fretes</p>
              <p className="text-lg font-black text-slate-700">{profile?.totalFreights || 0}</p>
            </div>
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-center">
              <p className="text-[7px] uppercase font-black text-slate-400 tracking-widest">Pontos</p>
              <div className="flex items-center justify-center gap-1">
                <p className="text-lg font-black text-slate-700">{xp}</p>
                <Zap size={12} className="text-yellow-500" fill="currentColor" />
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-blue-600 to-indigo-700 text-white rounded-2xl p-4 shadow-lg relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full blur-2xl -mr-12 -mt-12"></div>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[8px] font-black uppercase tracking-[0.2em] text-blue-200 mb-0.5">Nível Atual</p>
                <p className="text-2xl font-black italic tracking-tighter">{level}</p>
              </div>
              <div className="flex-1">
                <div className="w-full h-1.5 bg-white/20 rounded-full overflow-hidden">
                  <div className="h-full bg-white rounded-full transition-all duration-1000" style={{ width: `${(xp % 500) / 5}%` }}></div>
                </div>
                <p className="text-[7px] text-blue-200 font-bold mt-1">{xp % 500}/500 Pontos</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 shadow-lg border border-slate-100">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-base font-black italic tracking-tighter uppercase">Dados Pessoais</h2>
              <button
                onClick={() => editando ? handleSave() : setEditando(true)}
                className="flex items-center gap-1.5 bg-slate-50 hover:bg-blue-600 hover:text-white px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all"
              >
                {editando ? <><Save size={12} /> Salvar</> : <><Edit3 size={12} /> Editar</>}
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Nome Completo</p>
                {editando ? (
                  <input
                    value={editForm.name}
                    onChange={e => setEditForm({...editForm, name: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 font-bold text-slate-700 outline-none focus:ring-4 focus:ring-blue-600/10 focus:border-blue-600 transition-all text-sm"
                  />
                ) : (
                  <p className="text-sm font-bold text-slate-900">{profile?.name}</p>
                )}
              </div>
              <div>
                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-0.5">E-mail</p>
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-bold text-slate-900">{profile?.email}</p>
                  {profile?.emailVerified && (
                    <span className="bg-green-50 text-green-600 text-[7px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-full border border-green-100">Verificado</span>
                  )}
                </div>
              </div>
              <div>
                <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Telefone</p>
                {editando ? (
                  <input
                    value={editForm.phone}
                    onChange={e => setEditForm({...editForm, phone: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 font-bold text-slate-700 outline-none focus:ring-4 focus:ring-blue-600/10 focus:border-blue-600 transition-all text-sm"
                  />
                ) : (
                  <p className="text-sm font-bold text-slate-900">{profile?.phone || 'Não informado'}</p>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 shadow-lg border border-slate-100">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-base font-black italic tracking-tighter uppercase flex items-center gap-1.5">
                <MapPin className="text-blue-600" size={14} /> Endereços Favoritos
              </h2>
              <button
                onClick={() => setShowAddAddressModal(true)}
                className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all"
              >
                <Plus size={12} /> Add
              </button>
            </div>

            {loadingAddresses ? (
              <div className="flex justify-center py-6">
                <Loader2 className="text-blue-600 animate-spin" size={24} />
              </div>
            ) : favoriteAddresses.length === 0 ? (
              <div className="text-center py-6 text-slate-400">
                <MapPinIcon size={32} className="mx-auto mb-2 opacity-30" />
                <p className="text-xs font-bold">Nenhum endereço favorito</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {favoriteAddresses.map((addr) => (
                  <div key={addr.id} className="flex items-start gap-3 p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
                      {addr.label.toLowerCase().includes('casa') ? (
                        <Home size={16} className="text-blue-600" />
                      ) : addr.label.toLowerCase().includes('trabalho') ? (
                        <Briefcase size={16} className="text-blue-600" />
                      ) : (
                        <MapPinIcon size={16} className="text-blue-600" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-black text-slate-900 text-xs">{addr.label}</p>
                      <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-2">{addr.address}</p>
                    </div>
                    <button
                      onClick={() => handleRemoveAddress(addr.id)}
                      className="p-1.5 rounded-lg hover:bg-red-100 text-slate-400 hover:text-red-600 transition-all"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {profile?.achievements?.length > 0 && (
            <div className="bg-[#0F172A] text-white rounded-2xl p-5 shadow-lg">
              <h3 className="text-sm font-black italic tracking-tighter uppercase mb-4 flex items-center gap-1.5">
                <Award className="text-yellow-400" size={14} /> Conquistas
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                {profile.achievements.map((ach, i) => (
                  <div key={i} className="flex items-center gap-2 bg-white/5 p-3.5 rounded-xl border border-white/5">
                    <span className="text-xl">{ach.achievement?.icon || '🏆'}</span>
                    <div>
                      <p className="text-[10px] font-black leading-tight uppercase tracking-tighter">{ach.achievement?.name}</p>
                      <p className="text-[8px] text-slate-500 font-medium leading-tight mt-0.5">{ach.achievement?.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {profile?.isDriver && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl p-5 shadow-lg border border-slate-100">
                <h3 className="text-sm font-black italic tracking-tighter uppercase mb-3 flex items-center gap-1.5">
                  <CreditCard size={14} className="text-blue-600" /> Conta Mercado Pago
                </h3>

                <div className={`rounded-xl border p-3 ${profile?.mpConnected ? 'border-emerald-200 bg-emerald-50' : 'border-amber-200 bg-amber-50'}`}>
                  <p className={`text-[10px] font-black uppercase tracking-widest ${profile?.mpConnected ? 'text-emerald-700' : 'text-amber-700'}`}>
                    {profile?.mpConnected ? 'Conectada' : 'NÃ£o conectada'}
                  </p>
                  <p className="text-[10px] text-slate-600 font-bold mt-1">
                    {profile?.mpConnected
                      ? 'Checkout com split habilitado para seus fretes.'
                      : 'Conecte para receber via PIX/cartÃ£o no checkout do cliente.'}
                  </p>
                  {profile?.mpUserId && (
                    <p className="text-[9px] text-slate-500 font-bold mt-1">Conta MP: {profile.mpUserId}</p>
                  )}
                </div>

                <div className="mt-3">
                  {profile?.mpConnected ? (
                    <button
                      onClick={handleDisconnectMercadoPago}
                      disabled={disconnectingMp}
                      className="w-full bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 font-black text-[10px] uppercase tracking-widest py-2.5 rounded-lg transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
                    >
                      {disconnectingMp ? <Loader2 size={12} className="animate-spin" /> : <Unlink size={12} />}
                      Desconectar Conta MP
                    </button>
                  ) : (
                    <button
                      onClick={handleConnectMercadoPago}
                      disabled={connectingMp}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black text-[10px] uppercase tracking-widest py-2.5 rounded-lg transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
                    >
                      {connectingMp ? <Loader2 size={12} className="animate-spin" /> : <Link2 size={12} />}
                      Conectar Conta MP
                    </button>
                  )}
                </div>
              </div>

              <div className="bg-gradient-to-br from-green-600 to-emerald-700 text-white rounded-2xl p-5 shadow-lg relative overflow-hidden">
                <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full blur-2xl -mr-10 -mt-10"></div>
                <h3 className="text-xs font-black italic tracking-tighter uppercase mb-1 flex items-center gap-1.5 relative">
                  <MessageCircle size={12} /> Notificações WhatsApp
                </h3>
                <p className="text-green-200 text-[8px] mb-3">Receba avisos de novos fretes direto no WhatsApp</p>
                
                <div className="space-y-2.5 relative">
                  <div>
                    <label className="text-[8px] font-black uppercase tracking-[0.2em] text-green-200 mb-1 block">Número do WhatsApp</label>
                    <input
                      type="tel"
                      placeholder="(11) 99999-9999"
                      value={whatsappNumber}
                      onChange={e => setWhatsappNumber(e.target.value)}
                      className="w-full bg-white/10 border border-white/20 rounded-lg py-2 px-3 text-xs font-bold text-white placeholder-white/40 outline-none focus:ring-2 focus:ring-white/20 focus:border-white/40 transition-all"
                    />
                  </div>
                  
                  <div className="flex items-center justify-between bg-white/10 rounded-lg p-2.5 border border-white/10 gap-2.5">
                    <div className="min-w-0">
                      <p className="text-xs font-black leading-tight">Alertas de fretes</p>
                      <p className="text-[7px] text-green-200 leading-tight mt-0.5">Notificado quando cliente publicar</p>
                    </div>
                    <button
                      onClick={() => setWhatsappNotify(!whatsappNotify)}
                      className={`w-10 h-5 rounded-full transition-all duration-300 relative flex-shrink-0 ${
                        whatsappNotify ? 'bg-white' : 'bg-white/20'
                      }`}
                    >
                      <div className={`w-3.5 h-3.5 rounded-full absolute top-0.5 transition-all duration-300 ${
                        whatsappNotify ? 'right-0.5 bg-green-600' : 'left-0.5 bg-white/60'
                      }`}></div>
                    </button>
                  </div>

                  <button
                    onClick={async () => {
                      try {
                        setSavingWhatsapp(true);
                        await ProfileService.updateWhatsApp({ whatsappNumber, whatsappNotify });
                        toast.success(whatsappNotify ? '📱 Notificações WhatsApp ativadas!' : 'Configurações salvas!');
                      } catch (err) {
                        toast.error('Erro: ' + (err.response?.data?.error || err.message));
                      } finally {
                        setSavingWhatsapp(false);
                      }
                    }}
                    disabled={savingWhatsapp}
                    className="w-full bg-white text-green-700 font-black text-[9px] uppercase tracking-widest py-2.5 rounded-lg hover:bg-green-50 transition-all disabled:opacity-50 flex items-center justify-center gap-1.5"
                  >
                    {savingWhatsapp ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
                    Salvar Configs
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-5 shadow-lg border border-slate-100">
                <h3 className="text-sm font-black italic tracking-tighter uppercase mb-4 flex items-center gap-1.5">
                  <Users size={16} className="text-blue-600" /> Ajudante Fixo
                </h3>
                <div className={`p-4 rounded-xl border-2 transition-all ${hasFixedHelper ? 'border-blue-500 bg-blue-50' : 'border-slate-100 bg-slate-50/50 hover:border-blue-200'}`}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-base ${hasFixedHelper ? 'bg-blue-600 text-white' : 'bg-white text-slate-400'}`}>👥</div>
                      <div>
                        <p className="font-black text-xs text-slate-800">Trabalho com ajudante fixo</p>
                        <p className="text-[8px] text-slate-400 font-bold">Clientes veem que você tem ajuda extra</p>
                      </div>
                    </div>
                    <button type="button" onClick={() => setHasFixedHelper(!hasFixedHelper)}
                      className={`w-12 h-6 rounded-full transition-all relative ${hasFixedHelper ? 'bg-blue-600' : 'bg-slate-300'}`}>
                      <div className={`w-5 h-5 bg-white rounded-full shadow absolute top-0.5 transition-all ${hasFixedHelper ? 'right-0.5' : 'left-0.5'}`}></div>
                    </button>
                  </div>
                  <button
                    onClick={async () => {
                      try {
                        await ProfileService.updateProfile({ hasFixedHelper });
                        toast.success('Configuração salva!');
                        loadProfile();
                      } catch (err) {
                        toast.error('Erro ao salvar: ' + (err.response?.data?.error || err.message));
                      }
                    }}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black text-[9px] uppercase tracking-widest py-2.5 rounded-lg transition-all flex items-center justify-center gap-1.5"
                  >
                    <Save size={12} /> Salvar
                  </button>
                </div>
              </div>
            </div>
          )}

          {profile?.level === 99 && (
            <button
              onClick={() => navigate('/admin/saques')}
              className="w-full flex items-center justify-center gap-2 bg-slate-900 text-white p-3.5 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-slate-800 transition-all border border-slate-700 shadow-lg mb-4"
            >
              <ShieldCheck size={14} className="text-blue-400" /> Painel Admin de Saques
            </button>
          )}

          <button
            onClick={() => AuthService.logout()}
            className="w-full flex items-center justify-center gap-2 bg-red-50 text-red-600 p-3.5 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-red-600 hover:text-white transition-all border border-red-100"
          >
            <LogOut size={14} /> Sair da Conta
          </button>

        </div>
      </div>

      {showAddAddressModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-base font-black italic tracking-tighter uppercase">Adicionar Endereço</h3>
              <button
                onClick={() => setShowAddAddressModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-all"
              >
                <X size={16} />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-0.5 block">Rótulo</label>
                <input
                  type="text"
                  placeholder="Casa, Trabalho, Loja..."
                  value={newAddress.label}
                  onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 font-bold text-slate-700 outline-none focus:ring-4 focus:ring-blue-600/10 focus:border-blue-600 transition-all text-sm"
                />
              </div>
              <div>
                <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-0.5 block">Endereço</label>
                <textarea
                  placeholder="Rua das Flores, 123, São Paulo - SP"
                  value={newAddress.address}
                  onChange={(e) => setNewAddress({ ...newAddress, address: e.target.value })}
                  rows={3}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 font-bold text-slate-700 outline-none focus:ring-4 focus:ring-blue-600/10 focus:border-blue-600 transition-all resize-none text-sm"
                />
              </div>
              <button
                onClick={handleAddAddress}
                disabled={addingAddress}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black text-xs uppercase tracking-widest py-3.5 rounded-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {addingAddress ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                Salvar Endereço
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
