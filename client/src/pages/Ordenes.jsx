// Ordenes.jsx
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { apiGet } from '../api';

export default function Ordenes() {
  const [ordenes, setOrdenes] = useState([]);
  const [filtro, setFiltro] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filtro) params.set('estado', filtro);
      if (busqueda) params.set('cliente', busqueda);
      const r = await apiGet(`/ordenes?${params}`);
      setOrdenes(r.data);
    } finally { setLoading(false); }
  }

  useEffect(() => { load(); }, [filtro]);

  return (
    <div>
      <div className="header">
        <h1>Órdenes de servicio</h1>
        <Link to="/recepcion"><button className="success">+ Nueva orden</button></Link>
      </div>

      <div className="card">
        <div className="row mb-2">
          <select value={filtro} onChange={e => setFiltro(e.target.value)}>
            <option value="">Todos los estados</option>
            <option value="RECIBIDA">RECIBIDA</option>
            <option value="EN_REVISION">EN_REVISION</option>
            <option value="PENDIENTE_APROBACION">PENDIENTE_APROBACION</option>
            <option value="EN_REPARACION">EN_REPARACION</option>
            <option value="LISTA">LISTA</option>
            <option value="NO_REPARADA">NO_REPARADA</option>
            <option value="ENTREGADA">ENTREGADA</option>
            <option value="ANULADA">ANULADA</option>
          </select>
          <input type="text" placeholder="Buscar por cliente, cédula o # orden" value={busqueda} onChange={e => setBusqueda(e.target.value)} onKeyDown={e => e.key === 'Enter' && load()} />
          <button onClick={load}>Buscar</button>
        </div>

        {loading ? <div className="text-center">Cargando...</div> : (
          <table>
            <thead>
              <tr>
                <th># Orden</th><th>Cliente</th><th>Equipo</th><th>Estado</th><th>Precio</th><th>Entrada</th><th></th>
              </tr>
            </thead>
            <tbody>
              {ordenes.map(o => (
                <tr key={o.id}>
                  <td><strong>{o.numero_orden}</strong></td>
                  <td>{o.cliente_nombre || '-'}<br/><span className="small">{o.cliente_cedula}</span></td>
                  <td>{o.equipo_modelo}</td>
                  <td><span className={`badge ${o.estado}`}>{o.estado}</span></td>
                  <td>${o.precio_usd?.toFixed(2)}</td>
                  <td className="small">{o.fecha_entrada?.replace('T',' ').slice(0,16)}</td>
                  <td><Link to={`/ordenes/${o.id}`}><button style={{ padding: '6px 12px' }}>Ver</button></Link></td>
                </tr>
              ))}
              {ordenes.length === 0 && <tr><td colSpan={7} className="text-center small">No hay órdenes</td></tr>}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
