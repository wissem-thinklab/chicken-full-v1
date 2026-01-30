import { createContext, useContext, useState, useMemo, useEffect, useCallback } from "react";
import axios from "axios";
import { CONFIG } from "../config";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [token, setToken] = useState(null);

    // Create axios instance with interceptors
    const api = useMemo(() => {
        const instance = axios.create({
            baseURL: CONFIG.API_URL,
            headers: { "Content-Type": "application/json" },
            timeout: 10000,
        });

        // Request interceptor - add token to headers
        instance.interceptors.request.use((config) => {
            const token = localStorage.getItem(CONFIG.AUTH.TOKEN_KEY);
            if (token) {
                config.headers.Authorization = `Bearer ${token}`;
            }
            return config;
        });

        // Response interceptor - handle token expiry
        instance.interceptors.response.use(
            (response) => response,
            (error) => {
                if (error.response?.status === 401) {
                    // Token expired or invalid
                    handleLogout();
                }
                return Promise.reject(error);
            }
        );

        return instance;
    }, []);

    // Initialize auth state on mount and add periodic token check
    useEffect(() => {
        checkAuth();
        
        // Check token validity every 5 minutes
        const tokenCheckInterval = setInterval(() => {
            const token = localStorage.getItem(CONFIG.AUTH.TOKEN_KEY);
            if (!token) {
                console.log('Token disappeared during session, logging out');
                handleLogout();
            }
        }, 5 * 60 * 1000); // 5 minutes
        
        // Listen for storage changes (cross-tab sync)
        const handleStorageChange = (e) => {
            if (e.key === CONFIG.AUTH.TOKEN_KEY && !e.newValue) {
                console.log('Token removed from another tab, logging out');
                handleLogout();
            }
        };
        
        window.addEventListener('storage', handleStorageChange);
        
        return () => {
            clearInterval(tokenCheckInterval);
            window.removeEventListener('storage', handleStorageChange);
        };
    }, []);

    // Check authentication status
    const checkAuth = async () => {
        const storedToken = localStorage.getItem(CONFIG.AUTH.TOKEN_KEY);
        const storedUser = localStorage.getItem(CONFIG.AUTH.USER_KEY);
        
        // Auto-logout if no token
        if (!storedToken) {
            console.log('No token found, logging out');
            handleLogout();
            return;
        }
        
        if (storedUser && storedUser !== 'undefined') {
            try {
                const userData = JSON.parse(storedUser);
                // Verify token is still valid
                const response = await api.get("/api/auth/verify");
                
                if (response.data.valid) {
                    setUser(userData);
                    setToken(storedToken);
                    setIsAuthenticated(true);
                } else {
                    // Token invalid, clear storage
                    console.log('Token invalid, logging out');
                    handleLogout();
                }
            } catch (err) {
                console.error('Auth check failed:', err);
                handleLogout();
            }
        } else {
            // No user data, logout
            console.log('No user data found, logging out');
            handleLogout();
        }
    };

    // Handle user registration
    const handleRegister = async ({ cin, firstName, lastName, phoneNumber, username, email, password, avatar }) => {
        setLoading(true);
        setError(null);
        
        try {
            const response = await api.post("/api/auth/register", {
                cin,
                firstName,
                lastName,
                phoneNumber,
                username,
                email,
                password,
                avatar
            });

            const { user: newUser, token: newToken } = response.data.data;
            
            // Store auth data
            localStorage.setItem(CONFIG.AUTH.TOKEN_KEY, newToken);
            localStorage.setItem(CONFIG.AUTH.USER_KEY, JSON.stringify(newUser));
            localStorage.setItem(CONFIG.AUTH.AVATAR_KEY, avatar);
            
            // Update state
            setUser(newUser);
            setToken(newToken);
            setIsAuthenticated(true);
            
            return { success: true, user: newUser };
        } catch (err) {
            const errorMessage = err.response?.data?.message || "Registration failed";
            setError(errorMessage);
            return { success: false, message: errorMessage };
        } finally {
            setLoading(false);
        }
    };

    // Handle user login
    const handleLogin = async ({ email, password }) => {
        setLoading(true);
        setError(null);
        
        try {
            const response = await api.post("/api/auth/login", {
                email,
                password
            });

            const { user: loggedInUser, token: userToken } = response.data.data;
            
            // Store auth data
            localStorage.setItem(CONFIG.AUTH.TOKEN_KEY, userToken);
            localStorage.setItem(CONFIG.AUTH.USER_KEY, JSON.stringify(loggedInUser));
            
            // Update state
            setUser(loggedInUser);
            setToken(userToken);
            setIsAuthenticated(true);
            
            return { success: true, user: loggedInUser };
        } catch (err) {
            const errorMessage = err.response?.data?.message || "Login failed";
            setError(errorMessage);
            return { success: false, message: errorMessage };
        } finally {
            setLoading(false);
        }
    };

    // Handle user logout
    const handleLogout = async () => {
        try {
            // Notify server about logout
            if (token) {
                await api.post("/api/auth/logout");
            }
        } catch (err) {
            console.error('Logout notification failed:', err);
        } finally {
            // Clear local storage
            localStorage.removeItem(CONFIG.AUTH.TOKEN_KEY);
            localStorage.removeItem(CONFIG.AUTH.USER_KEY);
            localStorage.removeItem(CONFIG.AUTH.AVATAR_KEY);
            
            // Reset state
            setUser(null);
            setToken(null);
            setIsAuthenticated(false);
            setError(null);
        }
    };

    // Handle password reset request
    const handlePasswordReset = async (email) => {
        setLoading(true);
        setError(null);
        
        try {
            const response = await api.post("/api/auth/password-reset", { email });
            return { success: true, message: response.data.message };
        } catch (err) {
            const errorMessage = err.response?.data?.message || "Password reset failed";
            setError(errorMessage);
            return { success: false, message: errorMessage };
        } finally {
            setLoading(false);
        }
    };

    // Handle password reset confirmation
    const handlePasswordResetConfirm = async (resetToken, newPassword) => {
        setLoading(true);
        setError(null);
        
        try {
            const response = await api.post("/api/auth/password-reset-confirm", {
                token: resetToken,
                newPassword
            });
            return { success: true, message: response.data.message };
        } catch (err) {
            const errorMessage = err.response?.data?.message || "Password reset confirmation failed";
            setError(errorMessage);
            return { success: false, message: errorMessage };
        } finally {
            setLoading(false);
        }
    };

    // Update user profile
    const updateProfile = async (data) => {
        setLoading(true);
        setError(null);
        
        try {
            const response = await api.put("/api/user/profile", data);
            const { user: updatedUser } = response.data;
            
            // Update stored user data
            localStorage.setItem(CONFIG.AUTH.USER_KEY, JSON.stringify(updatedUser));
            setUser(updatedUser);
            
            return { success: true, user: updatedUser };
        } catch (err) {
            const errorMessage = err.response?.data?.message || "Profile update failed";
            setError(errorMessage);
            return { success: false, message: errorMessage };
        } finally {
            setLoading(false);
        }
    };

    // Change password
    const changePassword = async (currentPassword, newPassword) => {
        setLoading(true);
        setError(null);
        
        try {
            const response = await api.post('/api/auth/change-password', {
                currentPassword,
                newPassword,
                confirmPassword: newPassword
            });

            return {
                success: true,
                message: response.data.message || 'Password changed successfully'
            };
        } catch (err) {
            const errorMessage = err.response?.data?.message || 'Failed to change password';
            setError(errorMessage);
            return { success: false, message: errorMessage };
        } finally {
            setLoading(false);
        }
    };

    // Check if user is blocked
    const checkUserBlocked = useCallback(async () => {
        if (!isAuthenticated) return false;
        
        try {
            const response = await api.get("/api/auth/check-status");
            return response.data.blocked || false;
        } catch (err) {
            console.error('Status check failed:', err);
            return false;
        }
    }, [isAuthenticated, api]);

    // Clear error
    const clearError = () => {
        setError(null);
    };

    // Context value
    const value = useMemo(() => ({
        // State
        user,
        token,
        loading,
        error,
        isAuthenticated,
        
        // Actions
        handleLogin,
        handleRegister,
        handleLogout,
        handlePasswordReset,
        handlePasswordResetConfirm,
        checkAuth,
        updateProfile,
        changePassword,
        checkUserBlocked,
        clearError,
        
        // API instance
        api,
    }), [user, token, loading, error, isAuthenticated, api]);

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuthContext = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuthContext must be used within an AuthProvider");
    }
    return context;
};
