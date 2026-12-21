import { Suspense, lazy, useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ToastProvider } from './components/Toast';
import Navbar from './components/Navbar';
import PrivateRoute from './components/PrivateRoute';
import { initNotifications } from './utils/notifications';
import BottomNav from './components/BottomNav';
import SupportChat from './components/SupportChat';
import TrazzIntroAnimation from './components/TrazzIntroAnimation';

const Home = lazy(() => import('./pages/Home'));
const Cadastro = lazy(() => import('./pages/Cadastro'));
const Termos = lazy(() => import('./pages/Termos'));
const Privacidade = lazy(() => import('./pages/Privacidade'));
const Reembolso = lazy(() => import('./pages/Reembolso'));
const Login = lazy(() => import('./pages/Login'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const BuscarFretes = lazy(() => import('./pages/BuscarFretes'));
const PublicarFrete = lazy(() => import('./pages/PublicarFrete'));
const FreteDetalhe = lazy(() => import('./pages/FreteDetalhe'));
const AcompanharEntrega = lazy(() => import('./pages/AcompanharEntrega'));
const Perfil = lazy(() => import('./pages/Perfil'));
const NotFound = lazy(() => import('./pages/NotFound'));
const Chat = lazy(() => import('./pages/Chat'));
const Avaliar = lazy(() => import('./pages/Avaliar'));
const Carteira = lazy(() => import('./pages/Carteira'));
const MeusChats = lazy(() => import('./pages/MeusChats'));
const RecuperarSenha = lazy(() => import('./pages/RecuperarSenha'));
const RastrearPublico = lazy(() => import('./pages/RastrearPublico'));
const PerfilMotorista = lazy(() => import('./pages/PerfilMotorista'));
const AdminWithdrawals = lazy(() => import('./pages/AdminWithdrawals'));
const PublicarRota = lazy(() => import('./pages/PublicarRota'));
const BuscarRotas = lazy(() => import('./pages/BuscarRotas'));
const IndiqueGanhe = lazy(() => import('./pages/IndiqueGanhe'));
const Bazar = lazy(() => import('./pages/Bazar'));

// Inicializa notifica��es push ao carregar o app
initNotifications();

function DashboardWithIntro() {
  const [showIntro, setShowIntro] = useState(() => !sessionStorage.getItem('trazz_app_intro_seen'));

  const handleFinishIntro = () => {
    sessionStorage.setItem('trazz_app_intro_seen', '1');
    setShowIntro(false);
  };

  return (
    <>
      {showIntro && <TrazzIntroAnimation onFinish={handleFinishIntro} />}
      <Dashboard />
    </>
  );
}

function AppLoadingFallback() {
  return (
    <div className="min-h-[50vh] flex items-center justify-center">
      <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <div className="min-h-screen bg-[#f0f2f5] pb-16 sm:pb-0">
          <Navbar />
          <Suspense fallback={<AppLoadingFallback />}>
            <Routes>
              {/* === ROTAS PUBLICAS === */}
              <Route path="/" element={<Home />} />
              <Route path="/cadastro" element={<Cadastro />} />
              <Route path="/termos" element={<Termos />} />
              <Route path="/privacidade" element={<Privacidade />} />
              <Route path="/reembolso" element={<Reembolso />} />
              <Route path="/login" element={<Login />} />
              <Route path="/buscar" element={<BuscarFretes />} />
              <Route path="/frete/:id" element={<FreteDetalhe />} />
              <Route path="/rastrear-publico/:token" element={<RastrearPublico />} />
              <Route path="/motorista/:id" element={<PerfilMotorista />} />
              <Route path="/recuperar-senha" element={<RecuperarSenha />} />
              <Route path="/bazar" element={<Bazar />} />

              {/* === ROTAS PROTEGIDAS (requer autenticacao) === */}
              <Route path="/dashboard" element={<PrivateRoute><DashboardWithIntro /></PrivateRoute>} />
              <Route path="/publicar" element={<PrivateRoute><PublicarFrete /></PrivateRoute>} />
              <Route path="/rastrear" element={<PrivateRoute><AcompanharEntrega /></PrivateRoute>} />
              <Route path="/rastrear/:id" element={<PrivateRoute><AcompanharEntrega /></PrivateRoute>} />
              <Route path="/perfil" element={<PrivateRoute><Perfil /></PrivateRoute>} />
              <Route path="/carteira" element={<PrivateRoute><Carteira /></PrivateRoute>} />
              <Route path="/chat/:freightId" element={<PrivateRoute><Chat /></PrivateRoute>} />
              <Route path="/chats" element={<PrivateRoute><MeusChats /></PrivateRoute>} />
              <Route path="/avaliar/:freightId" element={<PrivateRoute><Avaliar /></PrivateRoute>} />
              <Route path="/admin/saques" element={<PrivateRoute><AdminWithdrawals /></PrivateRoute>} />
              <Route path="/indique" element={<PrivateRoute><IndiqueGanhe /></PrivateRoute>} />

              {/* === CATCH-ALL 404 === */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
          <BottomNav />
          <SupportChat />
        </div>
      </ToastProvider>
    </BrowserRouter>
  );
}
