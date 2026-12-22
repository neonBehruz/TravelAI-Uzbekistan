import {
  Place,
  Destination,
  NearbyPlace,
  Review,
  AiTripPlan,
  RouteCalculation,
  AdminStats,
  User,
  UserProfile
} from '../types';

const isLocalhost = typeof window !== 'undefined' && 
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string) || (isLocalhost ? 'http://localhost:5050/api' : '/api');

// Standalone seed admin users for production preview / offline mode
const DEFAULT_ADMIN_USERS: UserProfile[] = [
  {
    id: 'd3b07384-d113-4632-a521-8e9d30000001',
    name: 'Sayyoh Bek',
    email: 'tourist@safarai.com',
    country: 'Uzbekistan',
    preferredLanguage: 'uz',
    role: 'Tourist',
    preferredInterests: 'History, Architecture, Food',
    preferredStyle: 'Comfort',
    preferredTransport: 'High-speed Afrosiyob Train',
    savedPlacesCount: 6,
    tripsCount: 3,
    avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
    createdAt: '2026-06-12T08:00:00Z'
  },
  {
    id: 'd3b07384-d113-4632-a521-8e9d30000002',
    name: 'Safar AI Admin',
    email: 'admin@safarai.uz',
    country: 'Uzbekistan',
    preferredLanguage: 'uz',
    role: 'Admin',
    preferredInterests: 'All Regions, Analytics',
    preferredStyle: 'Luxury',
    preferredTransport: 'All Transports',
    savedPlacesCount: 14,
    tripsCount: 12,
    avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=200&q=80',
    createdAt: '2026-01-01T00:00:00Z'
  },
  {
    id: 'd3b07384-d113-4632-a521-8e9d30000003',
    name: 'Alexander Miller',
    email: 'alex.miller@gmail.com',
    country: 'Germany',
    preferredLanguage: 'de',
    role: 'Tourist',
    preferredInterests: 'Silk Road, Photography',
    preferredStyle: 'Comfort',
    preferredTransport: 'Afrosiyob Train',
    savedPlacesCount: 8,
    tripsCount: 2,
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    createdAt: '2026-07-15T11:20:00Z'
  },
  {
    id: 'd3b07384-d113-4632-a521-8e9d30000004',
    name: 'Elena Rostova',
    email: 'elena.rostova@yandex.ru',
    country: 'Russia',
    preferredLanguage: 'ru',
    role: 'Tourist',
    preferredInterests: 'Gastronomy, Culture',
    preferredStyle: 'Budget',
    preferredTransport: 'Yandex Taxi & Walking',
    savedPlacesCount: 5,
    tripsCount: 1,
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
    createdAt: '2026-08-01T14:45:00Z'
  },
  {
    id: 'd3b07384-d113-4632-a521-8e9d30000005',
    name: 'Silk Road Tours LLC',
    email: 'partner@silkroadtours.uz',
    country: 'Uzbekistan',
    preferredLanguage: 'uz',
    role: 'Partner',
    preferredInterests: 'Heritage Logistics',
    preferredStyle: 'Luxury',
    preferredTransport: 'Chartered Tourist Bus',
    savedPlacesCount: 20,
    tripsCount: 45,
    avatarUrl: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=200&q=80',
    createdAt: '2026-03-20T09:10:00Z'
  }
];

function getStoredUsersList(): UserProfile[] {
  try {
    const raw = localStorage.getItem('safar_registered_users');
    const localUsers: any[] = raw ? JSON.parse(raw) : [];
    const converted = localUsers.map((u, idx) => ({
      id: u.id || `usr-local-${idx}`,
      name: u.name || 'Sayyoh',
      email: u.email || 'user@safarai.uz',
      country: u.country || 'Uzbekistan',
      preferredLanguage: u.language || 'uz',
      role: u.role || 'Tourist',
      preferredInterests: u.preferredInterests || 'Tarix, Madaniyat',
      preferredStyle: 'Comfort',
      preferredTransport: 'Afrosiyob Train',
      savedPlacesCount: 3,
      tripsCount: 1,
      avatarUrl: u.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
      createdAt: u.createdAt || new Date().toISOString()
    }));
    return [...DEFAULT_ADMIN_USERS, ...converted];
  } catch {
    return DEFAULT_ADMIN_USERS;
  }
}

