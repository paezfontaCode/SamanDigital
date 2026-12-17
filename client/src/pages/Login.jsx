// Login.jsx
import React, { useState, useContext } from 'react';
import { AuthContext } from '../App.jsx';

export default function Login() {
  const { login } = useContext(AuthContext);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username, password);
    } catch (e) {
      setError(e.message || e.error?.message || 'Error al iniciar sesión');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-wrap">
      <div className="login-box">
        <h1>SamanDigital</h1>
        <p>Sistema de Gestión</p>
        {error && <div style={{ background: '#f8d7da', color: '#721c24', padding: 10, borderRadius: 6, marginBottom: 16 }}>{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="field">
            <label>Usuario</label>
            <input type="text" value={username} onChange={e => setUsername(e.target.value)} autoFocus required />
          </div>
          <div className="field">
            <label>Contraseña</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} required />
          </div>
          <button type="submit" disabled={loading}>{loading ? 'Entrando...' : 'Entrar'}</button>
        </form>
        <div className="small text-center" style={{ marginTop: 20, color: '#999' }}>
          ¿Olvidaste tu contraseña? Contacta al administrador.
        </div>
      </div>
    </div>
  );
}
