// Clientes.jsx
import React, { useState, useEffect } from 'react';
import { apiGet, apiPost, apiPatch } from '../api';

export default function Clientes() {
  const [clientes, setClientes] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [nuevo, setNuevo] = useState(null);
  const [edit, setEdit] = useState(null);

  async function load() {
    const r = await apiGet(`/clientes?q=${encodeURIComponent(busqueda)}`);
    setClientes(r.data);
  }

  useEffect(() => { load(); }, []);

  async function guardarNuevo() {
    try {
      await apiPost('/clientes', nuevo);
      setNuevo(null);
      load();
    } catch (e) { alert(e.error?.message || e.message); }
  }

  return (
    <div>
      <div className="header">
        <h1>Clientes</h1>
        <button className="success" onClick={() => setNuevo({ nombre_apellido: '', nacionalidad: 'V', cedula: '', telefono: '', nota: '' })}>+ Nuevo cliente</button>
      </div>

      <div className="card">
        <div className="row mb-2">
          <input type="text" placeholder="Buscar por cédula, nombre o teléfono" value={busqueda} onChange={e => setBusqueda(e.target.value)} onKeyDown={e => e.key === 'Enter' && load()} />
          <button onClick={load}>Buscar</button>
        </div>
        <table>
          <thead><tr><th>Nombre</th><th>Cédula</th><th>Teléfono</th><th>Estado</th><th>Nota</th><th></th></tr></thead>
          <tbody>
            {clientes.map(c => (
              <tr key={c.id}>
                <td>{c.nombre_apellido}</td>
                <td>{c.nacionalidad}-{c.cedula}</td>
                <td>{c.telefono || '-'}</td>
                <td><span className={`badge ${c.estado_credito}`}>{c.estado_credito}</span></td>
                <td className="small">{c.nota || '-'}</td>
                <td><button style={{ padding: '6px 12px' }} onClick={() => setEdit(c)}>Editar</button></td>
              </tr>
            ))}
            {clientes.length === 0 && <tr><td colSpan={6} className="text-center small">No hay clientes</td></tr>}
          </tbody>
        </table>
      </div>

      {nuevo && (
        <div className="card">
          <h2 className="mb-2">Nuevo cliente</h2>
          <div className="grid2">
            <div className="field">
              <label>Nombre y apellido *</label>
              <input value={nuevo.nombre_apellido} onChange={e => setNuevo({...nuevo, nombre_apellido: e.target.value})} autoFocus />
            </div>
            <div className="row">
              <div className="field" style={{ flex: '0 0 80px' }}>
                <label>Nacionalidad</label>
                <select value={nuevo.nacionalidad} onChange={e => setNuevo({...nuevo, nacionalidad: e.target.value})}>
                  <option value="V">V</option><option value="E">E</option><option value="J">J</option><option value="G">G</option>
                </select>
              </div>
              <div className="field">
                <label>Cédula (solo dígitos) *</label>
                <input value={nuevo.cedula} onChange={e => setNuevo({...nuevo, cedula: e.target.value.replace(/\D/g, '')})} placeholder="12345678" />
              </div>
            </div>
            <div className="field">
              <label>Teléfono</label>
              <input value={nuevo.telefono} onChange={e => setNuevo({...nuevo, telefono: e.target.value})} placeholder="0414-1234567" />
            </div>
            <div className="field">
              <label>Nota (opcional)</label>
              <input value={nuevo.nota} onChange={e => setNuevo({...nuevo, nota: e.target.value})} />
            </div>
          </div>
          <div className="flex gap-2">
            <button className="success" onClick={guardarNuevo}>Guardar</button>
            <button style={{ background: '#666' }} onClick={() => setNuevo(null)}>Cancelar</button>
          </div>
        </div>
      )}

      {edit && (
        <div className="card">
          <h2 className="mb-2">Editar cliente</h2>
          <div className="grid2">
            <div className="field">
              <label>Nombre y apellido</label>
              <input value={edit.nombre_apellido || ''} onChange={e => setEdit({...edit, nombre_apellido: e.target.value})} />
            </div>
            <div className="row">
              <div className="field" style={{ flex: '0 0 80px' }}>
                <label>Nacionalidad</label>
                <select value={edit.nacionalidad || 'V'} onChange={e => setEdit({...edit, nacionalidad: e.target.value})}>
                  <option value="V">V</option><option value="E">E</option><option value="J">J</option><option value="G">G</option>
                </select>
              </div>
              <div className="field">
                <label>Cédula</label>
                <input value={edit.cedula || ''} onChange={e => setEdit({...edit, cedula: e.target.value.replace(/\D/g, '')})} />
              </div>
            </div>
            <div className="field">
              <label>Teléfono</label>
              <input value={edit.telefono || ''} onChange={e => setEdit({...edit, telefono: e.target.value})} />
            </div>
            <div className="field">
              <label>Nota</label>
              <input value={edit.nota || ''} onChange={e => setEdit({...edit, nota: e.target.value})} />
            </div>
          </div>
          <div className="flex gap-2">
            <button className="success" onClick={async () => {
              try { await apiPatch(`/clientes/${edit.id}`, edit); setEdit(null); load(); } catch (e) { alert(e.error?.message); }
            }}>Guardar cambios</button>
            <button style={{ background: '#666' }} onClick={() => setEdit(null)}>Cancelar</button>
          </div>
        </div>
      )}
    </div>
  );
}