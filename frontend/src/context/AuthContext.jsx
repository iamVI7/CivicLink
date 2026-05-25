import { useState, useEffect, useCallback, useContext, createContext } from 'react';
import api from "../services/api";

/* eslint-disable react-refresh/only-export-components */
export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    try {
      const response = await api.get('/auth/profile');
      setUser(response.data);
    } catch (err) {
      console.error('Failed to load user:', err);
      localStorage.removeItem('token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      loadUser();
    } else {
      setLoading(false);
    }
  }, [loadUser]);


  // LOGIN
  const login = async (email, password) => {
    try {
      const response = await api.post('/auth/login', { email, password });
      const { token, ...userData } = response.data;
      localStorage.setItem('token', token);
      setUser(userData);
      return { success: true, user: userData };
    } catch (err) {
      // axios throws for non-2xx — read the error response directly
      const data    = err.response?.data;
      const message = data?.message || 'Login failed';
      const code    = data?.code    || null;
      return { success: false, error: message, code };
    }
  };


  // REGISTER
  const register = async (userData) => {
    try {
      const response = await api.post('/auth/register', userData);
      const { token, ...userInfo } = response.data;

      if (userInfo.role === 'authority' && userInfo.status === 'pending') {
        return { success: true, pending: true };
      }

      localStorage.setItem('token', token);
      setUser(userInfo);
      return { success: true, pending: false };
    } catch (err) {
      return {
        success: false,
        error: err.response?.data?.message || 'Registration failed'
      };
    }
  };


  // LOGOUT
  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };


  // UPDATE USER — merge partial fields into the current user object.
  // Used by privacy controls and reactivation to keep context in sync
  // without a full re-fetch from the server.
  const updateUser = (fields) => {
    setUser(prev => prev ? { ...prev, ...fields } : fields);
  };


  const value = {
    user,
    loading,
    login,
    register,
    logout,
    updateUser,
    isAuthenticated: !!user,
    isAuthority: user?.role === 'authority' || user?.role === 'admin',
    isPending: user?.role === 'authority' && user?.status === 'pending',
  };

  return (
    <AuthContext.Provider value={value}>
      {loading ? (
        <div className="flex justify-center items-center h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
/* eslint-enable react-refresh/only-export-components */