const DEFAULT_REMOTE_API_URL = 'https://trazz-api.onrender.com';
const DEFAULT_LOCAL_API_URL = 'http://localhost:3001';
const isBrowser = typeof window !== 'undefined';
const runtimeIsLocalhost = isBrowser && ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);

export const API_URL = import.meta.env.VITE_API_URL || DEFAULT_REMOTE_API_URL;
export const FALLBACK_API_URL = import.meta.env.VITE_API_FALLBACK_URL
  || (API_URL.includes('localhost')
    ? DEFAULT_REMOTE_API_URL
    : (runtimeIsLocalhost ? DEFAULT_LOCAL_API_URL : ''));
export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || API_URL;
export const SUPPORT_WHATSAPP_NUMBER = (import.meta.env.VITE_SUPPORT_WHATSAPP_NUMBER || '').replace(/\D/g, '');
export const ALLOW_MANUAL_PAYMENT_CONFIRMATION = import.meta.env.VITE_ALLOW_MANUAL_PAYMENT_CONFIRMATION === 'true';
