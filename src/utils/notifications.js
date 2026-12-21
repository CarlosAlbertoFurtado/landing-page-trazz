/**
 * Web Push Notifications — Sem API externa, usa browser nativo.
 * Funciona no Chrome, Firefox, Edge, Safari (iOS 16.4+)
 */

// Solicita permissão para notificações
export async function requestNotificationPermission() {
  if (!('Notification' in window)) {
    console.warn('Este browser não suporta notificações');
    return false;
  }

  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;

  const permission = await Notification.requestPermission();
  return permission === 'granted';
}

// Envia uma notificação local
export function sendNotification(title, options = {}) {
  if (Notification.permission !== 'granted') return;

  const notification = new Notification(title, {
    icon: '/favicon.ico',
    badge: '/favicon.ico',
    vibrate: [200, 100, 200],
    requireInteraction: true,
    ...options,
  });

  // Click na notificação foca a janela
  notification.onclick = () => {
    window.focus();
    if (options.url) window.location.href = options.url;
    notification.close();
  };

  // Som de notificação
  try {
    const audio = new Audio('data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU4Ljc2LjEwMAAAAAAAAAAAAAAA//tQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWGluZwAAAA8AAAACAAABhgC7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7//////////////////////////////////////////////////////////////////8AAAAATGF2YzU4LjEzAAAAAAAAAAAAAAAAJAAAAAAAAAAAAYbBKjLdAAAAAAAAAAAAAAAAAAAA//tQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWGluZwAAAA8AAAACAAABhgC7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7//////////////////////////////////////////////////////////////////8AAAAATGF2YzU4LjEzAAAAAAAAAAAAAAAAJAAAAAAAAAAAAYYK');
    audio.volume = 0.3;
    audio.play().catch(() => {});
  } catch {
    // ignore audio playback errors
  }

  return notification;
}

// Tipos de notificação pré-configurados
export const NotificationTypes = {
  newBid: (driverName, amount) => sendNotification(
    '💰 Nova Proposta Recebida!',
    {
      body: `${driverName} ofereceu R$ ${(amount / 100).toFixed(2)} para o seu frete`,
      tag: 'new-bid',
      url: '/dashboard',
    }
  ),

  bidAccepted: (itemType) => sendNotification(
    '🎉 Proposta Aceita!',
    {
      body: `Sua proposta para "${itemType}" foi aceita! Prepare-se para a entrega.`,
      tag: 'bid-accepted',
      url: '/dashboard',
    }
  ),

  statusUpdate: (status, itemType) => {
    const messages = {
      buscando: `O motorista está a caminho para coletar "${itemType}"`,
      em_transito: `"${itemType}" está em trânsito para o destino`,
      entregue: `"${itemType}" foi entregue com sucesso! Avalie o motorista.`,
    };
    return sendNotification(
      `📦 ${status === 'entregue' ? 'Entrega Concluída!' : 'Atualização de Entrega'}`,
      {
        body: messages[status] || `Status atualizado para: ${status}`,
        tag: 'status-update',
        url: '/dashboard',
      }
    );
  },

  newMessage: (senderName) => sendNotification(
    '💬 Nova Mensagem',
    {
      body: `${senderName} enviou uma mensagem`,
      tag: 'new-message',
      url: '/chats',
    }
  ),
};

// Hook para inicializar notificações ao entrar no app
export function initNotifications() {
  if ('Notification' in window && Notification.permission === 'default') {
    // Pede permissão após 5 segundos (UX melhor que pedir imediatamente)
    setTimeout(() => {
      requestNotificationPermission().then(granted => {
        if (granted) {
          console.log('[Notifications] Permissão concedida');
        }
      });
    }, 5000);
  }
}
