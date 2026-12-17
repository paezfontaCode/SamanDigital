// Dashboard.jsx
import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../App.jsx';
import { apiGet } from '../api';

export default function Dashboard() {
  const { user } = useContext(AuthContext);
  const [data, setData] = useState(null);

  useEffect(() => {
    apiGet('/reportes/diario').then(r => setData(r.data)).catch(() => {});
  }, []);

  const esAdmin = user.roles.includes('ADMIN');
  const esVentas = user.roles.includes('VENTAS');
  const esTecnico = user.roles.includes('TECNICO');

  return (
    <div>
      <div className="header">
        <h1>Bienvenido, {user.nombre}</h1>
        <span className="small">{new Date().toLocaleString('es-VE')}</span>
      </div>

      <div className="card">
        <h2 className="mb-2">Accesos rápidos</h2>
        <div className="flex gap-2 flex-wrap">
          {(esVentas || esAdmin) && <Link to="/recepcion"><button>📥 Recepción</button></Link>}
          {(esVentas || esAdmin) && <Link to="/pos"><button>🛒 POS</button></Link>}
          {(esVentas || esAdmin) && <Link to="/caja"><button>💵 Caja</button></Link>}
          <Link to="/ordenes"><button>🔧 Órdenes</button></Link>
          {(esVentas || esAdmin) && <Link to="/clientes"><button>👥 Clientes</button></Link>}
          {esAdmin && <Link to="/productos"><button>📦 Inventario</button></Link>}
          {esAdmin && <Link to="/reportes"><button>📊 Reportes</button></Link>}
        </div>
      </div>

      {data && (
        <div className="card">
          <h2 className="mb-2">Resumen del día ({data.fecha})</h2>
          <div className="grid3">
            <div className="stat">
              <div className="num">{data.ventas.count}</div>
              <div className="label">Ventas</div>
              <div className="small">${data.ventas.total_usd?.toFixed(2)} USD</div>
            </div>
            <div className="stat">
              <div className="num">{data.ordenes.reduce((a, o) => a + o.count, 0)}</div>
              <div className="label">Órdenes hoy</div>
            </div>
            <div className="stat">
              <div className="num">{data.morosos.length}</div>
              <div className="label">Morosos</div>
            </div>
          </div>

          <h3 className="mt-2 mb-1">Órdenes por estado</h3>
          <table>
            <thead><tr><th>Estado</th><th className="text-right">Cantidad</th></tr></thead>
            <tbody>
              {data.ordenes.map(o => (
                <tr key={o.estado}><td><span className={`badge ${o.estado}`}>{o.estado}</span></td><td className="text-right">{o.count}</td></tr>
              ))}
              {data.ordenes.length === 0 && <tr><td colSpan={2} className="text-center small">No hay órdenes hoy</td></tr>}
            </tbody>
          </table>

          {data.stock_bajo.length > 0 && (
            <>
              <h3 className="mt-2 mb-1">⚠️ Productos bajo mínimo ({data.stock_bajo.length})</h3>
              <table>
                <thead><tr><th>Producto</th><th className="text-right">Stock</th><th className="text-right">Mínimo</th></tr></thead>
                <tbody>
                  {data.stock_bajo.map(p => (
                    <tr key={p.id}><td>{p.nombre}</td><td className="text-right">{p.stock_actual}</td><td className="text-right">{p.stock_minimo}</td></tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>
      )}
    </div>
  );
}
