import { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/axios';

const AuthContext = createContext();

// FIX: Backend URL from env variable — never hardcode localhost:8080.
// Set VITE_API_BASE_URL in your .env file:
//   VITE_API_BASE_URL=http://localhost:8080
// In production set it to your actual backend domain.
const BACKEND_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(localStorage.getItem('role'));
  const [loading, setLoading] = useState(true);

  const fetchProfile = async () => {
    try {
      const { data } = await api.get('/customer/profile');
      setUser(data);
      setRole(data.role);
      localStorage.setItem('role', data.role);
    } catch (e) {
      console.error("Profile sync failed", e);
      // If profile fetch fails (e.g. token expired), clear stale auth state
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('uid');
      localStorage.removeItem('role');
      setUser(null);
      setRole(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (token) fetchProfile();
    else setLoading(false);
  }, []);

  // Called after OAuth redirect (uid + role from URL params)
  // FIX: Set loading=true before async fetchProfile so the app
  // doesn't briefly render children with user=null (race condition).
  const login = (uid, userRole) => {
    setLoading(true);
    localStorage.setItem('role', userRole);
    setRole(userRole);
    fetchProfile();
  };

  // Called after email / phone login — token already stored by caller
  const loginDirect = (token, customer) => {
    localStorage.setItem('accessToken', token);
    localStorage.setItem('role', customer.role);
    setRole(customer.role);
    setUser(customer);
    setLoading(false);
  };

  // FIX: Use env variable instead of hardcoded localhost:8080.
  const loginGoogle = () => {
    window.location.href = `${BACKEND_URL}/oauth2/authorization/google`;
  };

  const logout = () => {
    localStorage.clear();
    setUser(null);
    setRole(null);
    window.location.href = "/";
  };

  return (
    <AuthContext.Provider value={{ user, role, loading, login, loginDirect, loginGoogle, logout }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);