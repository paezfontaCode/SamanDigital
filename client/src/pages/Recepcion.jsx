// Recepcion.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiGet, apiPost } from '../api';

export default function Recepcion() {
  const navigate = useNavigate();
  const [clientes, setClientes] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [clienteSel, setClienteSel] = useState(null);
  const [nuevoCliente, setNuevoCliente] = useState(false);
  const [form, setForm] = useState({ nombre_apellido: '', nacionalidad: 'V', cedula: '', telefono: '', nota: '' });
  const [orden, setOrden] = useState({ equipo_modelo: '', color: '', serial: '', falla_reportada: '', ingreso_mojado: false, tiene_golpes: false, pantalla_danada: false, otras_condiciones: '', accesorios: '', precio_inicial_usd: 5.00, precio_usd: 5.00 });
  const [loading, setLoading] = useState(false);

  async function buscarClientes() {
    if (busqueda.length < 2) return;
    const r = await apiGet(`/clientes?q=${encodeURIComponent(busqueda)}`);
    setClientes(r.data);
  }

  useEffect(() => {
    const t = setTimeout(buscarClientes, 300);
    return () => clearTimeout(t);
  }, [busqueda]);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      let cliId = clienteSel?.id;
      if (nuevoCliente) {
        const r = await apiPost('/clientes', form);
        cliId = r.data.id;
      }
      if (!cliId) { alert('Selecciona o crea un cliente'); setLoading(false); return; }

      const r = await apiPost('/ordenes', { ...orden, cliente_id: cliId, precio_inicial_usd: Number(orden.precio_inicial_usd), precio_usd: Number(orden.precio_usd) });
      alert(`Orden creada: ${r.data.numero_orden}`);
      navigate(`/ordenes/${r.data.id}`);
    } catch (e) {
      alert(e.error?.message || e.message || 'Error al crear orden');
    } finally { setLoading(false); }
  }

  return (
    <div>
      <div className="header">
        <h1>Recepción de equipo</h1>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="card">
          <h2 className="mb-2">Cliente</h2>
          {!nuevoCliente && !clienteSel && (
            <div className="field">
              <label>Buscar cliente (cédula, nombre o teléfono)</label>
              <input type="text" value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Escribe al menos 2 caracteres" autoFocus />
              {clientes.length > 0 && (
                <div style={{ marginTop: 8 }}>
                  {clientes.map(c => (
                    <div key={c.id} style={{ padding: 10, border: '1px solid #ddd', borderRadius: 6, marginBottom: 4, cursor: 'pointer' }} onClick={() => { setClienteSel(c); setBusqueda(''); setClientes([]); }}>
                      <strong>{c.nombre_apellido}</strong> — {c.nacionalidad}-{c.cedula} {c.telefono && `· ${c.telefono}`}
                      {c.estado_credito === 'MOROSO' && <span className="badge MOROSO" style={{ marginLeft: 8 }}>MOROSO</span>}
                    </div>
                  ))}
                </div>
              )}
              <button type="button" className="mt-2" onClick={() => setNuevoCliente(true)} style={{ background: '#666' }}>+ Crear cliente nuevo</button>
            </div>
          )}
          {clienteSel && (
            <div>
              <div>Cliente: <strong>{clienteSel.nombre_apellido}</strong> ({clienteSel.nacionalidad}-{clienteSel.cedula})</div>
              <button type="button" className="mt-2" onClick={() => setClienteSel(null)} style={{ background: '#666' }}>Cambiar</button>
            </div>
          )}
          {nuevoCliente && (
            <div>
              <div className="grid2">
                <div className="field">
                  <label>Nombre y apellido</label>
                  <input required value={form.nombre_apellido} onChange={e => setForm({...form, nombre_apellido: e.target.value})} />
                </div>
                <div className="row">
                  <div className="field" style={{ flex: '0 0 80px' }}>
                    <label>Nacionalidad</label>
                    <select value={form.nacionalidad} onChange={e => setForm({...form, nacionalidad: e.target.value})}>
                      <option value="V">V</option><option value="E">E</option><option value="J">J</option><option value="G">G</option>
                    </select>
                  </div>
                  <div className="field">
                    <label>Cédula (solo dígitos)</label>
                    <input required value={form.cedula} onChange={e => setForm({...form, cedula: e.target.value.replace(/\D/g, '')})} placeholder="12345678" />
                  </div>
                </div>
                <div className="field">
                  <label>Teléfono</label>
                  <input value={form.telefono} onChange={e => setForm({...form, telefono: e.target.value})} placeholder="0414-1234567" />
                </div>
                <div className="field">
                  <label>Nota (opcional)</label>
                  <input value={form.nota} onChange={e => setForm({...form, nota: e.target.value})} />
                </div>
              </div>
              <button type="button" className="mt-2" onClick={() => setNuevoCliente(false)} style={{ background: '#666' }}>Cancelar</button>
            </div>
          )}
        </div>

        <div className="card">
          <h2 className="mb-2">Equipo</h2>
          <div className="grid2">
            <div className="field">
              <label>Modelo / Marca *</label>
              <input required value={orden.equipo_modelo} onChange={e => setOrden({...orden, equipo_modelo: e.target.value})} placeholder="iPhone 13" />
            </div>
            <div className="field">
              <label>Color (opcional)</label>
              <input value={orden.color} onChange={e => setOrden({...orden, color: e.target.value})} />
            </div>
            <div className="field">
              <label>Serial (opcional)</label>
              <input value={orden.serial} onChange={e => setOrden({...orden, serial: e.target.value})} />
            </div>
            <div className="field">
              <label>Falla reportada *</label>
              <input required value={orden.falla_reportada} onChange={e => setOrden({...orden, falla_reportada: e.target.value})} placeholder="Pantalla rota" />
            </div>
          </div>

          <h3 className="mb-1">Condición visible de ingreso</h3>
          <div className="flex gap-2 flex-wrap mb-2">
            <label><input type="checkbox" checked={orden.ingreso_mojado} onChange={e => setOrden({...orden, ingreso_mojado: e.target.checked})} /> Mojado/Humedad</label>
            <label><input type="checkbox" checked={orden.tiene_golpes} onChange={e => setOrden({...orden, tiene_golpes: e.target.checked})} /> Golpes</label>
            <label><input type="checkbox" checked={orden.pantalla_danada} onChange={e => setOrden({...orden, pantalla_danada: e.target.checked})} /> Pantalla dañada</label>
          </div>
          <div className="field">
            <label>Otras condiciones</label>
            <input value={orden.otras_condiciones} onChange={e => setOrden({...orden, otras_condiciones: e.target.value})} />
          </div>
          <div className="field">
            <label>Accesorios recibidos</label>
            <input value={orden.accesorios} onChange={e => setOrden({...orden, accesorios: e.target.value})} placeholder="Forro, cargador, SIM" />
          </div>
        </div>

        <div className="card">
          <h2 className="mb-2">Precio</h2>
          <div className="row">
            <div className="field">
              <label>Precio inicial (USD)</label>
              <input type="number" step="0.01" value={orden.precio_inicial_usd} onChange={e => setOrden({...orden, precio_inicial_usd: e.target.value, precio_usd: e.target.value})} />
              <div className="small">5.00 = revisión. Si el precio acordado se conoce, cámbialo.</div>
            </div>
            <div className="field">
              <label>Precio actual (USD)</label>
              <input type="number" step="0.01" value={orden.precio_usd} onChange={e => setOrden({...orden, precio_usd: e.target.value})} />
            </div>
          </div>
        </div>

        <button type="submit" disabled={loading} className="success" style={{ width: '100%', padding: 16, fontSize: 18 }}>
          {loading ? 'Guardando...' : 'Guardar orden'}
        </button>
      </form>
    </div>
  );
}