const getHeaders = () => {
  const token = localStorage.getItem('safar_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
};

async function customFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const token = localStorage.getItem('safar_token');
  const refreshToken = localStorage.getItem('safar_refresh_token');

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {})
  };
  if (token && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let res = await fetch(url, { ...options, headers });

  // Automatic JWT refresh if 401 Unauthorized
  if (res.status === 401 && refreshToken) {
    try {
      const refreshRes = await fetch(`${API_BASE_URL}/auth/refresh-token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken })
      });

      if (refreshRes.ok) {
        const data = await refreshRes.json();
        localStorage.setItem('safar_token', data.token);
        if (data.refreshToken) localStorage.setItem('safar_refresh_token', data.refreshToken);

        headers['Authorization'] = `Bearer ${data.token}`;
        res = await fetch(url, { ...options, headers });
      } else {
        localStorage.removeItem('safar_token');
        localStorage.removeItem('safar_refresh_token');
        localStorage.removeItem('safar_user');
      }
    } catch {
      // Refresh error ignored
    }
  }

  return res;
}

export const api = {
  // Auth
  async login(email: string, password: string) {
    const cleanId = (email || '').trim();
    const cleanPass = (password || '').trim();

    // 1. Try Backend API first if available
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2500);

      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanId, password: cleanPass }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        if (data.token) localStorage.setItem('safar_token', data.token);
        if (data.refreshToken) localStorage.setItem('safar_refresh_token', data.refreshToken);
        return data;
      }

      if (isLocalhost && (res.status === 400 || res.status === 401)) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || 'Noto\'g\'ri email yoki parol kiritildi (Invalid credentials).');
      }
    } catch (networkErr: any) {
      if (networkErr?.message && !networkErr.message.includes('Failed to fetch') && !networkErr.message.includes('NetworkError') && !networkErr.message.includes('aborted') && networkErr.name !== 'AbortError') {
        throw networkErr;
      }
      console.warn('Backend auth unreachable, using standalone demo mode:', networkErr);
    }

    // 2. Standalone & Offline Demo Login Fallback (Vercel deployment)
    const lowerId = cleanId.toLowerCase();

    // Check tourist demo
    if (
      lowerId === 'tourist@safarai.com' ||
      lowerId === 'tourist' ||
      lowerId === 'sayyoh' ||
      lowerId === 'sayyoh@safarai.uz'
    ) {
      const demoData = {
        token: 'safar-jwt-token-sayyoh-' + Date.now(),
        refreshToken: 'safar-refresh-token-sayyoh-' + Date.now(),
        expiresAt: new Date(Date.now() + 86400000 * 30).toISOString(),
        userId: 'd3b07384-d113-4632-a521-8e9d30000001',
        name: 'Sayyoh Bek',
        email: 'tourist@safarai.com',
        country: 'Uzbekistan',
        language: 'uz',
        role: 'Tourist',
        avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80'
      };
      localStorage.setItem('safar_token', demoData.token);
      localStorage.setItem('safar_refresh_token', demoData.refreshToken);
      return demoData;
    }

    // Check admin demo
    if (
      lowerId === 'admin@safarai.uz' ||
      lowerId === 'admin' ||
      lowerId === 'admin@safarai.com'
    ) {
      const adminData = {
        token: 'safar-jwt-token-admin-' + Date.now(),
        refreshToken: 'safar-refresh-token-admin-' + Date.now(),
        expiresAt: new Date(Date.now() + 86400000 * 30).toISOString(),
        userId: 'd3b07384-d113-4632-a521-8e9d30000002',
        name: 'Safar AI Admin',
        email: 'admin@safarai.uz',
        country: 'Uzbekistan',
        language: 'uz',
        role: 'Admin',
        avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=200&q=80'
      };
      localStorage.setItem('safar_token', adminData.token);
      localStorage.setItem('safar_refresh_token', adminData.refreshToken);
      return adminData;
    }

    // Check locally registered accounts
    try {
      const storedUsers = JSON.parse(localStorage.getItem('safar_registered_users') || '[]');
      const matched = storedUsers.find((u: any) => 
        u.email?.toLowerCase() === lowerId || 
        u.nickname?.toLowerCase() === lowerId || 
        u.name?.toLowerCase() === lowerId
      );
      if (matched) {
        if (cleanPass && matched.password && matched.password !== cleanPass) {
          throw new Error('Noto\'g\'ri parol kiritildi (Incorrect password).');
        }
        const userResp = {
          token: 'safar-jwt-token-' + Date.now(),
          refreshToken: 'safar-refresh-token-' + Date.now(),
          expiresAt: new Date(Date.now() + 86400000 * 30).toISOString(),
          userId: matched.id || 'usr-' + Date.now(),
          name: matched.name || cleanId,
          email: matched.email || `${cleanId}@safarai.uz`,
          country: matched.country || 'Uzbekistan',
          language: matched.language || 'uz',
          role: matched.role || 'Tourist',
          avatarUrl: matched.avatarUrl
        };
        localStorage.setItem('safar_token', userResp.token);
        localStorage.setItem('safar_refresh_token', userResp.refreshToken);
        return userResp;
      }
    } catch (e: any) {
      if (e.message && e.message.includes('parol')) throw e;
    }

    // Universal guest / testing fallback (>=2 chars login and >=4 chars password)
    if (cleanId.length >= 2 && cleanPass.length >= 4) {
      const guestName = cleanId.includes('@') ? cleanId.split('@')[0] : cleanId;
      const formattedName = guestName.charAt(0).toUpperCase() + guestName.slice(1);
      const isCandidateAdmin = lowerId.includes('admin');
      const userResp = {
        token: 'safar-token-' + Date.now(),
        refreshToken: 'safar-refresh-' + Date.now(),
        expiresAt: new Date(Date.now() + 86400000 * 30).toISOString(),
        userId: 'usr-' + Math.random().toString(36).substring(2, 10),
        name: formattedName,
        email: cleanId.includes('@') ? cleanId : `${cleanId}@safarai.uz`,
        country: 'Uzbekistan',
        language: 'uz',
        role: isCandidateAdmin ? 'Admin' : 'Tourist',
        avatarUrl: isCandidateAdmin 
          ? 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=200&q=80'
          : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80'
      };
      localStorage.setItem('safar_token', userResp.token);
      localStorage.setItem('safar_refresh_token', userResp.refreshToken);
      return userResp;
    }

    throw new Error('Noto\'g\'ri login yoki parol. Sayyoh yoki Admin demo tugmasini bosing.');
  },

  async register(name: string, email: string, password: string, country: string, language: string) {
    // 1. Try Backend API first if available
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2500);

      const res = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, country, language }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        if (data.token) localStorage.setItem('safar_token', data.token);
        if (data.refreshToken) localStorage.setItem('safar_refresh_token', data.refreshToken);
        return data;
      }

      if (isLocalhost && (res.status === 400 || res.status === 401)) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || 'Ro\'yxatdan o\'tishda xatolik yuz berdi (Registration failed).');
      }
    } catch (networkErr: any) {
      if (networkErr?.message && !networkErr.message.includes('Failed to fetch') && !networkErr.message.includes('NetworkError') && !networkErr.message.includes('aborted') && networkErr.name !== 'AbortError') {
        throw networkErr;
      }
      console.warn('Backend register unreachable, registering user locally:', networkErr);
    }

    // 2. Standalone offline registration fallback
    const newUser = {
      id: 'usr-' + Date.now(),
      name: name || 'Sayyoh',
      email: email || `user_${Date.now()}@safarai.uz`,
      password,
      country: country || 'Uzbekistan',
      language: language || 'uz',
      role: 'Tourist',
      avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
      createdAt: new Date().toISOString()
    };

    try {
      const stored = JSON.parse(localStorage.getItem('safar_registered_users') || '[]');
      const existingIdx = stored.findIndex((u: any) => u.email === newUser.email);
      if (existingIdx >= 0) {
        stored[existingIdx] = newUser;
      } else {
        stored.push(newUser);
      }
      localStorage.setItem('safar_registered_users', JSON.stringify(stored));
    } catch {}

    const authResp = {
      token: 'safar-jwt-token-' + Date.now(),
      refreshToken: 'safar-refresh-token-' + Date.now(),
      expiresAt: new Date(Date.now() + 86400000 * 30).toISOString(),
      userId: newUser.id,
      name: newUser.name,
      email: newUser.email,
      country: newUser.country,
      language: newUser.language,
      role: 'Tourist',
      avatarUrl: newUser.avatarUrl
    };
    localStorage.setItem('safar_token', authResp.token);
    localStorage.setItem('safar_refresh_token', authResp.refreshToken);
    return authResp;
  },

  async forgotPassword(identifier: string) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2500);

      const res = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (res.ok) return await res.json();
    } catch (e: any) {
      console.warn('Backend forgot-password unreachable, using offline OTP:', e);
    }
    const mockCode = Math.floor(100000 + Math.random() * 900000).toString();
    sessionStorage.setItem('safar_last_reset_code', mockCode);
    return {
      success: true,
      message: `Tiklash kodi yuborildi: ${mockCode}`,
      recoveryCode: mockCode,
      identifier
    };
  },

  async resetPassword(identifier: string, resetCode: string, newPassword: string) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2500);

      const res = await fetch(`${API_BASE_URL}/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, resetCode, newPassword }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (res.ok) return await res.json();
    } catch (e: any) {
      console.warn('Backend reset-password unreachable, updating local password:', e);
    }

    try {
      const stored = JSON.parse(localStorage.getItem('safar_registered_users') || '[]');
      const user = stored.find((u: any) => u.email?.toLowerCase() === identifier.toLowerCase() || u.nickname?.toLowerCase() === identifier.toLowerCase());
      if (user) {
        user.password = newPassword;
        localStorage.setItem('safar_registered_users', JSON.stringify(stored));
      }
    } catch {}

    return { success: true, message: 'Parol muvaffaqiyatli yangilandi.' };
  },

  async logout() {
    try {
      const refreshToken = localStorage.getItem('safar_refresh_token');
      await customFetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        body: JSON.stringify({ refreshToken })
      });
    } catch (e) {
      console.warn('Logout API warning:', e);
    } finally {
      localStorage.removeItem('safar_token');
      localStorage.removeItem('safar_refresh_token');
      localStorage.removeItem('safar_user');
    }
  },

  async getAdminUsers(): Promise<UserProfile[]> {
    try {
      const res = await customFetch(`${API_BASE_URL}/admin/users`);
      if (res.ok) return await res.json();
    } catch (e) {
      console.warn('API getAdminUsers error:', e);
    }
    return getStoredUsersList();
  },

  async getAdminUsersPaged(search?: string, role?: string, page = 1, pageSize = 10) {
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (role && role !== 'All') params.append('role', role);
      params.append('page', page.toString());
      params.append('pageSize', pageSize.toString());

      const res = await customFetch(`${API_BASE_URL}/admin/users/paged?${params.toString()}`);
      if (res.ok) return await res.json();
    } catch (e) {
      console.warn('API getAdminUsersPaged error:', e);
    }

    let all = getStoredUsersList();
    if (search) {
      const q = search.toLowerCase();
      all = all.filter(u => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
    }
    if (role && role !== 'All') {
      all = all.filter(u => u.role.toLowerCase() === role.toLowerCase());
    }

    const startIdx = (page - 1) * pageSize;
    const items = all.slice(startIdx, startIdx + pageSize);
    const totalPages = Math.max(1, Math.ceil(all.length / pageSize));

    return {
      items,
      totalCount: all.length,
      totalPages,
      pageNumber: page,
      pageSize,
      hasPreviousPage: page > 1,
      hasNextPage: page < totalPages
    };
  },

  async deleteAdminUser(userId: string): Promise<boolean> {
    try {
      const res = await customFetch(`${API_BASE_URL}/admin/users/${userId}`, {
        method: 'DELETE'
      });
      if (res.ok) return true;
    } catch (e) {
      console.warn('API deleteAdminUser offline mode:', e);
    }
    try {
      const stored = JSON.parse(localStorage.getItem('safar_registered_users') || '[]');
      const filtered = stored.filter((u: any) => u.id !== userId);
      localStorage.setItem('safar_registered_users', JSON.stringify(filtered));
    } catch {}
    return true;
  },

  async updateAdminUserRole(userId: string, role: string): Promise<boolean> {
    try {
      const res = await customFetch(`${API_BASE_URL}/admin/users/${userId}/role`, {
        method: 'PUT',
        body: JSON.stringify({ role })
      });
      if (res.ok) return res.ok;
    } catch (e) {
      console.warn('API updateAdminUserRole offline mode:', e);
    }
    try {
      const stored = JSON.parse(localStorage.getItem('safar_registered_users') || '[]');
      const user = stored.find((u: any) => u.id === userId);
      if (user) {
        user.role = role;
        localStorage.setItem('safar_registered_users', JSON.stringify(stored));
      }
    } catch {}
    return true;
  },

  // File & Avatar Upload (Multipart Form Data)
  async uploadImage(file: File, folder = 'places') {
    try {
      const token = localStorage.getItem('safar_token');
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch(`${API_BASE_URL}/upload/image?folder=${encodeURIComponent(folder)}`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData
      });

      if (res.ok) return await res.json();
    } catch (e) {
      console.warn('API uploadImage offline mode:', e);
    }

    return new Promise<{ url: string }>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        resolve({ url: reader.result as string });
      };
      reader.readAsDataURL(file);
    });
  },

  async uploadAvatar(file: File) {
    try {
      const token = localStorage.getItem('safar_token');
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch(`${API_BASE_URL}/upload/avatar`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData
      });

      if (res.ok) return await res.json();
    } catch (e) {
      console.warn('API uploadAvatar offline mode:', e);
    }

    return new Promise<{ url: string; avatarUrl: string }>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUrl = reader.result as string;
        try {
          const userStr = localStorage.getItem('safar_user');
          if (userStr) {
            const u = JSON.parse(userStr);
            u.avatarUrl = dataUrl;
            localStorage.setItem('safar_user', JSON.stringify(u));
          }
        } catch {}
        resolve({ url: dataUrl, avatarUrl: dataUrl });
      };
      reader.readAsDataURL(file);
    });
  },

  async getProfile() {
    try {
      const res = await customFetch(`${API_BASE_URL}/auth/me`);
      if (res.ok) return await res.json();
    } catch (e) {
      console.warn('API profile error, using local profile:', e);
    }
    const saved = localStorage.getItem('safar_user');
    if (saved) {
      try {
        const u = JSON.parse(saved);
        return {
          id: u.id,
          name: u.name,
          email: u.email,
          country: u.country || 'Uzbekistan',
          preferredLanguage: u.language || 'uz',
          role: u.role || 'Tourist',
          preferredInterests: 'History, Silk Road, Food',
          preferredStyle: 'Comfort',
          preferredTransport: 'High-speed Afrosiyob Train',
          savedPlacesCount: 4,
          tripsCount: 2,
          avatarUrl: u.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80'
        };
      } catch {}
    }
    return null;
  },

  // Destinations & Places
  async getDestinations(): Promise<Destination[]> {
    try {
      const res = await customFetch(`${API_BASE_URL}/destinations`);
      if (res.ok) return await res.json();
    } catch (e) {
      console.warn('API destinations error, using fallback:', e);
    }
    return [
      {
        id: '1',
        name: 'Samarkand',
        region: 'Samarkand Region',
        description: 'The Pearl of the Silk Road, renowned for Registan Square, turquoise ribbed domes, and 2,750 years of history.',
        imageUrl: 'https://images.unsplash.com/photo-1628151015968-3a4429e9ef04?auto=format&fit=crop&w=1200&q=80',
        latitude: 39.6547,
        longitude: 66.9758,
        placesCount: 9,
        popularityScore: 99
      },
      {
        id: '2',
        name: 'Bukhara',
        region: 'Bukhara Region',
        description: 'A sacred UNESCO World Heritage city featuring the ancient Ark Citadel and Kalyan Minaret.',
        imageUrl: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=1200&q=80',
        latitude: 39.7747,
        longitude: 64.4286,
        placesCount: 7,
        popularityScore: 95
      },
      {
        id: '3',
        name: 'Khiva',
        region: 'Khorezm Region',
        description: 'The breathtaking open-air desert fortress of Ichan-Kala, preserved as an authentic oasis city.',
        imageUrl: 'https://images.unsplash.com/photo-1589182373726-e4f658ab50f0?auto=format&fit=crop&w=1200&q=80',
        latitude: 41.3783,
        longitude: 60.3639,
        placesCount: 6,
        popularityScore: 92
      },
      {
        id: '4',
        name: 'Tashkent',
        region: 'Tashkent City',
        description: 'The cosmopolitan capital uniting majestic metro stations, Chorsu Bazaar, and modern parks.',
        imageUrl: 'https://images.unsplash.com/photo-1569154941061-e231b4725ef1?auto=format&fit=crop&w=1200&q=80',
        latitude: 41.2995,
        longitude: 69.2401,
        placesCount: 8,
        popularityScore: 90
      },
      {
        id: '5',
        name: 'Tashkent Region',
        region: 'Tashkent Region (Bostanliq)',
        description: 'Scenic Western Tian Shan mountains, Amirsoy ski resort, turquoise Charvak reservoir, and alpine hiking peaks.',
        imageUrl: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80',
        latitude: 41.5644,
        longitude: 70.0125,
        placesCount: 5,
        popularityScore: 90
      },
      {
        id: '6',
        name: 'Fergana',
        region: 'Fergana Valley',
        description: 'The cradle of handicrafts, celebrated for Kokand Palace of Khudayar Khan, Margilan silk, and Rishtan ceramics.',
        imageUrl: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
        latitude: 40.3842,
        longitude: 71.7843,
        placesCount: 6,
        popularityScore: 88
      },
      {
        id: '7',
        name: 'Andijan',
        region: 'Andijan Region',
        description: 'Birthplace of Emperor Babur, famed for verdant gardens, Bogi Babur memorial park, and bustling craft bazaars.',
        imageUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80',
        latitude: 40.7821,
        longitude: 72.3442,
        placesCount: 4,
        popularityScore: 85
      },
      {
        id: '8',
        name: 'Namangan',
        region: 'Namangan Region',
        description: 'The City of Flowers and ancient Aksikent fortress, home to Chust master knife-makers and Afsonalar Vodiysi park.',
        imageUrl: 'https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?auto=format&fit=crop&w=1200&q=80',
        latitude: 40.9983,
        longitude: 71.6726,
        placesCount: 4,
        popularityScore: 84
      },
      {
        id: '9',
        name: 'Kashkadarya',
        region: 'Kashkadarya Region (Shahrisabz)',
        description: 'Birthplace of Amir Timur, housing monumental Ak-Saray Palace ruins, Dorut Tilavat, and mountain landscapes.',
        imageUrl: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=1200&q=80',
        latitude: 39.0558,
        longitude: 66.8286,
        placesCount: 5,
        popularityScore: 89
      },
      {
        id: '10',
        name: 'Surkhandarya',
        region: 'Surkhandarya Region (Termez)',
        description: 'Southern archaeological gateway with Buddhist stupas at Fayaz Tepe, Hakim at-Termizi, and Boysun canyons.',
        imageUrl: 'https://images.unsplash.com/photo-1518684079-3c830dcef090?auto=format&fit=crop&w=1200&q=80',
        latitude: 37.2242,
        longitude: 67.2783,
        placesCount: 5,
        popularityScore: 87
      },
      {
        id: '11',
        name: 'Navoiy',
        region: 'Navoiy Region (Nurata)',
        description: 'Alexander the Great Nur Fortress, Sarmishsay petroglyphs, Chashma sacred spring, and Aydarkul yurt camps.',
        imageUrl: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=1200&q=80',
        latitude: 40.0844,
        longitude: 65.3792,
        placesCount: 4,
        popularityScore: 83
      },
      {
        id: '12',
        name: 'Jizzakh',
        region: 'Jizzakh Region (Zaamin)',
        description: 'Known as Uzbek Switzerland, featuring pristine Zaamin pine forests, mountain canyons, and glass suspension bridge.',
        imageUrl: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1200&q=80',
        latitude: 39.9611,
        longitude: 68.3972,
        placesCount: 4,
        popularityScore: 86
      },
      {
        id: '13',
        name: 'Syrdarya',
        region: 'Syrdarya Region (Guliston)',
        description: 'The agricultural heart on Syr Darya River, renowned for sweetest melons, river eco-tourism, and tranquility.',
        imageUrl: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80',
        latitude: 40.4897,
        longitude: 68.7842,
        placesCount: 3,
        popularityScore: 80
      },
      {
        id: '14',
        name: 'Karakalpakstan',
        region: 'Republic of Karakalpakstan (Nukus)',
        description: 'Savitsky Russian Avant-Garde Museum, Moynaq Aral Sea ship graveyard, and ancient Chilpak Zoroastrian dakhmas.',
        imageUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80',
        latitude: 42.4619,
        longitude: 59.6166,
        placesCount: 6,
        popularityScore: 91
      }
    ];
  },

  async getPlaces(city?: string, category?: string, search?: string): Promise<Place[]> {
    try {
      const params = new URLSearchParams();
      if (city) params.append('city', city);
      if (category) params.append('category', category);
      if (search) params.append('search', search);

      const res = await customFetch(`${API_BASE_URL}/places?${params.toString()}`);
      if (res.ok) return await res.json();
    } catch (e) {
      console.warn('API places error, using fallback:', e);
    }
    return FALLBACK_PLACES;
  },

  async getPlacesPaged(filter: import('../types').PlaceFilterRequest = {}) {
    try {
      const params = new URLSearchParams();
      if (filter.city) params.append('city', filter.city);
      if (filter.search) params.append('search', filter.search);
      if (filter.categoryType !== undefined) params.append('categoryType', filter.categoryType.toString());
      if (filter.minPrice !== undefined) params.append('minPrice', filter.minPrice.toString());
      if (filter.maxPrice !== undefined) params.append('maxPrice', filter.maxPrice.toString());
      if (filter.minRating !== undefined) params.append('minRating', filter.minRating.toString());
      if (filter.sortBy) params.append('sortBy', filter.sortBy);
      if (filter.pageNumber) params.append('pageNumber', filter.pageNumber.toString());
      if (filter.pageSize) params.append('pageSize', filter.pageSize.toString());

      const res = await customFetch(`${API_BASE_URL}/places/paged?${params.toString()}`);
      if (res.ok) return await res.json();
    } catch (e) {
      console.warn('API getPlacesPaged error, using fallback:', e);
    }
    const all = await this.getPlaces(filter.city, undefined, filter.search);
    return {
      items: all,
      totalCount: all.length,
      totalPages: 1,
      pageNumber: filter.pageNumber || 1,
      pageSize: filter.pageSize || 10,
      hasPreviousPage: false,
      hasNextPage: false
    };
  },

  async getPlaceById(id: string): Promise<Place> {
    try {
      const res = await fetch(`${API_BASE_URL}/places/${id}`, { headers: getHeaders() });
      if (res.ok) return await res.json();
    } catch (e) {
      console.warn('API placeById error:', e);
    }
    const found = FALLBACK_PLACES.find((p) => p.id === id);
    return found || FALLBACK_PLACES[0];
  },

  async getNearbyPlaces(lat: number, lon: number, radiusKm: number = 5.0): Promise<NearbyPlace[]> {
    try {
      const res = await fetch(`${API_BASE_URL}/places/nearby`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ latitude: lat, longitude: lon, radiusKm })
      });
      if (res.ok) return await res.json();
    } catch (e) {
      console.warn('API nearby error, using local calculations:', e);
    }
    return FALLBACK_PLACES.map((p) => {
      const dKm = calculateHaversine(lat, lon, p.latitude, p.longitude);
      const dMeters = Math.round(dKm * 1000);
      return {
        id: p.id,
        name: p.name,
        category: p.categoryName,
        icon: 'landmark',
        latitude: p.latitude,
        longitude: p.longitude,
        distanceMeters: dMeters,
        formattedDistance: dMeters < 1000 ? `${dMeters} m` : `${dKm.toFixed(1)} km`,
        imageUrl: p.imageUrl,
        rating: p.rating,
        ticketPriceUzs: p.ticketPriceUzs,
        estimatedWalkTime: `${Math.max(2, Math.round(dKm * 13))} min walk`
      };
    }).sort((a, b) => a.distanceMeters - b.distanceMeters);
  },

  async getReviews(placeId: string): Promise<Review[]> {
    try {
      const res = await fetch(`${API_BASE_URL}/places/${placeId}/reviews`, { headers: getHeaders() });
      if (res.ok) return await res.json();
    } catch (e) {
      console.warn('API reviews error:', e);
    }
    return [
      {
        id: 'r1',
        placeId,
        userName: 'Alexander Miller',
        touristCountry: 'Germany',
        rating: 5,
        comment: 'Standing in Registan Square at sunset is an unforgettable emotional experience. The tilework is unmatched anywhere in the world! Safar AI audio guide made the history come alive.',
        createdAt: '2026-08-20T14:30:00Z'
      },
      {
        id: 'r2',
        placeId,
        userName: 'Elena Rostova',
        touristCountry: 'Russia',
        rating: 5,
        comment: 'Удивительная красота и величие! ИИ гид рассказал потрясающие факты про тигров на медресе Шердор.',
        createdAt: '2026-08-19T10:15:00Z'
      }
    ];
  },

  async addReview(placeId: string, rating: number, comment: string): Promise<Review> {
    try {
      const res = await fetch(`${API_BASE_URL}/places/${placeId}/reviews`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ placeId, rating, comment })
      });
      if (res.ok) return await res.json();
    } catch (e) {
      console.warn('API addReview error:', e);
    }
    return {
      id: 'r-' + Date.now(),
      placeId,
      userName: 'Alexander Miller',
      touristCountry: 'Germany',
      rating,
      comment,
      createdAt: new Date().toISOString()
    };
  },

  // AI Services
  async planTrip(params: {
    destination: string;
    days: number;
    budgetUzs: number;
    interests: string;
    language: string;
    travelStyle: string;
    transportation: string;
  }): Promise<AiTripPlan> {
    try {
      const res = await fetch(`${API_BASE_URL}/ai/plan-trip`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(params)
      });
      if (res.ok) return await res.json();
    } catch (e) {
      console.warn('API plan-trip error, using local smart generator:', e);
    }
    // High quality local fallback plan
    const budget = params.budgetUzs || 1000000;
    return {
      tripId: 'trip-' + Date.now(),
      title: `${params.days}-Day ${params.destination} ${params.travelStyle} Journey`,
      destinationName: params.destination,
      numberOfDays: params.days,
      totalBudgetUzs: budget,
      estimatedSpentUzs: Math.round(budget * 0.85),
      totalDistanceKm: 11.8,
      aiSummary: `SAFAR AI generated this customized itinerary for ${params.days} day(s) in ${params.destination}. It combines world-famous Timurid monuments (Registan, Gur-e-Amir, Shah-i-Zinda) with traditional culinary stops and cultural craft workshops.`,
      budgetBreakdown: {
        transportUzs: Math.round(budget * 0.2),
        foodUzs: Math.round(budget * 0.35),
        ticketsUzs: Math.round(budget * 0.25),
        otherUzs: Math.round(budget * 0.05),
        totalEstimatedUzs: Math.round(budget * 0.85),
        remainingUzs: Math.round(budget * 0.15)
      },
      days: [
        {
          dayNumber: 1,
          title: 'Heart of the Timurid Empire & Silk Road Wonders',
          summary: 'A curated route through central Samarkand exploring Registan Square, authentic osh lunch, and Bibi-Khanym.',
          activities: [
            {
              order: 1,
              timeSlot: '09:00 - 10:30',
              placeId: 'p1',
              activityTitle: 'Explore Registan Square',
              description: 'Marvel at the monumental three madrasahs and the pure leaf gold dome of Tilla-Kori.',
              latitude: 39.6547,
              longitude: 66.9758,
              durationMinutes: 90,
              distanceFromPreviousKm: 0,
              estimatedCostUzs: 50000,
              transitMode: 'Walking',
              imageUrl: 'https://images.unsplash.com/photo-1628151015968-3a4429e9ef04?auto=format&fit=crop&w=1200&q=80'
            },
            {
              order: 2,
              timeSlot: '11:00 - 12:15',
              placeId: 'p2',
              activityTitle: "Visit Gur-e-Amir (Timur's Mausoleum)",
              description: 'Stand before the dark jade headstone of Amir Timur beneath the soaring 64-ribbed azure dome.',
              latitude: 39.6486,
              longitude: 66.9691,
              durationMinutes: 60,
              distanceFromPreviousKm: 0.9,
              estimatedCostUzs: 40000,
              transitMode: 'Walking',
              imageUrl: 'https://images.unsplash.com/photo-1589182373726-e4f658ab50f0?auto=format&fit=crop&w=1200&q=80'
            },
            {
              order: 3,
              timeSlot: '12:45 - 14:00',
              activityTitle: 'Authentic Samarkand Osh Lunch',
              description: 'Experience fresh wood-fired yellow carrot plov with spicy achichuk salad and green tea at Osh Markazi.',
              latitude: 39.661,
              longitude: 66.972,
              durationMinutes: 60,
              distanceFromPreviousKm: 1.2,
              estimatedCostUzs: 75000,
              transitMode: 'Walking',
              imageUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1000&q=80'
            },
            {
              order: 4,
              timeSlot: '14:30 - 16:00',
              placeId: 'p4',
              activityTitle: 'Bibi-Khanym Mosque & Siyob Bazaar',
              description: "Walk inside the giant cathedral mosque commissioned by Timur, then taste dried fruits and hot non at Siyob Bazaar.",
              latitude: 39.6583,
              longitude: 66.9794,
              durationMinutes: 90,
              distanceFromPreviousKm: 0.8,
              estimatedCostUzs: 35000,
              transitMode: 'Walking',
              imageUrl: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=1200&q=80'
            }
          ]
        },
        {
          dayNumber: 2,
          title: 'Sacred Blue Avenues, Astronomy & Ancient Crafts',
          summary: 'Journey into the ethereal blue corridor of Shah-i-Zinda, Ulugh Beg Observatory, and Konigil Silk Paper village.',
          activities: [
            {
              order: 1,
              timeSlot: '09:00 - 10:45',
              placeId: 'p3',
              activityTitle: 'Shah-i-Zinda Royal Necropolis',
              description: 'Climb the sacred steps and admire 14th-century lapis lazuli and cobalt glazed mosaic facades.',
              latitude: 39.6644,
              longitude: 66.9877,
              durationMinutes: 75,
              distanceFromPreviousKm: 1.4,
              estimatedCostUzs: 40000,
              transitMode: 'Taxi',
              imageUrl: 'https://images.unsplash.com/photo-1569154941061-e231b4725ef1?auto=format&fit=crop&w=1200&q=80'
            },
            {
              order: 2,
              timeSlot: '11:15 - 12:30',
              placeId: 'p6',
              activityTitle: 'Ulugh Beg Observatory',
              description: 'See the giant subterranean 40m radius marble sextant that charted 1,018 stars in 1437.',
              latitude: 39.6747,
              longitude: 67.0061,
              durationMinutes: 60,
              distanceFromPreviousKm: 2.1,
              estimatedCostUzs: 35000,
              transitMode: 'Taxi',
              imageUrl: 'https://images.unsplash.com/photo-1589182373726-e4f658ab50f0?auto=format&fit=crop&w=1200&q=80'
            },
            {
              order: 3,
              timeSlot: '14:00 - 16:30',
              placeId: 'p8',
              activityTitle: 'Konigil Silk Paper Eco-Village',
              description: 'Watch waterwheels and master artisans revive the 1,300-year-old art of manual mulberry silk paper making.',
              latitude: 39.6601,
              longitude: 67.038,
              durationMinutes: 90,
              distanceFromPreviousKm: 3.8,
              estimatedCostUzs: 25000,
              transitMode: 'Taxi',
              imageUrl: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=1200&q=80'
            }
          ]
        }
      ]
    };
  },

  async chatWithAi(
    message: string,
    language: string = 'en',
    contextPlace?: string,
    persona: string = 'guide',
    history?: { role: string; content: string }[],
    provider: string = 'gemini'
  ) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 35000);

    try {
      const res = await fetch(`${API_BASE_URL}/ai/chat`, {
        method: 'POST',
        headers: getHeaders(),
        signal: controller.signal,
        body: JSON.stringify({
          message,
          language,
          contextPlaceName: contextPlace,
          persona,
          history,
          provider
        })
      });
      clearTimeout(timeoutId);
      if (res.ok) return await res.json();
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData?.error || errData?.message || `AI server xatosi (${res.status})`);
    } catch (e: any) {
      clearTimeout(timeoutId);
      console.warn('API chat error:', e);
      throw new Error(
        e?.name === 'AbortError'
          ? "AI javobi kechikdi. Iltimos, qayta urinib ko'ring."
          : (e?.message || "AI xizmatiga ulanib bo'lmadi. Server ishlayotganini tekshiring.")
      );
    }
  },

  async translateText(text: string, source: string, target: string) {
    const cleanText = (text || '').trim();
    if (!cleanText) {
      throw new Error('Tarjima uchun matn kiriting.');
    }

    // 1. Try Backend Web API (uses MyMemory + Gemini + Phrasebook)
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(`${API_BASE_URL}/ai/translate`, {
        method: 'POST',
        headers: getHeaders(),
        signal: controller.signal,
        body: JSON.stringify({ text: cleanText, sourceLanguage: source, targetLanguage: target })
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        if (
          data?.translatedText &&
          (source === target || data.translatedText.trim().toLowerCase() !== cleanText.toLowerCase())
        ) {
          return data;
        }
      }
    } catch (e) {
      clearTimeout(timeoutId);
      console.warn('Backend translate API error:', e);
    }

    // 2. Direct MyMemory fallback if explicit source != auto
    if (source !== 'auto' && source !== target) {
      try {
        const nRes = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(cleanText)}&langpair=${source}|${target}`);
        if (nRes.ok) {
          const nData = await nRes.json();
          const rawTrans = nData?.responseData?.translatedText;
          if (rawTrans) {
            const parser = new DOMParser();
            const dom = parser.parseFromString(`<!doctype html><body>${rawTrans}`, 'text/html');
            const trans = (dom.body.textContent || rawTrans).trim();
            if (trans && trans.toLowerCase() !== cleanText.toLowerCase()) {
              return {
                originalText: cleanText,
                translatedText: trans,
                sourceLanguage: source,
                targetLanguage: target,
                phoneticPronunciation: `Pronounce: ${trans}`
              };
            }
          }
        }
      } catch {
        // Handled below
      }
    }

    throw new Error("Tarjima xizmati vaqtincha javob bermadi. Qayta urinib ko'ring.");
  },

  async recognizeVision(lat?: number, lon?: number) {
    try {
      const res = await fetch(`${API_BASE_URL}/ai/vision`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ userLatitude: lat, userLongitude: lon })
      });
      if (res.ok) return await res.json();
    } catch (e) {
      console.warn('API vision error:', e);
    }
    return {
      isRecognized: true,
      placeId: 'p1',
      recognizedName: 'Registan Square (Sher-Dor & Tilla-Kori Madrasahs)',
      localName: 'Registon Maydoni',
      category: 'Historical Landmark',
      confidence: 0.988,
      shortDescription: 'The heart of ancient Samarkand, flanked by three colossal 15th-17th century madrasahs.',
      interestingFacts: [
        'Sher-Dor Madrasah features rare sun-tiger mosaics defying traditional Islamic aniconism.',
        'Tilla-Kori Madrasah dome contains 5 kg of pure gold leafing.',
        'Ulugh Beg personally lectured mathematics and astronomy here.'
      ],
      audioGuideScript: 'Welcome to Registan Square. Standing before you are three monumental madrasahs framing this historic plaza. Observe the ferocious solar tigers on Sher-Dor Madrasah to your right.',
      imageUrl: 'https://images.unsplash.com/photo-1628151015968-3a4429e9ef04?auto=format&fit=crop&w=1200&q=80',
      latitude: 39.6547,
      longitude: 66.9758
    };
  },

  async calculateRoute(startLat: number, startLon: number, endLat: number, endLon: number): Promise<RouteCalculation> {
    try {
      const res = await fetch(`${API_BASE_URL}/routes/calculate`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          startLatitude: startLat,
          startLongitude: startLon,
          endLatitude: endLat,
          endLongitude: endLon
        })
      });
      if (res.ok) return await res.json();
    } catch (e) {
      console.warn('API route calculate error:', e);
    }
    const directKm = calculateHaversine(startLat, startLon, endLat, endLon);
    const roadKm = Math.max(0.2, Math.round(directKm * 1.25 * 10) / 10);
    const walkM = Math.max(2, Math.round(roadKm * 13.3));
    const carM = Math.max(3, Math.round(roadKm * 2.5));
    return {
      distanceKm: roadKm,
      bestMode: roadKm <= 1.8 ? 'Walking' : 'Taxi',
      options: [
        {
          mode: 'Walking',
          distanceKm: roadKm,
          formattedDistance: roadKm < 1 ? `${Math.round(roadKm * 1000)} m` : `${roadKm.toFixed(1)} km`,
          durationMinutes: walkM,
          formattedDuration: `${walkM} min`,
          estimatedCostUzs: 0,
          recommendationReason: 'Enjoy the scenic, landscaped Silk Road pedestrian boulevard.'
        },
        {
          mode: 'Taxi',
          distanceKm: roadKm,
          formattedDistance: `${roadKm.toFixed(1)} km`,
          durationMinutes: carM + 2,
          formattedDuration: `${carM + 2} min`,
          estimatedCostUzs: Math.round(6000 + roadKm * 2500),
          recommendationReason: 'Fast & convenient via Yandex Go or local city taxis.'
        },
        {
          mode: 'Car',
          distanceKm: roadKm,
          formattedDistance: `${roadKm.toFixed(1)} km`,
          durationMinutes: carM,
          formattedDuration: `${carM} min`,
          estimatedCostUzs: 10000,
          recommendationReason: 'Convenient if driving with personal or rental vehicle.'
        }
      ],
      waypoints: [
        { latitude: startLat, longitude: startLon, label: 'Start' },
        { latitude: (startLat * 2 + endLat) / 3, longitude: (startLon * 2 + endLon) / 3, label: 'Mid' },
        { latitude: endLat, longitude: endLon, label: 'End' }
      ]
    };
  },

  async getLiveTrains(from: string, to: string, date?: string) {
    try {
      const p = new URLSearchParams({ from, to });
      if (date) p.append('date', date);
      const res = await fetch(`${API_BASE_URL}/transport/trains/live?${p.toString()}`);
      if (res.ok) return await res.json();
    } catch (e) {
      console.warn('API live trains error:', e);
    }
    return null;
  },

  async getElektropoyezdRoutes() {
    try {
      const res = await fetch(`${API_BASE_URL}/transport/elektropoyezd/routes`);
      if (res.ok) return await res.json();
    } catch (e) {
      console.warn('API elektropoyezd routes error:', e);
    }
    return null;
  },

  async getLiveUsdRate(): Promise<{
    code: string;
    officialRate: number;
    bestBuyRate: number;
    bestSellRate: number;
    lastCheckedUtc: string;
    lastChangedUtc: string;
    source: string;
    isLive: boolean;
    errorMessage?: string | null;
  } | null> {
    try {
      const res = await fetch(`${API_BASE_URL}/currency/usd`, { cache: 'no-store' });
      if (res.ok) return await res.json();
    } catch (e) {
      console.warn('API live USD rate error:', e);
    }
    return null;
  },

  async getLiveCurrencyRates(): Promise<{
    isLive: boolean;
    source: string;
    lastCheckedUtc: string;
    lastSuccessUtc: string | null;
    errorMessage?: string | null;
    rates: Array<{
      code: string;
      name: string;
      rate: number;
      diff: number;
      trend: string;
      date: string;
      isLive: boolean;
    }>;
  } | null> {
    try {
      const res = await fetch(`${API_BASE_URL}/currency/rates`, { cache: 'no-store' });
      const data = await res.json().catch(() => null);
      if (res.ok || data) return data;
    } catch (e) {
      console.warn('API live currency rates error:', e);
    }
    return null;
  },

  async refreshCurrencyRates() {
    const res = await fetch(`${API_BASE_URL}/currency/refresh`, { method: 'POST' });
    return await res.json();
  },

  async getLiveNews(force = false): Promise<{
    isLive: boolean;
    isStale: boolean;
    lastUpdatedUtc: string;
    errorMessage?: string | null;
    items: Array<{
      id: string;
      title: string;
      summary: string;
      source: string;
      url: string;
      publishedAt: string;
      category: string;
      imageUrl?: string | null;
    }>;
  } | null> {
    try {
      const res = await fetch(`${API_BASE_URL}/news${force ? '?force=true' : ''}`, { cache: 'no-store' });
      const data = await res.json().catch(() => null);
      if (res.ok || data) return data;
    } catch (e) {
      console.warn('API live news error:', e);
    }
    return null;
  },

  async getAdminStats(): Promise<AdminStats> {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/dashboard`, { headers: getHeaders(), cache: 'no-store' });
      if (res.ok) return await res.json();
    } catch (e) {
      console.warn('API admin stats error:', e);
    }
    return {
      totalUsers: 0,
      activeTourists: 0,
      totalTripsGenerated: 0,
      totalAiRequests: 0,
      totalDestinations: 0,
      totalPlaces: 0,
      totalRevenueUzs: 0,
      touristCountries: [],
      topVisitedPlaces: [],
      languageDistribution: [],
      activityTimeline: []
    };
  }
};

