import axios from 'axios';
import { API_URL, FALLBACK_API_URL } from '../config/env';

// === CONFIGURACAO CENTRAL DA API ===
// Instancia configurada do Axios
const headers = { 'Content-Type': 'application/json' };

function parseJwtPayload(token) {
  try {
    const [, payload] = String(token || '').split('.');
    if (!payload) return null;
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    const decoded = atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '='));
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

function isTokenValid(token) {
  if (!token) return false;
  const payload = parseJwtPayload(token);
  if (!payload?.exp) return true;
  return payload.exp * 1000 > Date.now();
}

function clearStoredSession() {
  sessionStorage.removeItem('token');
  sessionStorage.removeItem('user');
  sessionStorage.removeItem('user_nome');
  sessionStorage.removeItem('user_tipo');
  sessionStorage.removeItem('user_id');
  sessionStorage.removeItem('trazz_app_intro_seen');
  localStorage.removeItem('trazz_freights');
  localStorage.removeItem('trazz_last_update');
  localStorage.removeItem('trazz_wallet');
  localStorage.removeItem('trazz_addresses');
}

const api = axios.create({
  baseURL: API_URL,
  timeout: 120000,
  headers,
});

// === INTERCEPTOR: Injeta token JWT automaticamente ===
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('token');
  if (isTokenValid(token)) {
    config.headers.Authorization = `Bearer ${token}`;
  } else if (token) {
    clearStoredSession();
  }
  // Para uploads, deixe o browser/axios definir multipart + boundary automaticamente.
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    if (typeof config.headers?.set === 'function') {
      config.headers.set('Content-Type', undefined);
    } else if (config.headers) {
      delete config.headers['Content-Type'];
    }
  }
  return config;
});

