import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

/**
 * AuthProvider
 * Manages authentication state across the application.
 * Stores token and user data in localStorage for persistence.
 * Provides login, register, logout, and refresh functions.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Initialize auth state from localStorage on mount
  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('cloudpro_token');
      const savedUser = localStorage.getItem('cloudpro_user');

      if (token && savedUser) {
        try {
          // Verify token is still valid by hitting /me endpoint
          const res = await api.get('/auth/me');
          const userData = res.data.data;
          setUser(userData);
          localStorage.setItem('cloudpro_user', JSON.stringify(userData));
        } catch (err) {
          // Token expired or invalid - clear auth
          localStorage.removeItem('cloudpro_token');
          localStorage.removeItem('cloudpro_user');
          setUser(null);
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  // Login
  const login = useCallback(async (email, password) => {
    setError(null);
    try {
      const res = await api.post('/auth/login', { email, password });
      const { token, user: userData } = res.data.data;
      
      localStorage.setItem('cloudpro_token', token);
      localStorage.setItem('cloudpro_user', JSON.stringify(userData));
      setUser(userData);
      
      return { success: true };
    } catch (err) {
      const message = err.response?.data?.message || 'Login failed. Please try again.';
      setError(message);
      return { success: false, message };
    }
  }, []);

  // Register
  const register = useCallback(async (name, email, password, tenantName) => {
    setError(null);
    try {
      const res = await api.post('/auth/register', { name, email, password, tenantName });
      const { token, user: userData } = res.data.data;
      
      localStorage.setItem('cloudpro_token', token);
      localStorage.setItem('cloudpro_user', JSON.stringify(userData));
      setUser(userData);
      
      return { success: true };
    } catch (err) {
      const message = err.response?.data?.message || 'Registration failed. Please try again.';
      setError(message);
      return { success: false, message };
    }
  }, []);

  // Logout
  const logout = useCallback(() => {
    localStorage.removeItem('cloudpro_token');
    localStorage.removeItem('cloudpro_user');
    setUser(null);
    setError(null);
  }, []);

  const value = {
    user,
    loading,
    error,
    login,
    register,
    logout,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'admin',
    clearError: () => setError(null),
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

/**
 * useAuth hook for consuming auth context
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
