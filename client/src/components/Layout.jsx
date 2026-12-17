// Layout.jsx
import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { AuthContext } from '../App.jsx';

export default function Layout() {
  const { user, logout, connOnline } = React.useContext(AuthContext);
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(true);

  const esAdmin = user.roles.includes('ADMIN');
  const esVentas = user.roles.includes('VENTAS');
  const esTecnico = user.roles.includes('TECNICO');

  const menuItems = [
    { to: '/', label: 'Inicio', icon: '🏠' },
    ...(esVentas || esAdmin ? [
      { to: '/recepcion', label: 'Recepción', icon: '📥' },
      { to: '/pos', label: 'POS / Venta', icon: '🛒' },
      { to: '/caja', label: 'Caja', icon: '💵' },
      { to: '/clientes', label: 'Clientes', icon: '👥' },
    ] : []),
    { to: '/ordenes', label: 'Órdenes', icon: '🔧' },
    ...(esAdmin ? [
      { to: '/productos', label: 'Inventario', icon: '📦' },
      { to: '/reportes', label: 'Reportes', icon: '📊' },
      { to: '/configuracion', label: 'Configuración', icon: '⚙️' },
    ] : []),
  ];

  return (
    <div className="layout">
      <div className="sidebar">
        <div style={{ padding: '0 20px 20px', borderBottom: '1px solid #444', marginBottom: 10 }}>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#0066cc' }}>SamanDigital</div>
          <div className="small" style={{ color: '#999' }}>v4.0</div>
        </div>
        {menuItems.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) => isActive ? 'active' : ''}
            style={({ isActive }) => ({
              display: 'block', padding: '12px 20px', color: isActive ? 'white' : '#ddd',
              textDecoration: 'none', background: isActive ? '#333' : 'transparent',
            })}
          >
            <span style={{ marginRight: 10 }}>{item.icon}</span> {item.label}
          </NavLink>
        ))}
        <div style={{ marginTop: 30, padding: '0 20px' }}>
          <div className="small" style={{ color: '#999' }}>Conectado como</div>
          <div style={{ color: 'white', fontWeight: 600 }}>{user.nombre}</div>
          <div className="small" style={{ color: '#999' }}>{user.roles.join(', ')}</div>
          <div className="small" style={{ marginTop: 8 }}>
            Estado: <span className={`conn-indicator ${connOnline ? 'online' : 'offline'}`}></span>
            {connOnline ? ' Online' : ' Offline'}
          </div>
          <button className="danger" style={{ marginTop: 12, width: '100%' }} onClick={() => { logout(); navigate('/login'); }}>
            Cerrar sesión
          </button>
        </div>
      </div>
      <div className="main">
        <Outlet />
      </div>
    </div>
  );
}
