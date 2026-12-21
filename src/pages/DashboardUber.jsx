import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, User, Plus, Map, Bell } from 'lucide-react';
import { FreightService, AuthService, ProfileService } from '../services/api';

export default function DashboardUber() {
  const navigate = useNavigate();
  const [user, setUser] = useState({ nome: 'Usuário', isDriver: false });
  const [activeFreight, setActiveFreight] = useState(null);

  useEffect(() => {
    const loadUser = async () => {
      const storedUser = AuthService.getUser();
      const nome = storedUser?.name?.split(' ')[0] || 'Usuário';
      try {
        const profile = await ProfileService.getMyProfile();
        setUser({ nome, isDriver: profile.isDriver });
        const res = await FreightService.list({ limit: 5 });
        const active = res.data.find(f =>
          (f.delivery?.driverId === storedUser?.id || f.clientId === storedUser?.id) &&
          ['aceito', 'buscando', 'em_transito'].includes(f.status)
        );
        setActiveFreight(active);
      } catch {
        // ignore dashboard bootstrap failures
      }
    };
    loadUser();
  }, []);

  if (user.isDriver) {
    return (
      <div className="h-screen w-screen bg-white flex flex-col overflow-hidden">
        {/* TOPO */}
        <div className="absolute top-0 left-0 right-0 z-50 flex justify-between items-center p-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center">
              <User size={24} className="text-slate-600" />
            </div>
            <div>
              <p className="font-bold text-slate-800">Olá, {user.nome}!</p>
              <p className="text-xs text-slate-500">Motorista</p>
            </div>
          </div>
          <button className="w-10 h-10 bg-white rounded-full shadow-lg flex items-center justify-center">
            <Bell size={20} className="text-slate-700" />
          </button>
        </div>

        {/* MAPA (90% da tela) */}
        <div className="flex-1 bg-slate-100 flex items-center justify-center">
          <div className="text-center">
            <Map size={64} className="mx-auto text-slate-400 mb-4" />
            <p className="text-slate-500 font-medium">Mapa em desenvolvimento</p>
          </div>
        </div>

        {/* BOTTOM SHEET: FRETE ATIVO ou BOTÃO DISPONÍVEL */}
        <div className="bg-white rounded-t-[2rem] shadow-2xl p-6">
          {activeFreight ? (
            <div className="text-center">
              <p className="text-xs font-black text-blue-600 uppercase tracking-widest mb-2">Frete Ativo</p>
              <p className="text-lg font-bold text-slate-800 mb-4">
                {activeFreight.fromAddress} → {activeFreight.toAddress}
              </p>
              <button
                onClick={() => navigate(`/rastrear/${activeFreight.id}`)}
                className="w-full bg-blue-600 text-white py-4 rounded-2xl font-black text-sm hover:bg-blue-700 transition-all"
              >
                Acompanhar Entrega
              </button>
            </div>
          ) : (
            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <MapPin size={32} className="text-green-600" />
              </div>
              <p className="text-xl font-bold text-slate-800 mb-2">Disponível para fretes</p>
              <p className="text-sm text-slate-500 mb-6">Fique online para receber propostas</p>
              <button className="w-full bg-green-600 text-white py-4 rounded-2xl font-black text-sm hover:bg-green-700 transition-all">
                Ficar Online
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen bg-white flex flex-col overflow-hidden">
      {/* TOPO */}
      <div className="absolute top-0 left-0 right-0 z-50 flex justify-between items-center p-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center">
            <User size={24} className="text-slate-600" />
          </div>
          <div>
            <p className="font-bold text-slate-800">Olá, {user.nome}!</p>
            <p className="text-xs text-slate-500">Cliente</p>
          </div>
        </div>
        <button className="w-10 h-10 bg-white rounded-full shadow-lg flex items-center justify-center">
          <Bell size={20} className="text-slate-700" />
        </button>
      </div>

      {/* ESPAÇO CENTRAL VAZIO (estilo Uber) */}
      <div className="flex-1"></div>

      {/* BOTTOM SHEET: FRETE ATIVO ou BOTÃO PRINCIPAL */}
      <div className="bg-white rounded-t-[2rem] shadow-2xl p-6">
        {activeFreight ? (
          <div className="text-center">
            <p className="text-xs font-black text-blue-600 uppercase tracking-widest mb-2">Frete Ativo</p>
            <p className="text-lg font-bold text-slate-800 mb-4">
              {activeFreight.fromAddress} → {activeFreight.toAddress}
            </p>
            <button
              onClick={() => navigate(`/rastrear/${activeFreight.id}`)}
              className="w-full bg-blue-600 text-white py-4 rounded-2xl font-black text-sm hover:bg-blue-700 transition-all"
            >
              Acompanhar Entrega
            </button>
          </div>
        ) : (
          <div className="text-center">
            <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">O que você precisa?</p>
            <button
              onClick={() => navigate('/publicar')}
              className="w-full bg-blue-600 text-white py-5 rounded-2xl font-black text-lg hover:bg-blue-700 transition-all flex items-center justify-center gap-3"
            >
              <Plus size={28} />
              Pedir um Frete
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
