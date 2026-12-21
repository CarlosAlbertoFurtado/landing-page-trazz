import { useEffect, useState } from 'react';
import TrazzLogo from './TrazzLogo';

/**
 * Splash nativo minimalista exibido apenas na entrada do app principal (/dashboard).
 */
export default function TrazzIntroAnimation({ onFinish }) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const tExit = setTimeout(() => setExiting(true), 1450);
    const tDone = setTimeout(() => onFinish?.(), 1850);
    return () => {
      clearTimeout(tExit);
      clearTimeout(tDone);
    };
  }, [onFinish]);

  return (
    <div
      onClick={() => {
        setExiting(true);
        setTimeout(() => onFinish?.(), 250);
      }}
      className={`fixed inset-0 z-[10000] bg-[#060913] text-white flex flex-col items-center justify-center select-none transition-all duration-400 ${
        exiting ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
      }`}
      style={{ fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif" }}
    >
      {/* Brilho radial discreto atrás do logo */}
      <div className="relative flex flex-col items-center">
        <div className="absolute -inset-10 rounded-full bg-[#1877F2]/20 blur-3xl pointer-events-none" />

        <div className="trazz-splash-logo relative">
          <TrazzLogo size={76} />
        </div>

        <div className="trazz-splash-word mt-4 text-3xl font-extrabold italic">
          Tra<span className="text-[#3B82F6]">zz</span>
        </div>

        {/* Linha de progresso ultrafina */}
        <div className="mt-6 w-28 h-[2px] bg-white/10 rounded-full overflow-hidden">
          <div className="trazz-splash-line w-full h-full bg-gradient-to-r from-[#1877F2] to-[#38BDF8]" />
        </div>
      </div>
    </div>
  );
}
