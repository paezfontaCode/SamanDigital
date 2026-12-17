// Reportes.jsx
import React, { useState, useEffect, useContext } from 'react';
import { apiGet } from '../api';
import { AuthContext } from '../App.jsx';

export default function Reportes() {
  const { user } = useContext(AuthContext);
  const esAdmin = user.roles.includes('ADMIN');
  const [tab, setTab] = useState('diario');
  const [data, setData] = useState(null);

  useEffect(() => {
    apiGet(`/reportes/${tab}`).then(r => setData(r.data)).catch(() => setData(null));
  }, [tab]);

  if (!esAdmin) return <div className="card"><p>Solo ADMIN puede ver reportes.</p></div>;

  return (
    <div>
      <div className="header"><h1>Reportes</h1></div>
      <div className="card">
        <div className="flex gap-2 mb-2">
          <button onClick={() => setTab('diario')} style={{ background: tab === 'diario' ? '#0066cc' : '#666' }}>Diario</button>
          <button onClick={() => setTab('semanal')} style={{ background: tab === 'semanal' ? '#0066cc' : '#666' }}>Semanal</button>
          <button onClick={() => setTab('rentabilidad')} style={{ background: tab === 'rentabilidad' ? '#0066cc' : '#666' }}>Rentabilidad</button>
          <button onClick={() => setTab('morosos')} style={{ background: tab === 'morosos' ? '#0066cc' : '#666' }}>Morosos</button>
          <button onClick={() => setTab('auditoria')} style={{ background: tab === 'auditoria' ? '#0066cc' : '#666' }}>Auditoría</button>
        </div>

        {!data && <div className="text-center">Cargando...</div>}

        {tab === 'diario' && data && (
          <div>
            <h3>Resumen del día ({data.fecha})</h3>
            <div className="grid3 mb-2">
              <div className="stat"><div className="num">{data.ventas.count}</div><div className="label">Ventas</div><div className="small">${data.ventas.total_usd?.toFixed(2)} USD</div></div>
              <div className="stat"><div className="num">{data.ordenes.reduce((a,o)=>a+o.count,0)}</div><div className="label">Órdenes</div></div>
              <div className="stat"><div className="num">${data.egresos.total_usd?.toFixed(2)}</div><div className="label">Egresos USD</div></div>
            </div>
            <h4>Morosos: {data.morosos.length}</h4>
            <table><thead><tr><th>Cliente</th><th>Orden</th><th className="text-right">Saldo</th><th>Vence</th></tr></thead><tbody>
              {data.morosos.map(m => <tr key={m.id}><td>{m.nombre_apellido}</td><td>{m.numero_orden}</td><td className="text-right">${m.saldo_pendiente_usd?.toFixed(2)}</td><td className="small">{m.fecha_limite_pago?.slice(0,10)}</td></tr>)}
              {data.morosos.length === 0 && <tr><td colSpan={4} className="text-center small">Sin morosos</td></tr>}
            </tbody></table>
            <h4 className="mt-2">Stock bajo: {data.stock_bajo.length}</h4>
            <table><thead><tr><th>Producto</th><th className="text-right">Stock</th><th className="text-right">Mínimo</th></tr></thead><tbody>
              {data.stock_bajo.map(p => <tr key={p.id}><td>{p.nombre}</td><td className="text-right">{p.stock_actual}</td><td className="text-right">{p.stock_minimo}</td></tr>)}
              {data.stock_bajo.length === 0 && <tr><td colSpan={3} className="text-center small">Todo en orden</td></tr>}
            </tbody></table>
          </div>
        )}

        {tab === 'semanal' && data && (
          <div>
            <h3>Semana {data.fecha_inicio} → {data.fecha_fin}</h3>
            <div className="grid3">
              <div className="stat"><div className="num">{data.ventas.count}</div><div className="label">Ventas</div></div>
              <div className="stat"><div className="num">${data.ventas.total_usd?.toFixed(2)}</div><div className="label">Total USD</div></div>
              <div className="stat"><div className="num">${data.egresos.total_usd?.toFixed(2)}</div><div className="label">Egresos</div></div>
            </div>
          </div>
        )}

        {tab === 'rentabilidad' && data && (
          <div>
            <h3>Rentabilidad {data.fecha_inicio} → {data.fecha_fin}</h3>
            {data.estado === 'INCOMPLETA' && <div style={{ background: '#fff3cd', padding: 10, borderRadius: 6, marginBottom: 12 }}>⚠️ Faltan costos de algunos productos. Rentabilidad INCOMPLETA.</div>}
            <div className="grid3">
              <div className="stat"><div className="num">${data.ingresos.toFixed(2)}</div><div className="label">Ingresos</div></div>
              <div className="stat"><div className="num">${data.costos.toFixed(2)}</div><div className="label">Costos</div></div>
              <div className="stat"><div className="num" style={{ color: data.utilidad >= 0 ? '#2da44e' : '#cc3333' }}>${data.utilidad.toFixed(2)}</div><div className="label">Utilidad</div></div>
            </div>
          </div>
        )}

        {tab === 'morosos' && data && (
          <div>
            <h3>Clientes morosos ({data.length})</h3>
            <table><thead><tr><th>Cliente</th><th>Cédula</th><th>Teléfono</th><th>Orden</th><th className="text-right">Saldo USD</th><th>Vence</th></tr></thead><tbody>
              {data.map(m => <tr key={m.id}><td>{m.nombre_apellido}</td><td>{m.cedula}</td><td>{m.telefono || '-'}</td><td>{m.numero_orden}</td><td className="text-right">${m.saldo_pendiente_usd?.toFixed(2)}</td><td className="small">{m.fecha_limite_pago?.slice(0,10)}</td></tr>)}
              {data.length === 0 && <tr><td colSpan={6} className="text-center small">Sin morosos</td></tr>}
            </tbody></table>
          </div>
        )}

        {tab === 'auditoria' && data && (
          <div>
            <h3>Log de auditoría ({data.length} registros)</h3>
            <div style={{ maxHeight: 500, overflowY: 'auto' }}>
              <table><thead><tr><th>Fecha</th><th>Usuario</th><th>Acción</th><th>Objeto</th><th>IP</th></tr></thead><tbody>
                {data.map(l => <tr key={l.id}><td className="small">{l.fecha_hora?.replace('T',' ').slice(0,16)}</td><td className="small">{l.username || '-'}</td><td className="small">{l.accion}</td><td className="small">{l.objeto_tipo}#{l.objeto_id}</td><td className="small">{l.ip_origen}</td></tr>)}
              </tbody></table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
