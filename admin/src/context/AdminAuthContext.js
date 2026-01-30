import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

// Create context
const AdminAuthContext = createContext();

// Custom hook
export const useAdminAuth = () => {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  }
  return context;
};

// Provider component
export const AdminAuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const checkAdminAuth = useCallback(() => {
    try {
      const adminToken = localStorage.getItem('adminToken');
      const adminData = localStorage.getItem('adminData');

      if (adminToken && adminData) {
        const parsedAdmin = JSON.parse(adminData);
        setAdmin(parsedAdmin);
        setIsAuthenticated(true);
      }
    } catch (err) {
      console.error('Admin auth check failed:', err);
      clearAdminAuth();
    } finally {
      setLoading(false);
    }
  }, []);

  // Check for existing admin session on mount
  useEffect(() => {
    checkAdminAuth();
  }, [checkAdminAuth]);

  const handleAdminLogin = async (credentials) => {
    setLoading(true);
    setError(null);

    try {
      const { cin, password } = credentials;
      
      // Call admin login API
      const response = await fetch('http://localhost:3660/api/admin-auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ cin, password })
      });

      const data = await response.json();

      if (data.success) {
        const { admin, token } = data.data;

        // Store in localStorage
        localStorage.setItem('adminToken', token);
        localStorage.setItem('adminData', JSON.stringify(admin));

        // Update state
        setAdmin(admin);
        setIsAuthenticated(true);

        return { success: true, admin };
      } else {
        throw new Error(data.message || 'Login failed');
      }
    } catch (err) {
      const errorMessage = err.message || 'Login failed';
      setError(errorMessage);
      return { success: false, message: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  const handleAdminLogout = () => {
    clearAdminAuth();
  };

  const clearAdminAuth = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminData');
    setAdmin(null);
    setIsAuthenticated(false);
    setError(null);
  };

  // Verify admin token (mock implementation)
  const verifyAdminToken = () => {
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        return false;
      }

      const decoded = JSON.parse(atob(token));
      return decoded.exp > Date.now();
    } catch (err) {
      console.error('Token verification failed:', err);
      return false;
    }
  };

  // Check if admin has specific permission
  const hasPermission = (permission) => {
    if (!admin || !admin.permissions) {
      return false;
    }
    return admin.permissions.includes(permission);
  };

  const value = {
    // State
    isAuthenticated,
    admin,
    loading,
    error,
    
    // Actions
    handleAdminLogin,
    handleAdminLogout,
    checkAdminAuth,
    verifyAdminToken,
    hasPermission,
    clearError: () => setError(null)
  };

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
};
