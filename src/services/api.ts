import axios, { AxiosInstance, AxiosError } from 'axios';

// Use relative URL for API calls to work with both localhost and ngrok
// Webpack dev server will proxy /api requests to http://localhost:5000
const API_BASE_URL = '/api';

const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // Important for session-based auth
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      // Only redirect if not already on login page and not checking auth
      const isLoginPage = window.location.pathname === '/login';
      const isAuthCheck = error.config?.url?.includes('/auth/user');
      
      if (!isLoginPage && !isAuthCheck) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (username: string, password: string, rememberMe: boolean = false) =>
    api.post('/auth/login', { username, password, remember_me: rememberMe }),
  logout: () => api.post('/auth/logout'),
  getCurrentUser: () => api.get('/auth/user'),
};

// Products API
export const productsAPI = {
  getAll: () => api.get('/products'),
  create: (product: any) => api.post('/products', product),
  update: (id: number, product: any) => api.put(`/products/${id}`, product),
  delete: (id: number) => api.delete(`/products/${id}`),
};

// Sales API
export const salesAPI = {
  getAll: () => api.get('/sales'),
  create: (sale: any) => api.post('/sales', sale),
  getHistory: () => api.get('/sales/history'),
};

// Reports API
export const reportsAPI = {
  getSalesReport: (period: string) => api.get(`/reports/sales?period=${period}`),
  getProfitsReport: () => api.get('/reports/profits'),
  downloadSalesPDF: (period: string) => 
    api.get(`/reports/sales/pdf?period=${period}`, { responseType: 'blob' }),
  downloadProfitsPDF: () => 
    api.get('/reports/profits/pdf', { responseType: 'blob' }),
};

// Admin API
export const adminAPI = {
  getUsers: () => api.get('/admin/users'),
  createUser: (user: any) => api.post('/admin/users', user),
  deleteUser: (id: number) => api.delete(`/admin/users/${id}`),
  changePassword: (userId: number, newPassword: string) =>
    api.put(`/admin/users/${userId}/password`, { new_password: newPassword }),
  getPermissions: () => api.get('/admin/permissions'),
  getUserPermissions: (userId: number) => api.get(`/admin/permissions/${userId}`),
  updatePermissions: (userId: number, permissions: number[]) =>
    api.put(`/admin/permissions/${userId}`, { permission_ids: permissions }),
  getLogs: (page: number = 1) => api.get(`/admin/logs?limit=100`),
  getDashboardStats: () => api.get('/admin/dashboard'),
  getSettings: () => api.get('/admin/settings'),
  updateSetting: (key: string, value: string) =>
    api.put(`/admin/settings/${key}`, { value }),
};

export default api;

