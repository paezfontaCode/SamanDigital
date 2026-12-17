// OrdenDetalle.jsx
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { apiGet, apiPost, apiPatch } from '../api';
import { AuthContext } from '../App.jsx';

export default function OrdenDetalle() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = React.useContext(AuthContext);
  const [orden, setOrden] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [edit, setEdit] = useState({});

  async function load() {
    const r = await apiGet(`/ordenes/${id}`);
    setOrden(r.data);
    setEdit({
      estado: r.data.estado,
      trabajo_realizado: r.data.trabajo_realizado || '',
      precio_usd: r.data.precio_usd,
      diagnostico: r.data.diagnostico || '',
      motivo_no_reparada: r.data.motivo_no_reparada || '',
      cotizacion_usd: r.data.cotizacion_usd || '',
      detalle_cotizacion: r.data.detalle_cotizacion || '',
      aprobacion_tipo: r.data.aprobacion_tipo || '',
      aprobacion_nota: r.data.aprobacion_nota || '',
      es_cambio_pantalla: !!r.data.es_cambio_pantalla,
      fecha_colocacion_pantalla: r.data.fecha_colocacion_pantalla?.slice(0,10) || '',
      incluye_vidrio_templado: r.data.incluye_vidrio_templado,
    });
  }

  useEffect(() => { load(); }, [id]);

  async function guardarCambios() {
    try {
      const payload = { ...edit };
      if (payload.precio_usd !== undefined) payload.precio_usd = Number(payload.precio_usd);
      if (payload.cotizacion_usd !== undefined && payload.cotizacion_usd !== '') payload.cotizacion_usd = Number(payload.cotizacion_usd);
      await apiPatch(`/ordenes/${id}`, payload);
      setEditMode(false);
      load();
    } catch (e) {
      alert(e.error?.message || e.message);
    }
  }

  async function avisoWhatsApp() {
    await apiPost(`/ordenes/${id}/aviso-whatsapp`, {});
    const tel = orden.cliente_telefono;
    if (tel) {
      const msg = `Hola ${orden.cliente_nombre}, su equipo ${orden.equipo_modelo} con orden ${orden.numero_orden} ya está listo en SamanDigital (Monto: $${orden.precio_usd.toFixed(2)}). Puede pasar a retirarlo.`;
      window.open(`https://wa.me/${tel}?text=${encodeURIComponent(msg)}`, '_blank');
    }
    load();
  }

  async function confirmarAviso() {
    await apiPost(`/ordenes/${id}/cliente-avisado`, {});
    load();
  }

  if (!orden) return <div className="text-center" style={{ padding: 50 }}>Cargando...</div>;

  const esTecnico = user.roles.includes('TECNICO') || user.roles.includes('ADMIN');
  const esAdmin = user.roles.includes('ADMIN');

  return (
    <div>
      <div className="header">
        <h1>Orden {orden.numero_orden}</h1>
        <Link to="/ordenes"><button style={{ background: '#666' }}>← Volver</button></Link>
      </div>

      <div className="card">
        <div className="grid2">
          <div>
            <h3>Cliente</h3>
            <p><strong>{orden.cliente_nombre}</strong></p>
            <p>{orden.cliente_nacionalidad}-{orden.cliente_cedula}</p>
            {orden.cliente_telefono && <p>📞 {orden.cliente_telefono}</p>}
          </div>
          <div>
            <h3>Equipo</h3>
            <p><strong>{orden.equipo_modelo}</strong></p>
            {orden.color && <p>Color: {orden.color}</p>}
            {orden.serial && <p>Serial: {orden.serial}</p>}
            <p className="small">Falla: {orden.falla_reportada}</p>
          </div>
        </div>
        <div className="mt-2">
          <strong>Estado actual: </strong>
          <span className={`badge ${orden.estado}`}>{orden.estado}</span>
          <span style={{ marginLeft: 20 }}><strong>Precio:</strong> ${orden.precio_usd.toFixed(2)} USD</span>
          {orden.saldo_pendiente_usd > 0.005 && <span style={{ marginLeft: 20, color: '#cc3333' }}><strong>Saldo:</strong> ${orden.saldo_pendiente_usd.toFixed(2)}</span>}
        </div>
        <div className="small mt-2">
          Entrada: {orden.fecha_entrada?.replace('T',' ').slice(0,16)} ·
          Listo: {orden.fecha_listo?.replace('T',' ').slice(0,16) || '-'} ·
          Salida: {orden.fecha_salida?.replace('T',' ').slice(0,16) || '-'}
        </div>
        <div className="small">
          Mojado: {orden.ingreso_mojado ? 'Sí' : 'No'} ·
          Golpes: {orden.tiene_golpes ? 'Sí' : 'No'} ·
          Pantalla dañada: {orden.pantalla_danada ? 'Sí' : 'No'}
        </div>
        {orden.accesorios && <div className="small">Accesorios: {orden.accesorios}</div>}
      </div>

      {esTecnico && orden.estado !== 'ANULADA' && orden.estado !== 'ENTREGADA' && (
        <div className="card">
          <div className="flex" style={{ justifyContent: 'space-between' }}>
            <h2>Trabajo técnico</h2>
            <button onClick={() => setEditMode(!editMode)}>{editMode ? 'Cancelar' : 'Editar'}</button>
          </div>

          {!editMode ? (
            <div>
              <p><strong>Trabajo realizado:</strong> {orden.trabajo_realizado || '-'}</p>
              <p><strong>Diagnóstico:</strong> {orden.diagnostico || '-'}</p>
              <p><strong>Cotización:</strong> {orden.cotizacion_usd ? `$${orden.cotizacion_usd}` : '-'}</p>
              <p><strong>Aprobación:</strong> {orden.aprobacion_tipo || '-'}</p>
              <p><strong>Cambio pantalla:</strong> {orden.es_cambio_pantalla ? 'Sí' : 'No'}</p>
              {orden.es_cambio_pantalla && <p><strong>Vidrio templado:</strong> {orden.incluye_vidrio_templado ? 'Sí' : 'No'}</p>}
            </div>
          ) : (
            <div>
              <div className="field">
                <label>Estado</label>
                <select value={edit.estado} onChange={e => setEdit({...edit, estado: e.target.value})}>
                  <option value="RECIBIDA">RECIBIDA</option>
                  <option value="EN_REVISION">EN_REVISION</option>
                  <option value="PENDIENTE_APROBACION">PENDIENTE_APROBACION</option>
                  <option value="EN_REPARACION">EN_REPARACION</option>
                  <option value="LISTA">LISTA</option>
                  <option value="NO_REPARADA">NO_REPARADA</option>
                  <option value="ENTREGADA">ENTREGADA</option>
                </select>
              </div>
              <div className="field"><label>Trabajo realizado</label><textarea value={edit.trabajo_realizado} onChange={e => setEdit({...edit, trabajo_realizado: e.target.value})} rows={3} /></div>
              <div className="field"><label>Diagnóstico</label><textarea value={edit.diagnostico} onChange={e => setEdit({...edit, diagnostico: e.target.value})} rows={2} /></div>
              <div className="row">
                <div className="field"><label>Precio actual (USD)</label><input type="number" step="0.01" value={edit.precio_usd} onChange={e => setEdit({...edit, precio_usd: e.target.value})} /></div>
                <div className="field"><label>Cotización (USD)</label><input type="number" step="0.01" value={edit.cotizacion_usd} onChange={e => setEdit({...edit, cotizacion_usd: e.target.value})} /></div>
              </div>
              <div className="field"><label>Detalle cotización</label><input value={edit.detalle_cotizacion} onChange={e => setEdit({...edit, detalle_cotizacion: e.target.value})} /></div>
              <div className="row">
                <div className="field"><label>Aprobación</label>
                  <select value={edit.aprobacion_tipo} onChange={e => setEdit({...edit, aprobacion_tipo: e.target.value})}>
                    <option value="">Sin aprobación</option>
                    <option value="PRESENCIAL">Presencial</option>
                    <option value="TELEFONICA">Telefónica</option>
                    <option value="WHATSAPP">WhatsApp</option>
                  </select>
                </div>
                <div className="field"><label>Motivo no reparada</label><input value={edit.motivo_no_reparada} onChange={e => setEdit({...edit, motivo_no_reparada: e.target.value})} /></div>
              </div>
              <div className="flex gap-2 flex-wrap mb-2">
                <label><input type="checkbox" checked={edit.es_cambio_pantalla} onChange={e => setEdit({...edit, es_cambio_pantalla: e.target.checked})} /> Cambio de pantalla</label>
                <label><input type="checkbox" checked={edit.incluye_vidrio_templado} onChange={e => setEdit({...edit, incluye_vidrio_templado: e.target.checked})} /> Vidrio templado</label>
              </div>
              {edit.es_cambio_pantalla && (
                <div className="field"><label>Fecha colocación pantalla</label><input type="date" value={edit.fecha_colocacion_pantalla} onChange={e => setEdit({...edit, fecha_colocacion_pantalla: e.target.value})} /></div>
              )}
              <button className="success" onClick={guardarCambios}>Guardar cambios</button>
            </div>
          )}
        </div>
      )}

      {(orden.estado === 'LISTA' || orden.estado === 'NO_REPARADA') && (user.roles.includes('VENTAS') || esAdmin) && (
        <div className="card">
          <h2>Aviso y entrega</h2>
          <div className="flex gap-2 flex-wrap">
            {!orden.aviso_iniciado_en && <button onClick={avisoWhatsApp}>📱 Avisar por WhatsApp</button>}
            {orden.aviso_iniciado_en && !orden.cliente_avisado_en && <button className="success" onClick={confirmarAviso}>✓ Confirmar cliente avisado</button>}
            {orden.cliente_avisado_en && <span className="badge LISTA">Cliente avisado ✓</span>}
            <Link to="/pos"><button>Cobrar y entregar</button></Link>
          </div>
          {orden.aviso_iniciado_en && <div className="small mt-2">Aviso iniciado: {orden.aviso_iniciado_en.replace('T',' ').slice(0,16)}</div>}
          {orden.cliente_avisado_en && <div className="small">Cliente avisado: {orden.cliente_avisado_en.replace('T',' ').slice(0,16)}</div>}
        </div>
      )}

      {orden.repuestos.length > 0 && (
        <div className="card">
          <h2>Repuestos consumidos</h2>
          <table>
            <thead><tr><th>Producto</th><th className="text-right">Cantidad</th>{esAdmin && <th className="text-right">Costo</th>}</tr></thead>
            <tbody>
              {orden.repuestos.map(r => (
                <tr key={r.id}><td>{r.producto_nombre}</td><td className="text-right">{r.cantidad}</td>{esAdmin && <td className="text-right">{r.costo_unitario_usd ? `$${r.costo_unitario_usd}` : '-'}</td>}</tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {orden.pagos.length > 0 && (
        <div className="card">
          <h2>Pagos / abonos</h2>
          <table>
            <thead><tr><th>Fecha</th><th>Tipo</th><th className="text-right">Monto USD</th><th>Componentes</th></tr></thead>
            <tbody>
              {orden.pagos.map(p => (
                <tr key={p.id}><td className="small">{p.fecha_hora?.replace('T',' ').slice(0,16)}</td><td>{p.tipo}</td><td className="text-right">${p.monto_usd?.toFixed(2)}</td><td className="small">{p.componentes || '-'}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {esAdmin && orden.estado !== 'ANULADA' && orden.estado !== 'ENTREGADA' && (
        <div className="card">
          <h2>Anular orden</h2>
          <button className="danger" onClick={async () => {
            const motivo = prompt('Motivo de anulación:');
            if (!motivo) return;
            try { await apiPost(`/ordenes/${id}/anular`, { motivo }); load(); } catch (e) { alert(e.error?.message); }
          }}>Anular orden</button>
        </div>
      )}
    </div>
  );
}
