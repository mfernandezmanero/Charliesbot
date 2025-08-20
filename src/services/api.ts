import axios from 'axios'

export const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
})

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// API endpoints
export const authAPI = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  register: (name: string, email: string, password: string) =>
    api.post('/auth/register', { name, email, password }),
  me: () => api.get('/auth/me'),
  updateProfile: (data: any) => api.put('/auth/profile', data),
  changePassword: (oldPassword: string, newPassword: string) =>
    api.put('/auth/password', { oldPassword, newPassword }),
}

export const dataSourceAPI = {
  uploadPDF: (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post('/data-source/pdf', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  crawlURL: (url: string) =>
    api.post('/data-source/url', { url }),
  getDocuments: () => api.get('/data-source/documents'),
  deleteDocument: (id: string) => api.delete(`/data-source/documents/${id}`),
  processDocument: (id: string) => api.post(`/data-source/documents/${id}/process`),
}

export const appearanceAPI = {
  getSettings: () => api.get('/appearance/settings'),
  updateSettings: (settings: any) => api.put('/appearance/settings', settings),
  uploadAvatar: (file: File) => {
    const formData = new FormData()
    formData.append('avatar', file)
    return api.post('/appearance/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  resetSettings: () => api.post('/appearance/reset'),
}

export const playgroundAPI = {
  sendMessage: (message: string, context?: any) =>
    api.post('/playground/chat', { message, context }),
  getSettings: () => api.get('/playground/settings'),
  updateSettings: (settings: any) => api.put('/playground/settings', settings),
}

export const conversationAPI = {
  getLogs: (page: number = 1, limit: number = 20) =>
    api.get(`/conversations?page=${page}&limit=${limit}`),
  getConversation: (id: string) => api.get(`/conversations/${id}`),
  exportLogs: () => api.get('/conversations/export', { responseType: 'blob' }),
}

export const integrationAPI = {
  getWidgetCode: () => api.get('/integration/widget'),
  getWebpageCode: () => api.get('/integration/webpage'),
  getSearchCode: () => api.get('/integration/search'),
  updateIntegrationSettings: (settings: any) =>
    api.put('/integration/settings', settings),
}