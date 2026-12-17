// Productos.jsx
import React, { useState, useEffect, useContext } from 'react';
import { apiGet, apiPost, apiPatch } from '../api';
import { AuthContext } from '../App.jsx';

export default function Productos() {
  const { user } = useContext(AuthContext);
  const esAdmin = user.roles.includes('ADMIN');
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [filtroCat, setFiltroCat] = useState('');
  const [edit, setEdit] = useState(null);

  async function load() {
    const params = new URLSearchParams();
    if (busqueda) params.set('q', busqueda);
    if (filtroCat) params.set('categoria', filtroCat);
    const r = await apiGet(`/productos?${params}`);
    setProductos(r.data);
    const c = await apiGet('/productos/categorias/all');
    setCategorias(c.data);
  }

  useEffect(() => { load(); }, [filtroCat]);

  return (
    <div>
      <div className="header"><h1>Inventario</h1>{esAdmin && <button className="success" onClick={() => setEdit({})}>+ Nuevo producto</button>}</div>

      <div className="card">
        <div className="row mb-2">
          <input placeholder="Buscar producto" value={busqueda} onChange={e => setBusqueda(e.target.value)} onKeyDown={e => e.key === 'Enter' && load()} />
          <select value={filtroCat} onChange={e => setFiltroCat(e.target.value)}>
            <option value="">Todas las categorías</option>
            {categorias.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select>
          <button onClick={load}>Buscar</button>
        </div>

        <table>
          <thead><tr><th>Nombre</th><th>Categoría</th><th className="text-right">Precio</th>{esAdmin && <th className="text-right">Costo</th>}<th className="text-right">Stock</th>{esAdmin && <th></th>}</tr></thead>
          <tbody>
            {productos.map(p => (
              <tr key={p.id}>
                <td>{p.nombre}{p.serial_opcional && <div className="small">S/N: {p.serial_opcional}</div>}</td>
                <td className="small">{p.categoria_nombre}</td>
                <td className="text-right">${p.precio_usd?.toFixed(2)}</td>
                {esAdmin && <td className="text-right">{p.costo_usd !== null ? `$${p.costo_usd?.toFixed(2)}` : '-'}</td>}
                <td className="text-right">
                  {p.stock_actual}
                  {p.stock_actual <= p.stock_minimo && <span style={{ color: '#cc3333' }}> ⚠</span>}
                </td>
                {esAdmin && <td><button style={{ padding: '6px 12px' }} onClick={() => setEdit(p)}>Editar</button></td>}
              </tr>
            ))}
            {productos.length === 0 && <tr><td colSpan={6} className="text-center small">No hay productos</td></tr>}
          </tbody>
        </table>
      </div>

      {edit && esAdmin && (
        <div className="card">
          <h2 className="mb-2">{edit.id ? 'Editar producto' : 'Nuevo producto'}</h2>
          <div className="grid2">
            <div className="field"><label>Nombre *</label><input value={edit.nombre || ''} onChange={e => setEdit({...edit, nombre: e.target.value})} /></div>
            <div className="field"><label>Categoría *</label>
              <select value={edit.categoria_id || ''} onChange={e => setEdit({...edit, categoria_id: Number(e.target.value)})}>
                <option value="">Selecciona</option>
                {categorias.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
              </select>
            </div>
            <div className="field"><label>Precio USD *</label><input type="number" step="0.01" value={edit.precio_usd ?? ''} onChange={e => setEdit({...edit, precio_usd: Number(e.target.value)})} /></div>
            <div className="field"><label>Costo USD</label><input type="number" step="0.01" value={edit.costo_usd ?? ''} onChange={e => setEdit({...edit, costo_usd: e.target.value ? Number(e.target.value) : null})} /></div>
            <div className="field"><label>Stock mínimo</label><input type="number" value={edit.stock_minimo ?? 3} onChange={e => setEdit({...edit, stock_minimo: Number(e.target.value)})} /></div>
            <div className="field"><label>Serial (opcional)</label><input value={edit.serial_opcional || ''} onChange={e => setEdit({...edit, serial_opcional: e.target.value})} /></div>
          </div>
          <div className="flex gap-2">
            <button className="success" onClick={async () => {
              try {
                if (edit.id) await apiPatch(`/productos/${edit.id}`, edit);
                else await apiPost('/productos', edit);
                setEdit(null);
                load();
              } catch (e) { alert(e.error?.message); }
            }}>Guardar</button>
            <button style={{ background: '#666' }} onClick={() => setEdit(null)}>Cancelar</button>
          </div>

          {edit.id && (
            <div className="mt-2">
              <h3>Movimiento de inventario</h3>
              <MovimientoInv productoId={edit.id} onDone={() => { setEdit(null); load(); }} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function MovimientoInv({ productoId, onDone }) {
  const [tipo, setTipo] = useState('ENTRADA');
  const [cantidad, setCantidad] = useState(1);
  const [motivo, setMotivo] = useState('');

  return (
    <div className="row">
      <select value={tipo} onChange={e => setTipo(e.target.value)}>
        <option value="ENTRADA">Entrada</option>
        <option value="AJUSTE">Ajuste (+/-)</option>
      </select>
      <input type="number" placeholder="Cantidad" value={cantidad} onChange={e => setCantidad(Number(e.target.value))} />
      <input placeholder="Motivo" value={motivo} onChange={e => setMotivo(e.target.value)} />
      <button onClick={async () => {
        try {
          await apiPost(`/productos/${productoId}/movimiento`, { tipo, cantidad, motivo });
          onDone();
        } catch (e) { alert(e.error?.message); }
      }}>Aplicar</button>
    </div>
  );
}
