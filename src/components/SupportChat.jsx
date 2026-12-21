import { MessageCircle } from 'lucide-react';
import { SUPPORT_WHATSAPP_NUMBER } from '../config/env';

const SUPPORT_MESSAGE = encodeURIComponent('Ola! Preciso de suporte no TRAZZ.');

export default function SupportChat() {
  const whatsappUrl = SUPPORT_WHATSAPP_NUMBER
    ? `https://wa.me/${SUPPORT_WHATSAPP_NUMBER}?text=${SUPPORT_MESSAGE}`
    : `https://wa.me/?text=${SUPPORT_MESSAGE}`;

  return (
    <button
      className="fixed bottom-20 right-4 sm:bottom-6 sm:right-6 z-40 bg-[#25D366] text-white p-3 sm:p-4 rounded-full shadow-2xl hover:brightness-110 transition-all hover:scale-110 active:scale-95"
      onClick={() => window.open(whatsappUrl, '_blank', 'noopener,noreferrer')}
      aria-label="Falar com suporte no WhatsApp"
      title="Falar com suporte"
    >
      <MessageCircle size={22} />
    </button>
  );
}
