// App.jsx
import React, { useState, useEffect, createContext, useContext } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { apiPost, setTokens } from './api';
import { getSocket } from './socket';
import Login from './pages/Login.jsx';
import Layout from './components/Layout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Ordenes from './pages/Ordenes.jsx';
import Recepcion from './pages/Recepcion.jsx';
import OrdenDetalle from './pages/OrdenDetalle.jsx';
import Clientes from './pages/Clientes.jsx';
import Productos from './pages/Productos.jsx';
import POS from './pages/POS.jsx';
import Caja from './pages/Caja.jsx';
import Reportes from './pages/Reportes.jsx';
import Configuracion from './pages/Configuracion.jsx';

export const AuthContext = createContext(null);

function useAuth() { return useContext(AuthContext); }

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [connOnline, setConnOnline] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem('user');
    if (stored) {
      try { setUser(JSON.parse(stored)); } catch {}
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (user) {
      const s = getSocket();
      s.on('connect', () => setConnOnline(true));
      s.on('disconnect', () => setConnOnline(false));
      s.on('connect_error', () => setConnOnline(false));
    }
  }, [user]);

  async function login(username, password) {
    const data = await apiPost('/auth/login', { username, password });
    setTokens(data.access_token, data.refresh_token);
    setUser(data.user);
    localStorage.setItem('user', JSON.stringify(data.user));
    return data.user;
  }

  function logout() {
    apiPost('/auth/logout', { refresh_token: localStorage.getItem('refresh_token') }).catch(() => {});
    setTokens(null, null);
    setUser(null);
    localStorage.removeItem('user');
  }

  if (loading) return <div className="text-center" style={{ padding: 50 }}>Cargando...</div>;

  return (
    <AuthContext.Provider value={{ user, login, logout, connOnline }}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={user ? <Navigate to="/" /> : <Login />} />
          <Route element={user ? <Layout /> : <Navigate to="/login" />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/ordenes" element={<Ordenes />} />
            <Route path="/recepcion" element={<Recepcion />} />
            <Route path="/ordenes/:id" element={<OrdenDetalle />} />
            <Route path="/clientes" element={<Clientes />} />
            <Route path="/productos" element={<Productos />} />
            <Route path="/pos" element={<POS />} />
            <Route path="/caja" element={<Caja />} />
            <Route path="/reportes" element={<Reportes />} />
            <Route path="/configuracion" element={<Configuracion />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthContext.Provider>
  );
}