// === INTERCEPTOR: Retry automatico para timeouts ===
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;
    const isNetworkLikeError = error.code === 'ECONNABORTED' || error.code === 'ERR_NETWORK' || !error.response;
    const isServerError = !!error.response && error.response.status >= 500;

    // Failover de host (ex: API principal fora do ar/instável -> tenta ambiente alternativo)
    if (config && (isNetworkLikeError || isServerError) && !config._fallbackTried && FALLBACK_API_URL && config.baseURL !== FALLBACK_API_URL) {
      config._fallbackTried = true;
      config.baseURL = FALLBACK_API_URL;
      console.warn(`[API] Falha em ${API_URL} (${isServerError ? `HTTP ${error.response.status}` : 'rede'}). Tentando fallback: ${FALLBACK_API_URL}`);
      return api(config);
    }

    // Retry 1x em caso de timeout ou erro de rede
    if (config && !config._retry && isNetworkLikeError) {
      config._retry = true;
      console.log('[API] Retry automático após timeout/erro de rede...');
      return api(config);
    }
    // Token expirado ou invalido -> desloga
    if (error.response?.status === 401) {
      clearStoredSession();
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// === SERVICOS DE AUTENTICACAO ===
export const AuthService = {
  async register({ name, email, phone, password, isDriver, referralCode }) {
    const payload = { name, email, phone, password, isDriver };
    if (referralCode) payload.referralCode = referralCode;
    const { data } = await api.post('/api/auth/register', payload);
    sessionStorage.setItem('token', data.token);
    sessionStorage.setItem('user', JSON.stringify(data.user));
    window.dispatchEvent(new Event('auth-change'));
    return data;
  },

  async login({ email, password }) {
    const { data } = await api.post('/api/auth/login', { email, password });
    sessionStorage.setItem('token', data.token);
    sessionStorage.setItem('user', JSON.stringify(data.user));
    window.dispatchEvent(new Event('auth-change'));
    return data;
  },

  async verifyEmail(code) {
    const { data } = await api.post('/api/auth/verify-email', { code });
    return data;
  },

  async resendCode() {
    const { data } = await api.post('/api/auth/resend-code');
    return data;
  },

  logout() {
    clearStoredSession();
    window.dispatchEvent(new Event('auth-change'));
    window.location.href = '/login';
  },

  getUser() {
    const user = sessionStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  },

  getToken() {
    return sessionStorage.getItem('token');
  },

  isLoggedIn() {
    const token = sessionStorage.getItem('token');
    if (!isTokenValid(token)) {
      clearStoredSession();
      return false;
    }
    return true;
  },
};

// === SERVICOS DE FRETE ===
export const FreightService = {
  async create(freightData) {
    const { data } = await api.post('/api/freights', freightData);
    return data;
  },

  async estimate(freightData) {
    const { data } = await api.post('/api/freights/estimate', freightData);
    return data;
  },

  async analyzePhoto(file) {
    const formData = new FormData();
    formData.append('photo', file);
    const { data } = await api.post('/api/freights/analyze-photo', formData);
    return data;
  },

  async list(filters = {}) {
    const { data } = await api.get('/api/freights', { params: filters });
    return data;
  },

  async getById(id) {
    const { data } = await api.get(`/api/freights/${id}`);
    return data;
  },

  async submitBid(freightId, amount) {
    const { data } = await api.post(`/api/freights/${freightId}/bids`, { amount });
    return data;
  },

  async listBids(freightId) {
    const { data } = await api.get(`/api/freights/${freightId}/bids`);
    return data;
  },

  async acceptBid(bidId) {
    const { data } = await api.post(`/api/freights/bids/${bidId}/accept`);
    return data;
  },

  async updateStatus(freightId, status, code) {
    const { data } = await api.post(`/api/freights/${freightId}/status`, { status, ...(code ? { code } : {}) });
    return data;
  },

  async cancelFreight(freightId, reason) {
    const { data } = await api.post(`/api/freights/${freightId}/cancel`, { reason });
    return data;
  },

  // GPS Tracking
  async sendLocation(freightId, lat, lng, heading, speed) {
    const { data } = await api.post(`/api/freights/${freightId}/location`, { lat, lng, heading, speed });
    return data;
  },

  async getLocation(freightId) {
    const { data } = await api.get(`/api/freights/${freightId}/location`);
    return data;
  },

  // Rastreamento Público
  async shareTracking(freightId) {
    const { data } = await api.post(`/api/freights/${freightId}/share-tracking`);
    return data;
  },

  async uploadFreightPhoto(freightId, file) {
    const formData = new FormData();
    formData.append('photo', file);
    const { data } = await api.post(`/api/upload/freight/${freightId}`, formData);
    return data;
  },

  async getPublicTracking(token) {
    const { data } = await api.get(`/api/freights/track/${token}`);
    return data;
  },

  // Fotos Antes/Depois
  async uploadPhotoBefore(freightId, file) {
    const formData = new FormData();
    formData.append('photo', file);
    const { data } = await api.post(`/api/freights/${freightId}/photo-before`, formData);
    return data;
  },

  async uploadPhotoAfter(freightId, file) {
    const formData = new FormData();
    formData.append('photo', file);
    const { data } = await api.post(`/api/freights/${freightId}/photo-after`, formData);
    return data;
  },
};

// === SERVICOS DE PERFIL ===
export const ProfileService = {
  async getMyProfile() {
    const { data } = await api.get('/api/profile/me');
    return data;
  },

  async updateProfile(profileData) {
    const { data } = await api.patch('/api/profile', profileData);
    return data;
  },

  async getGrowthData() {
    const { data } = await api.get('/api/growth/stats');
    return data;
  },

  async getAchievements() {
    const { data } = await api.get('/api/growth/achievements');
    return data;
  },

  async getLeaderboard() {
    const { data } = await api.get('/api/growth/leaderboard');
    return data;
  },

  async uploadProfilePhoto(file) {
    const formData = new FormData();
    formData.append('photo', file);
    const { data } = await api.post('/api/upload/profile', formData);
    return data;
  },

  async uploadCargoPhoto(freightId, type, file) {
    const formData = new FormData();
    formData.append('photo', file);
    const { data } = await api.post(`/api/upload/delivery/${freightId}/${type}`, formData);
    return data;
  },

  async updateWhatsApp(whatsappData) {
    const { data } = await api.patch('/api/profile/whatsapp', whatsappData);
    return data;
  },

  // Favoritos (Motoristas)
  listFavorites: () => api.get('/api/profile/favorites').then(res => res.data),
  addFavorite: (driverId, note) => api.post(`/api/profile/favorites/${driverId}`, { note }),
  removeFavorite: (driverId) => api.delete(`/api/profile/favorites/${driverId}`),

  // Endereços Favoritos
  listFavoriteAddresses: () => api.get('/api/profile/favorite-addresses').then(res => res.data),
  addFavoriteAddress: (addressData) => api.post('/api/profile/favorite-addresses', addressData).then(res => res.data),
  removeFavoriteAddress: (id) => api.delete(`/api/profile/favorite-addresses/${id}`).then(res => res.data),

  // Carteira Digital (Wallet)
  getWallet: () => api.get('/api/profile/wallet').then(res => res.data),
  getWalletHistory: (page = 1) => api.get('/api/profile/wallet/history', { params: { page } }).then(res => res.data),
  requestWithdrawal: (amount, pixKey) => api.post('/api/profile/wallet/withdraw', { amount, pixKey }).then(res => res.data),
};

// === SERVICOS DE VEICULO ===
export const VehicleService = {
  async getMyVehicle() {
    const { data } = await api.get('/api/vehicles/me');
    return data;
  },

  async registerVehicle(vehicleData) {
    const { data } = await api.post('/api/vehicles', vehicleData);
    return data;
  },

  async updateVehicle(vehicleData) {
    const { data } = await api.patch('/api/vehicles', vehicleData);
    return data;
  },

  async boostRadar() {
    const { data } = await api.post('/api/profile/boost');
    return data;
  }
};

// === SERVICOS DE AVALIACAO ===
export const RatingService = {
  async create(ratingData) {
    const { data } = await api.post('/api/ratings', ratingData);
    return data;
  },

  async getUserRatings(userId) {
    const { data } = await api.get(`/api/ratings/user/${userId}`);
    return data;
  },
};

// === SERVICOS DE MENSAGENS (CHAT) ===
export const MessageService = {
  async listMessages(freightId) {
    const { data } = await api.get(`/api/messages/${freightId}`);
    return data;
  },

  async sendMessage(freightId, text) {
    const { data } = await api.post(`/api/messages/${freightId}`, { text });
    return data;
  },
};

// === SERVICOS DE NOTIFICACOES ===
export const NotificationService = {
  async list() {
    const { data } = await api.get('/api/notifications');
    return data;
  },

  async markRead(id) {
    const { data } = await api.put(`/api/notifications/${id}/read`);
    return data;
  },
};
// === SERVICOS DE PAGAMENTO ===
export const PaymentService = {
  async getConnectUrl() {
    const { data } = await api.get('/api/payments/connect/url');
    return data; // { authUrl, expiresInSeconds }
  },
  async disconnectConnectedAccount() {
    const { data } = await api.delete('/api/payments/connect');
    return data;
  },
  async checkout(freightId, method = 'all') {
    const { data } = await api.post(`/api/payments/checkout/${freightId}`, { method });
    return data; // { id, init_point }
  },
  async confirmSent(freightId) {
    const { data } = await api.post(`/api/payments/confirm-sent/${freightId}`);
    return data;
  },
  async confirmReceived(freightId) {
    const { data } = await api.post(`/api/payments/confirm-received/${freightId}`);
    return data;
  },
};

// === SERVICO DE REEMBOLSO ===
export const RefundService = {
  async requestRefund(payload) {
    const { data } = await api.post('/api/refunds', payload);
    return data;
  },
};

// === SERVICOS DE INDICAÇÃO ===
export const ReferralService = {
  async getMyCode() {
    const { data } = await api.get('/api/referrals/my-code');
    return data; // { referralCode, name }
  },

  async getStats() {
    const { data } = await api.get('/api/referrals/stats');
    return data; // { referralCode, totalReferred, totalEarned, remaining, referrals[] }
  },

  async validateCode(code) {
    const { data } = await api.get(`/api/referrals/validate/${code}`);
    return data; // { valid, referrerName? }
  },
};

// === SERVICOS DE ADMIN ===
export const AdminService = {
  async getWithdrawals(status, page = 1) {
    const params = { page, limit: 20 };
    if (status && status !== 'all') params.status = status;
    const { data } = await api.get('/admin/withdrawals', { params });
    return data;
  },

  async getFinancialSummary() {
    const { data } = await api.get('/admin/financial-summary');
    return data;
  },

  async approveWithdrawal(id) {
    const { data } = await api.post(`/admin/withdrawals/${id}/approve`);
    return data;
  },

  async rejectWithdrawal(id, reason) {
    const { data } = await api.post(`/admin/withdrawals/${id}/reject`, { reason });
    return data;
  }
};

// === MARKETPLACE (BAZAR DO DESAPEGO) ===
api.getMarketplaceItems = () => api.get('/api/marketplace');
api.getMyMarketplaceItems = () => api.get('/api/marketplace/my-items');
api.createMarketplaceItem = (data) => {
  const formData = new FormData();
  formData.append('title', data.title);
  if (data.description) formData.append('description', data.description);
  formData.append('price', String(data.price));
  if (data.photo) formData.append('photo', data.photo);
  if (data.freightId) formData.append('freightId', data.freightId);
  return api.post('/api/marketplace', formData);
};
api.buyMarketplaceItem = (id, data) => api.post(`/api/marketplace/${id}/buy`, data);
api.deleteMarketplaceItem = (id) => api.delete(`/api/marketplace/${id}`);

export default api;
