// Configuracion.jsx
import React, { useState, useEffect, useContext } from 'react';
import { apiGet, apiPatch } from '../api';
import { AuthContext } from '../App.jsx';

export default function Configuracion() {
  const { user } = useContext(AuthContext);
  const esAdmin = user.roles.includes('ADMIN');
  const [config, setConfig] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [editUser, setEditUser] = useState(null);
  const [nuevoUser, setNuevoUser] = useState(null);

  async function load() {
    const r = await apiGet('/configuracion');
    setConfig(r.data);
    const u = await apiGet('/usuarios');
    setUsuarios(u.data);
  }

  useEffect(() => { load(); }, []);

  if (!esAdmin) return <div className="card"><p>Solo ADMIN puede configurar.</p></div>;

  async function actualizar(clave, valor) {
    try { await apiPatch(`/configuracion/${clave}`, { valor }); } catch (e) { alert(e.error?.message); }
  }

  async function crearUsuario() {
    try {
      await apiPost('/usuarios', nuevoUser);
      setNuevoUser(null);
      load();
    } catch (e) { alert(e.error?.message); }
  }

  async function editarUsuario() {
    try {
      await apiPatch(`/usuarios/${editUser.id}`, { nombre: editUser.nombre, activo: editUser.activo, roles: editUser.roles });
      setEditUser(null);
      load();
    } catch (e) { alert(e.error?.message); }
  }

  return (
    <div>
      <div className="header"><h1>Configuración</h1></div>

      <div className="card">
        <h2 className="mb-2">Parámetros del sistema</h2>
        <table>
          <thead><tr><th>Clave</th><th>Valor</th><th>Tipo</th><th></th></tr></thead>
          <tbody>
            {config.map(c => <ConfigRow key={c.clave} c={c} onSave={actualizar} />)}
          </tbody>
        </table>
      </div>

      <div className="card">
        <div className="flex" style={{ justifyContent: 'space-between' }}>
          <h2 className="mb-2">Usuarios</h2>
          <button className="success" onClick={() => setNuevoUser({ username: '', password: '', nombre: '', roles: ['VENTAS'] })}>+ Nuevo usuario</button>
        </div>
        <table>
          <thead><tr><th>Username</th><th>Nombre</th><th>Roles</th><th>Activo</th><th>Reset</th><th></th></tr></thead>
          <tbody>
            {usuarios.map(u => (
              <tr key={u.id}>
                <td><strong>{u.username}</strong></td>
                <td>{u.nombre}</td>
                <td>{u.roles.join(', ')}</td>
                <td>{u.activo ? '✓' : '✕'}</td>
                <td>{u.reset_password ? '✓' : ''}</td>
                <td><button style={{ padding: '6px 12px' }} onClick={() => setEditUser(u)}>Editar</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {nuevoUser && (
        <div className="card">
          <h2 className="mb-2">Nuevo usuario</h2>
          <div className="grid2">
            <div className="field"><label>Username</label><input value={nuevoUser.username} onChange={e => setNuevoUser({...nuevoUser, username: e.target.value})} /></div>
            <div className="field"><label>Nombre</label><input value={nuevoUser.nombre} onChange={e => setNuevoUser({...nuevoUser, nombre: e.target.value})} /></div>
            <div className="field"><label>Contraseña (min 10, mix)</label><input type="password" value={nuevoUser.password} onChange={e => setNuevoUser({...nuevoUser, password: e.target.value})} /></div>
            <div className="field"><label>Roles</label>
              <div className="flex gap-2 flex-wrap">
                {['ADMIN','VENTAS','TECNICO'].map(r => (
                  <label key={r}><input type="checkbox" checked={nuevoUser.roles.includes(r)} onChange={e => setNuevoUser({...nuevoUser, roles: e.target.checked ? [...nuevoUser.roles, r] : nuevoUser.roles.filter(x => x !== r)})} /> {r}</label>
                ))}
              </div>
            </div>
          </div>
          <button className="success" onClick={crearUsuario}>Crear</button>
          <button style={{ background: '#666', marginLeft: 8 }} onClick={() => setNuevoUser(null)}>Cancelar</button>
        </div>
      )}

      {editUser && (
        <div className="card">
          <h2 className="mb-2">Editar usuario {editUser.username}</h2>
          <div className="grid2">
            <div className="field"><label>Nombre</label><input value={editUser.nombre} onChange={e => setEditUser({...editUser, nombre: e.target.value})} /></div>
            <div className="field"><label>Roles</label>
              <div className="flex gap-2 flex-wrap">
                {['ADMIN','VENTAS','TECNICO'].map(r => (
                  <label key={r}><input type="checkbox" checked={editUser.roles.includes(r)} onChange={e => setEditUser({...editUser, roles: e.target.checked ? [...editUser.roles, r] : editUser.roles.filter(x => x !== r)})} /> {r}</label>
                ))}
              </div>
            </div>
          </div>
          <div className="flex gap-2 mb-2">
            <label><input type="checkbox" checked={editUser.activo} onChange={e => setEditUser({...editUser, activo: e.target.checked})} /> Activo</label>
          </div>
          <button className="success" onClick={editarUsuario}>Guardar</button>
          <button style={{ background: '#666', marginLeft: 8 }} onClick={() => setEditUser(null)}>Cancelar</button>
          <button className="danger" style={{ marginLeft: 8 }} onClick={async () => {
            const pwd = prompt('Nueva contraseña temporal (min 10, mix):');
            if (!pwd) return;
            try {
              await apiPost(`/usuarios/${editUser.id}/reset-password`, { nueva_password: pwd });
              alert('Contraseña reseteada');
            } catch (e) { alert(e.error?.message); }
          }}>Resetear contraseña</button>
        </div>
      )}
    </div>
  );
}

function ConfigRow({ c, onSave }) {
  const [valor, setValor] = useState(c.valor);
  const [editando, setEditando] = useState(false);

  return (
    <tr>
      <td className="small"><strong>{c.clave}</strong><br/><span style={{ color: '#999' }}>{c.descripcion}</span></td>
      <td>
        {editando ? <input value={valor} onChange={e => setValor(e.target.value)} /> : valor}
      </td>
      <td className="small">{c.tipo_dato}</td>
      <td>
        {editando ? (
          <div className="flex gap-2">
            <button className="success" style={{ padding: '4px 12px' }} onClick={async () => { await onSave(c.clave, valor); setEditando(false); }}>✓</button>
            <button style={{ padding: '4px 12px', background: '#666' }} onClick={() => { setValor(c.valor); setEditando(false); }}>✕</button>
          </div>
        ) : (
          <button style={{ padding: '4px 12px' }} onClick={() => setEditando(true)}>Editar</button>
        )}
      </td>
    </tr>
  );
}
