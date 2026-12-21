import React from 'react';

/**
 * TrazzLogo Component
 * A highly premium, 3D-feeling vector brand mark representing Trazz.
 * It combines the concepts of:
 * 1. Safe Custody & Delivery (isometric folding box ribbon)
 * 2. Endless Connection & Speed (interlocking double-Z infinity path)
 * 3. Smart routing (glowing nodal intersection)
 */
export default function TrazzLogo({ 
  size = 40, 
  showText = false, 
  variant = 'default', // 'default' (blue-cyan), 'light' (white), 'dark' (slate-950)
  className = "" 
}) {
  // Select gradient colors based on variant
  const getGradientColors = () => {
    if (variant === 'light') {
      return {
        stop1: '#ffffff',
        stop2: '#f1f5f9',
        stop3: '#e2e8f0'
      };
    }
    return {
      stop1: '#1877f2', // Cobalt Blue
      stop2: '#2563eb', // Royal Blue
      stop3: '#00d2ff'  // Electric Cyan
    };
  };

  const colors = getGradientColors();

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      {/* Dynamic Brand Symbol (SVG) */}
      <svg 
        width={size} 
        height={size} 
        viewBox="0 0 120 120" 
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
        className="transform transition-all duration-500 hover:scale-105 active:scale-95 filter drop-shadow-md group-hover:rotate-[5deg]"
      >
        <defs>
          {/* Radial ambient glow in the background */}
          <radialGradient id="bg-glow" cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
            <stop offset="0%" stopColor="#1877f2" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#1877f2" stopOpacity="0" />
          </radialGradient>

          {/* Primary high-speed gradient */}
          <linearGradient id="trazz-primary" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={colors.stop1} />
            <stop offset="50%" stopColor={colors.stop2} />
            <stop offset="100%" stopColor={colors.stop3} />
          </linearGradient>

          {/* Secondary contrast gradient */}
          <linearGradient id="trazz-secondary" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.9" /> {/* Rich Violet */}
            <stop offset="100%" stopColor="#2563eb" stopOpacity="0.7" />
          </linearGradient>

          {/* Clean soft drop shadow for depth */}
          <filter id="logo-depth" x="-10%" y="-10%" width="130%" height="130%">
            <feDropShadow dx="2" dy="4" stdDeviation="3" floodColor="#0f172a" floodOpacity="0.25" />
          </filter>
        </defs>

        {/* Ambient background glow circle */}
        {variant !== 'light' && (
          <circle cx="60" cy="60" r="50" fill="url(#bg-glow)" />
        )}

        {/* Outer futuristic shield wrapper - Hexagonal styling representing structure and protection */}
        <path 
          d="M60 10 L102 34 V86 L60 110 L18 86 V34 Z" 
          fill={variant === 'light' ? 'rgba(255,255,255,0.05)' : '#0f172a'} 
          stroke="url(#trazz-primary)" 
          strokeWidth="3.5" 
          strokeLinejoin="round"
          filter="url(#logo-depth)"
          className="transition-all duration-300"
        />

        {/* Inner geometric structure: The Double-Z Ribbon Cargo emblem */}
        {/* Track 1: Bold Outer Dynamic Wave */}
        <path 
          d="M36 38 H84 L52 82 H84" 
          stroke="url(#trazz-primary)" 
          strokeWidth="10.5" 
          strokeLinecap="round" 
          strokeLinejoin="round" 
          className="transition-all duration-500 hover:opacity-100"
          filter="url(#logo-depth)"
        />

        {/* Track 2: Interlocking Inner Shadow Wave creating a beautiful 3D layered weave */}
        <path 
          d="M36 50 H70 L42 90 H84" 
          stroke="url(#trazz-secondary)" 
          strokeWidth="4" 
          strokeLinecap="round" 
          strokeLinejoin="round" 
          opacity="0.85"
          style={{ mixBlendMode: 'screen' }}
        />

        {/* Glowing GPS Nodal Anchor inside - representing the precise match / safe arrival */}
        <circle 
          cx="68" 
          cy="60" 
          r="4.5" 
          fill="#ffffff" 
          className="animate-pulse" 
          opacity="0.75"
        />
        <circle 
          cx="68" 
          cy="60" 
          r="3" 
          fill="#ffffff" 
          filter="url(#logo-depth)"
        />
      </svg>

      {/* Optional typography branding built directly into the logo */}
      {showText && (
        <div className="flex flex-col leading-none">
          <span className={`text-2xl sm:text-3xl font-black tracking-tighter italic ${
            variant === 'light' ? 'text-white' : 'text-slate-950'
          }`}>
            Tra<span className={variant === 'light' ? 'text-white/90' : 'text-[#1877f2]'}>zz</span>
          </span>
          <span className={`text-[8px] sm:text-[9px] uppercase font-black tracking-widest ml-0.5 ${
            variant === 'light' ? 'text-white/60' : 'text-slate-400'
          }`}>
            Logística Inteligente
          </span>
        </div>
      )}
    </div>
  );
}
