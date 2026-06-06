import React, { createContext, useState, useEffect } from 'react';
import axios from 'axios';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(localStorage.getItem('hopesToken') || null);
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('hopesUser');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(!user && !!token); // Only load if token exists but user doesn't (rare)

  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      delete axios.defaults.headers.common['Authorization'];
    }
    // If we were loading, stop now that headers are set
    setLoading(false);
  }, [token]);

  const login = async (email, password, expectedRole) => {
    try {
      const res = await axios.post((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/auth/login', { email, password, expectedRole });
      setToken(res.data.token);
      setUser(res.data.user);
      localStorage.setItem('hopesToken', res.data.token);
      localStorage.setItem('hopesUser', JSON.stringify(res.data.user));
      return { success: true };
    } catch (error) {
      return { success: false, message: error.response?.data?.message || 'Login failed' };
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('hopesToken');
    localStorage.removeItem('hopesUser');
    delete axios.defaults.headers.common['Authorization'];
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
