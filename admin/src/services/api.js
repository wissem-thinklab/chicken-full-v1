// Base API configuration
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3660/api';

// API service class
class AdminApiService {
  constructor() {
    this.baseURL = API_BASE_URL;
    this.token = null;
  }

  // Set authentication token
  setToken(token) {
    this.token = token;
  }

  // Get authentication headers
  getHeaders() {
    const headers = {
      'Content-Type': 'application/json',
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    return headers;
  }

  // Generic request method
  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const config = {
      headers: this.getHeaders(),
      ...options,
    };

    try {
      const response = await fetch(url, config);
      
      // Handle 401 Unauthorized
      if (response.status === 401) {
        this.handleUnauthorized();
        throw new Error('Session expired. Please login again.');
      }

      // Handle other HTTP errors
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  // Handle unauthorized access
  handleUnauthorized() {
    // Clear stored auth data
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminData');
    this.token = null;
    
    // Redirect to login (you might want to use React Router for this)
    window.location.href = '/login';
  }

  // HTTP methods
  async get(endpoint, params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const url = queryString ? `${endpoint}?${queryString}` : endpoint;
    return this.request(url);
  }

  async post(endpoint, data = {}) {
    return this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async put(endpoint, data = {}) {
    return this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async delete(endpoint) {
    return this.request(endpoint, {
      method: 'DELETE',
    });
  }

  // Admin API endpoints

  // Users
  async getUsers(params = {}) {
    return this.get('/admin/users', params);
  }

  async blockUser(userId) {
    return this.post(`/admin/users/${userId}/block`);
  }

  async unblockUser(userId) {
    return this.post(`/admin/users/${userId}/unblock`);
  }

  async deleteUser(userId) {
    return this.delete(`/admin/users/${userId}`);
  }

  // Games
  async getGames(params = {}) {
    return this.get('/admin/games', params);
  }

  async updateGame(gameId, data) {
    return this.put(`/admin/games/${gameId}`, data);
  }

  async deleteGame(gameId) {
    return this.delete(`/admin/games/${gameId}`);
  }

  // Statistics
  async getStats(params = {}) {
    return this.get('/admin/stats', params);
  }
}

// Create singleton instance
const adminApi = new AdminApiService();

// Initialize with stored token if available
const storedToken = localStorage.getItem('adminToken');
if (storedToken) {
  adminApi.setToken(storedToken);
}

export default adminApi;
