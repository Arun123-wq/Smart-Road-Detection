import { createContext, useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login as apiLogin, register as apiRegister } from '../services/api';

const AuthContext = createContext(null);
const DEMO_USERS = [
  { name: 'Arun Kumar', email: 'user@smartroad.ai', password: 'user123', role: 'user' },
  { name: 'SmartRoad Admin', email: 'admin@smartroad.ai', password: 'admin123', role: 'admin' },
];

const storedUsers = () => {
  try { return JSON.parse(localStorage.getItem('smartroad_users') || '[]'); } catch { return []; }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('smartroad_user') || 'null'); } catch { return null; }
  });
  const navigate = useNavigate();

  const finishLogin = (nextUser, token = 'demo-token') => {
    setUser(nextUser);
    localStorage.setItem('smartroad_user', JSON.stringify(nextUser));
    localStorage.setItem('smartroad_token', token);
    navigate(nextUser.role === 'admin' ? '/admin' : '/dashboard');
    return { ok: true };
  };

  const login = async (email, password) => {
    const localUser = [...DEMO_USERS, ...storedUsers()].find(
      (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
    );
    if (localUser) {
      const { password: _password, ...safeUser } = localUser;
      return finishLogin(safeUser);
    }

    try {
      const { data } = await apiLogin({ email, password });
      return finishLogin(data.user, data.token);
    } catch (e) {
      return { ok: false, message: 'Invalid email/password. Use the demo credentials shown below.' };
    }
  };

  const register = async (payload) => {
    const existing = [...DEMO_USERS, ...storedUsers()].some(
      (u) => u.email.toLowerCase() === payload.email.toLowerCase()
    );
    if (existing) return { ok: false, message: 'An account with this email already exists.' };

    const localUser = { name: payload.name, email: payload.email, password: payload.password, role: 'user' };
    localStorage.setItem('smartroad_users', JSON.stringify([localUser, ...storedUsers()]));

    try {
      const { data } = await apiRegister(payload);
      return finishLogin(data.user, data.token);
    } catch {
      const { password: _password, ...safeUser } = localUser;
      return finishLogin(safeUser);
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('smartroad_user');
    localStorage.removeItem('smartroad_token');
    navigate('/');
  };

  return <AuthContext.Provider value={{ user, login, register, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