// Fallback seed places for Samarkand
export const FALLBACK_PLACES: Place[] = [
  {
    id: 'p1',
    name: 'Registan Square',
    localName: 'Registon Maydoni',
    destinationName: 'Samarkand',
    categoryName: 'Historical Landmark',
    categoryType: 1,
    shortDescription: 'The heart of ancient Samarkand, flanked by three colossal madrasahs: Ulugh Beg, Sher-Dor, and Tilla-Kori.',
    detailedHistory: 'Registan was the public square of medieval Samarkand where crowds gathered for royal proclamations, public celebrations, and trade. The Ulugh Beg Madrasah was built between 1417–1420, Sher-Dor in 1636, and Tilla-Kori in 1660.',
    architectureDetails: 'Masterpiece of Islamic tilework featuring geometric azure majolica, monumental pishtaqs, and a trompe-l’œil pure gold dome inside Tilla-Kori.',
    interestingFacts: [
      'Sher-Dor Madrasah depicts Persian tigers chasing stags beneath rising human suns.',
      'Ulugh Beg personally taught astronomy to scholars in his madrasah.',
      'Tilla-Kori dome interior is coated with 5 kg of pure gold leafing.'
    ],
    latitude: 39.6547,
    longitude: 66.9758,
    address: 'Registan St, Samarkand',
    imageUrl: 'https://images.unsplash.com/photo-1628151015968-3a4429e9ef04?auto=format&fit=crop&w=1200&q=80',
    imageGallery: [
      'https://images.unsplash.com/photo-1628151015968-3a4429e9ef04?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=1200&q=80'
    ],
    ticketPriceUzs: 50000,
    openingHours: '08:00 - 20:00',
    recommendedVisitDurationMinutes: 90,
    rating: 4.98,
    reviewCount: 342,
    audioGuideScript: 'Welcome to Registan Square, the beating heart of the Timurid Empire. Standing before you are three magnificent madrasahs framing this historic plaza. Look closely at Sher-Dor on your right—observe the ferocious solar tigers emblazoned across its turquoise facade.',
    isMustVisit: true
  },
  {
    id: 'p2',
    name: 'Gur-e-Amir Mausoleum',
    localName: "Go'ri Amir Maqbarasi",
    destinationName: 'Samarkand',
    categoryName: 'Historical Landmark',
    categoryType: 1,
    shortDescription: 'The monumental resting place of Amir Timur (Tamerlane), crowned by a soaring 64-ribbed turquoise dome.',
    detailedHistory: 'Constructed starting in 1403 after the unexpected death of Timur’s grandson Muhammad Sultan. Served as the architectural prototype for the Taj Mahal in India.',
    architectureDetails: 'Features a 36-meter high 64-ribbed fluted azure dome, intricately carved onyx dado paneling, and an exquisite dark nephrite jade headstone.',
    interestingFacts: [
      'Timur’s tomb is carved from a single block of dark green nephrite jade.',
      'The ribbed dome can be spotted shimmering across Samarkand from miles away.'
    ],
    latitude: 39.6486,
    longitude: 66.9691,
    address: '1/4 Bustonsaroy St, Samarkand',
    imageUrl: 'https://images.unsplash.com/photo-1589182373726-e4f658ab50f0?auto=format&fit=crop&w=1200&q=80',
    imageGallery: ['https://images.unsplash.com/photo-1589182373726-e4f658ab50f0?auto=format&fit=crop&w=1200&q=80'],
    ticketPriceUzs: 40000,
    openingHours: '09:00 - 19:00',
    recommendedVisitDurationMinutes: 60,
    rating: 4.94,
    reviewCount: 210,
    audioGuideScript: 'You are entering Gur-e-Amir, Persian for "Tomb of the King". Beneath this soaring ribbed dome rests Amir Timur, the conqueror who united vast expanses of Central Asia.',
    isMustVisit: true
  },
  {
    id: 'p3',
    name: 'Shah-i-Zinda Necropolis',
    localName: 'Shohi Zinda Majmuasi',
    destinationName: 'Samarkand',
    categoryName: 'Religious Site',
    categoryType: 3,
    shortDescription: 'An ethereal avenue of turquoise and cobalt-domed royal mausoleums spanning the 11th to 15th centuries.',
    detailedHistory: 'Shah-i-Zinda translates to "The Living King", referring to Kusam ibn Abbas, a cousin of the Prophet Muhammad who brought Islam to Central Asia.',
    architectureDetails: 'Showcases the highest pinnacle of Islamic ceramic tilework, terracotta reliefs, and multi-layered lapis lazuli mosaics.',
    interestingFacts: [
      'Local folklore says counting the entrance steps accurately on the way up and down brings blessings.',
      'No two mausoleums along the blue alley share identical tile patterns.'
    ],
    latitude: 39.6644,
    longitude: 66.9877,
    address: 'Shah-i-Zinda St, Samarkand',
    imageUrl: 'https://images.unsplash.com/photo-1569154941061-e231b4725ef1?auto=format&fit=crop&w=1200&q=80',
    imageGallery: ['https://images.unsplash.com/photo-1569154941061-e231b4725ef1?auto=format&fit=crop&w=1200&q=80'],
    ticketPriceUzs: 40000,
    openingHours: '08:30 - 19:30',
    recommendedVisitDurationMinutes: 75,
    rating: 4.97,
    reviewCount: 289,
    audioGuideScript: 'Step into the magical blue corridor of Shah-i-Zinda. Look around you at the walls: every single tile was hand-fired over 600 years ago using pulverized lapis lazuli and cobalt glazes.',
    isMustVisit: true
  },
  {
    id: 'p4',
    name: 'Bibi-Khanym Mosque',
    localName: 'Bibi Xonim Masjidi',
    destinationName: 'Samarkand',
    categoryName: 'Historical Landmark',
    categoryType: 1,
    shortDescription: 'Once the largest cathedral mosque in the Islamic world, commissioned by Amir Timur in 1399.',
    detailedHistory: 'Built with 95 captured war elephants and master stonemasons brought from India and Persia. Named after Timur’s beloved empress, Saray Mulk Khanum.',
    architectureDetails: 'Monumental 35m pishtaq portal and colossal central courtyard with an outdoor marble Quran stand.',
    interestingFacts: [
      'In the courtyard sits a giant carved marble Quran stand sculpted for the ancient Uthman Quran.',
      'Timur supervised construction personally upon returning from India.'
    ],
    latitude: 39.6583,
    longitude: 66.9794,
    address: 'Bibikhonim St, Samarkand',
    imageUrl: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=1200&q=80',
    imageGallery: ['https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=1200&q=80'],
    ticketPriceUzs: 35000,
    openingHours: '08:00 - 19:00',
    recommendedVisitDurationMinutes: 50,
    rating: 4.88,
    reviewCount: 175,
    audioGuideScript: 'Behold Bibi-Khanym Mosque! When completed in 1404, contemporaries wrote that its dome seemed to duplicate the celestial heavens.',
    isMustVisit: true
  },
  {
    id: 'p5',
    name: 'Siyob Bazaar',
    localName: 'Siyob Bozori',
    destinationName: 'Samarkand',
    categoryName: 'Bazaar & Shopping',
    categoryType: 8,
    shortDescription: 'The ancient vibrant trading bazaar located directly next to Bibi-Khanym Mosque, bursting with spices, dried fruits, and Samarkand non.',
    detailedHistory: 'Active for over 600 years along the Silk Road caravan routes. Traders assemble daily to sell mountain nuts, saffron, pomegranates, and tandir flatbread.',
    architectureDetails: 'Sprawling covered bazaar under open archways with dedicated rows for spice masters, dried fruits, and bakeries.',
    interestingFacts: [
      'Samarkand non (flatbread) is baked in clay ovens and can stay fresh for months.',
      'Sellers warmly offer travelers tastes of sweet dried apricots and almonds.'
    ],
    latitude: 39.6595,
    longitude: 66.9812,
    address: 'Bibikhonim St, Samarkand',
    imageUrl: 'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=1200&q=80',
    imageGallery: ['https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=1200&q=80'],
    ticketPriceUzs: 0,
    openingHours: '07:00 - 19:00',
    recommendedVisitDurationMinutes: 60,
    rating: 4.91,
    reviewCount: 412,
    audioGuideScript: 'Welcome to the bustling aromas and vibrant colors of Siyob Bazaar. You can smell fresh roasted cumin, dried figs, mountain honey, and hot tandir bread.',
    isMustVisit: true
  },
  {
    id: 'p6',
    name: 'Ulugh Beg Observatory',
    localName: "Ulug'bek Rasadxonasi",
    destinationName: 'Samarkand',
    categoryName: 'Museum',
    categoryType: 2,
    shortDescription: 'The monumental 15th-century astronomical observatory that charted 1,018 stars centuries before European telescopes.',
    detailedHistory: 'Erected in the 1420s by astronomer-king Ulugh Beg. With his giant subterranean sextant, he calculated the solar year to within 25 seconds of modern satellites.',
    architectureDetails: 'Preserved subterranean curved double arc of the 40m radius marble meridian sextant dug deep into the rock hill.',
    interestingFacts: [
      'Ulugh Beg calculated the Earth’s axial tilt with pinpoint accuracy in 1437.',
      'A crater on the Moon is named in his honor.'
    ],
    latitude: 39.6747,
    longitude: 67.0061,
    address: 'Toshkent Yoli St, Samarkand',
    imageUrl: 'https://images.unsplash.com/photo-1589182373726-e4f658ab50f0?auto=format&fit=crop&w=1200&q=80',
    imageGallery: ['https://images.unsplash.com/photo-1589182373726-e4f658ab50f0?auto=format&fit=crop&w=1200&q=80'],
    ticketPriceUzs: 35000,
    openingHours: '09:00 - 18:00',
    recommendedVisitDurationMinutes: 45,
    rating: 4.82,
    reviewCount: 145,
    audioGuideScript: 'You are standing at the forefront of medieval astronomy. Here, Ulugh Beg directed the most sophisticated observatory of his era.',
    isMustVisit: true
  },
  {
    id: 'p7',
    name: 'Konigil Meros Silk Paper Mill',
    localName: "Konigil Meros Qog'oz Fabrikasi",
    destinationName: 'Samarkand',
    categoryName: 'Craft Village & Nature',
    categoryType: 11,
    shortDescription: 'An idyllic eco-village and restored watermill reviving the 8th-century art of manual mulberry paper making.',
    detailedHistory: 'After 751 AD, Chinese papermakers revealed their secrets in Samarkand. Samarkand silk paper became famous worldwide for lasting over 1,000 years.',
    architectureDetails: 'Picturesque gardens along Siab River with running streams, waterwheels, clay drying rooms, and pottery workshops.',
    interestingFacts: [
      'Paper is made from inner bark of mulberry trees and polished with agate stone until silky smooth.',
      'Documents on this paper are naturally insect-proof.'
    ],
    latitude: 39.6601,
    longitude: 67.038,
    address: 'Konigil Village, Samarkand suburbs',
    imageUrl: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=1200&q=80',
    imageGallery: ['https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=1200&q=80'],
    ticketPriceUzs: 25000,
    openingHours: '09:00 - 18:00',
    recommendedVisitDurationMinutes: 90,
    rating: 4.93,
    reviewCount: 204,
    audioGuideScript: 'Listen to the tranquil splash of the ancient watermill here in Konigil village. Watch master artisans lift delicate paper screens out of river water.',
    isMustVisit: true
  }
];

function calculateHaversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}
