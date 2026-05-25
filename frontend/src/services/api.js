// frontend/src/services/api.js
import axios from 'axios';
import toast from 'react-hot-toast';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// ─── REQUEST INTERCEPTOR ─────────────────────────────────
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ─── RESPONSE INTERCEPTOR ────────────────────────────────
api.interceptors.response.use(
  (response) => response,

  (error) => {
    const status  = error.response?.status;
    const data    = error.response?.data;
    const message = data?.message || '';
    const code    = data?.code    || '';

    if (!error.response) {
      toast.error('Server not reachable. Please check your connection.');
      return Promise.reject(error);
    }

    if (status === 401) {
      localStorage.removeItem('token');

      // ✅ FIX: if the caller marked this request as guest-safe
      //    (skipAuthRedirect: true), don't redirect — just let the
      //    caller handle the 401 silently (e.g. hide the comment form).
      if (error.config?.skipAuthRedirect) {
        return Promise.reject(error);
      }

      const isAuthPage = ['/login', '/register', '/forgot-password'].some(
        (path) => window.location.pathname.startsWith(path)
      );
      if (!isAuthPage) {
        toast.error('Session expired. Please log in again.');
        window.location.href = '/login';
      }
      return Promise.reject(error);
    }

    if (status === 403) {
      if (code === 'ACCOUNT_DEACTIVATED') {
        return Promise.reject(error);
      }

      const isHardBlocked =
        message.toLowerCase().includes('suspended') ||
        message.toLowerCase().includes('deleted');

      if (isHardBlocked) {
        localStorage.removeItem('token');
        toast.error(message);
        window.location.href = '/login';
      } else {
        toast.error(message || 'You do not have permission to do that.');
      }

      return Promise.reject(error);
    }

    if (status === 404) {
      return Promise.reject(error);
    }

    if (status >= 500) {
      toast.error('Something went wrong on our end. Please try again.');
      return Promise.reject(error);
    }

    return Promise.reject(error);
  }
);

//
// ─── AUTH API ─────────────────────────────────────────────
//
export const authAPI = {
  register: (userData) => api.post('/auth/register', userData),

  login: (credentials) => api.post('/auth/login', credentials),

  getProfile: () => api.get('/auth/profile'),

  reactivate: (email, password) =>
    api.patch('/auth/reactivate', { email, password }),
};

//
// ─── ISSUES API ───────────────────────────────────────────
//
export const issuesAPI = {
  create: (formData) =>
    api.post('/issues', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),

  getMyReports: () => api.get('/issues/my-reports'),

  getNearby: (lng, lat, maxDistance = 5000) =>
    api.get('/issues/nearby', { params: { lng, lat, maxDistance } }),

  getInBounds: (bounds) =>
    api.get('/issues/bounds', { params: bounds }),

  getById: (id) => api.get(`/issues/${id}`),

  updateStatus: (id, data) =>
    api.put(`/issues/${id}/status`, data),

  upvote: (id) =>
    api.post(`/issues/${id}/upvote`),

  getStats: () =>
    api.get('/issues/stats/summary'),

  checkDuplicate: (lng, lat, category) =>
    api.get('/issues/check-duplicate', {
      params: { lng, lat, category }
    }),

  deleteIssue: (id) => api.delete(`/issues/${id}`),

  getShareURL: (id) =>
    `${window.location.origin}/issue/${id}`,
};

//
// ─── PRIVACY API ──────────────────────────────────────────
//
export const privacyAPI = {
  reactivateAccount: (email, password) =>
    api.post('/auth/reactivate', { email, password }),

  deactivateAccount: () =>
    api.put('/auth/privacy/deactivate'),

  deleteAccount: () =>
    api.delete('/auth/privacy/account'),

  updateAnonymousMode: () =>
    api.put('/auth/privacy/anonymous'),

  downloadData: () =>
    api.get('/users/download-data'),
};

//
// ─── USERS API ───────────────────────────────────────────
//
export const usersAPI = {
  search: (query) =>
    api.get(`/users/search?q=${encodeURIComponent(query)}`),
};

//
// ─── ADMIN API ────────────────────────────────────────────
//
export const adminAPI = {
  getUsers: () => api.get('/admin/users'),

  approveAuthority: (userId) =>
    api.put(`/admin/users/${userId}/approve`),

  suspendUser: (userId) =>
    api.put(`/admin/users/${userId}/suspend`),

  deleteIssue: (issueId) =>
    api.delete(`/admin/issues/${issueId}`),

  getStats: () => api.get('/admin/stats')
};

//
// ─── NOTIFICATIONS API ────────────────────────────────────
//
export const notificationsAPI = {
  getAll: () => api.get('/notifications'),

  getUnreadCount: () =>
    api.get('/notifications/unread-count'),

  markAsRead: (id) =>
    api.put(`/notifications/${id}/read`),

  markAllAsRead: () =>
    api.put('/notifications/mark-all-read'),

  delete: (id) =>
    api.delete(`/notifications/${id}`),
};

//
// ─── COMMENTS API ───────────────────────────────────────────
//
export const commentsAPI = {
  // ✅ FIX: mark as skipAuthRedirect so guests can view comments
  //    without being redirected to /login on 401.
  getForIssue: (issueId, sort = 'latest') =>
    api.get(`/issues/${issueId}/comments?sort=${sort}`, { skipAuthRedirect: true }),

  add: (issueId, data) =>
    api.post(`/issues/${issueId}/comments`, data),

  toggleLike: (issueId, commentId) =>
    api.post(`/issues/${issueId}/comments/${commentId}/like`),

  togglePin: (issueId, commentId) =>
    api.post(`/issues/${issueId}/comments/${commentId}/pin`),

  delete: (issueId, commentId) =>
    api.delete(`/issues/${issueId}/comments/${commentId}`),

  sendTyping: (issueId, isTyping) =>
    api.post(`/issues/${issueId}/comments/typing`, { isTyping }),
};

export default api;