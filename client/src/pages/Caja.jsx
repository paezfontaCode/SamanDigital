// Caja.jsx
import React, { useState, useEffect, useContext } from 'react';
import { apiGet, apiPost } from '../api';
import { AuthContext } from '../App.jsx';

export default function Caja() {
  const { user } = useContext(AuthContext);
  const esAdmin = user.roles.includes('ADMIN');
  const [caja, setCaja] = useState(null);
  const [loading, setLoading] = useState(false);
  const [abrirForm, setAbrirForm] = useState(false);
  const [saldos, setSaldos] = useState([{ metodo_pago: 'EFECTIVO_USD', moneda: 'USD', monto: 0 }, { metodo_pago: 'EFECTIVO_BS', moneda: 'BS', monto: 0 }]);
  const [egreso, setEgreso] = useState({ monto: 0, moneda: 'USD', metodo_pago: 'EFECTIVO_USD', categoria_egreso: 'OTROS', nota: '' });
  const [cierre, setCierre] = useState({ diferencia_usd: 0, diferencia_bs: 0, explicacion_diferencia: '' });

  async function load() {
    setLoading(true);
    try {
      const r = await apiGet('/caja/actual');
      setCaja(r.data);
    } finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  async function abrirCaja() {
    try {
      await apiPost('/caja/apertura', { saldos_iniciales: saldos });
      setAbrirForm(false);
      load();
    } catch (e) { alert(e.error?.message); }
  }

  async function registrarEgreso() {
    try {
      await apiPost('/caja/egreso', egreso);
      setEgreso({ monto: 0, moneda: 'USD', metodo_pago: 'EFECTIVO_USD', categoria_egreso: 'OTROS', nota: '' });
      load();
    } catch (e) { alert(e.error?.message); }
  }

  async function cerrarCaja() {
    try {
      await apiPost('/caja/cierre', cierre);
      setCierre({ diferencia_usd: 0, diferencia_bs: 0, explicacion_diferencia: '' });
      load();
    } catch (e) { alert(e.error?.message); }
  }

  if (loading) return <div className="text-center" style={{ padding: 50 }}>Cargando...</div>;

  return (
    <div>
      <div className="header"><h1>Caja bimoneda</h1></div>

      {!caja && (
        <div className="card">
          <h2>No hay caja abierta</h2>
          {esAdmin ? (
            abrirForm ? (
              <div>
                <h3 className="mb-1">Saldos iniciales</h3>
                {saldos.map((s, i) => (
                  <div key={i} className="row mb-1">
                    <select value={s.metodo_pago} onChange={e => setSaldos(saldos.map((x, j) => j === i ? { ...x, metodo_pago: e.target.value } : x))}>
                      <option value="EFECTIVO_USD">Efectivo USD</option>
                      <option value="EFECTIVO_BS">Efectivo Bs</option>
                      <option value="PAGO_MOVIL">Pago Móvil</option>
                      <option value="TRANSFERENCIA">Transferencia</option>
                      <option value="POS">POS</option>
                      <option value="ZELLE">Zelle</option>
                      <option value="BINANCE_USDT">Binance/USDT</option>
                    </select>
                    <select value={s.moneda} onChange={e => setSaldos(saldos.map((x, j) => j === i ? { ...x, moneda: e.target.value } : x))}>
                      <option value="USD">USD</option>
                      <option value="BS">Bs</option>
                    </select>
                    <input type="number" step="0.01" placeholder="Monto" value={s.monto} onChange={e => setSaldos(saldos.map((x, j) => j === i ? { ...x, monto: Number(e.target.value) } : x))} />
                  </div>
                ))}
                <button style={{ background: '#666', padding: '6px 12px' }} onClick={() => setSaldos([...saldos, { metodo_pago: 'EFECTIVO_USD', moneda: 'USD', monto: 0 }])}>+ Agregar</button>
                <div className="mt-2">
                  <button className="success" onClick={abrirCaja}>Abrir caja</button>
                  <button style={{ background: '#666', marginLeft: 8 }} onClick={() => setAbrirForm(false)}>Cancelar</button>
                </div>
              </div>
            ) : (
              <button className="success" onClick={() => setAbrirForm(true)}>+ Abrir caja</button>
            )
          ) : (
            <p className="small">Pide al ADMIN que abra la caja.</p>
          )}
        </div>
      )}

      {caja && (
        <>
          <div className="card">
            <h2>Caja abierta</h2>
            <p><strong>Apertura:</strong> {caja.fecha_apertura?.replace('T',' ').slice(0,16)}</p>
            <p><strong>Estado:</strong> <span className="badge LISTA">{caja.estado}</span></p>
          </div>

          <div className="card">
            <h2 className="mb-2">Totales por método/moneda</h2>
            <table>
              <thead><tr><th>Método</th><th>Moneda</th><th className="text-right">Total</th><th className="text-right">Movimientos</th></tr></thead>
              <tbody>
                {caja.totales?.map((t, i) => (
                  <tr key={i}><td>{t.metodo_pago}</td><td>{t.moneda}</td><td className="text-right">{t.total.toFixed(2)}</td><td className="text-right">{t.count}</td></tr>
                ))}
                {caja.totales?.length === 0 && <tr><td colSpan={4} className="text-center small">Sin movimientos</td></tr>}
              </tbody>
            </table>
          </div>

          {esAdmin && (
            <>
              <div className="card">
                <h2 className="mb-2">Registrar egreso</h2>
                <div className="row mb-2">
                  <input type="number" step="0.01" placeholder="Monto" value={egreso.monto} onChange={e => setEgreso({...egreso, monto: Number(e.target.value)})} />
                  <select value={egreso.moneda} onChange={e => setEgreso({...egreso, moneda: e.target.value})}>
                    <option value="USD">USD</option><option value="BS">Bs</option>
                  </select>
                  <select value={egreso.metodo_pago} onChange={e => setEgreso({...egreso, metodo_pago: e.target.value})}>
                    <option value="EFECTIVO_USD">Efectivo USD</option><option value="EFECTIVO_BS">Efectivo Bs</option>
                    <option value="PAGO_MOVIL">Pago Móvil</option><option value="TRANSFERENCIA">Transferencia</option>
                  </select>
                  <select value={egreso.categoria_egreso} onChange={e => setEgreso({...egreso, categoria_egreso: e.target.value})}>
                    <option value="ALQUILER">Alquiler</option><option value="SERVICIOS">Servicios</option>
                    <option value="COMPRA_MERCANCIA">Compra mercancía</option>
                    <option value="TRANSPORTE">Transporte</option><option value="OTROS">Otros</option>
                  </select>
                </div>
                <input placeholder="Nota" value={egreso.nota} onChange={e => setEgreso({...egreso, nota: e.target.value})} className="mb-2" />
                <button onClick={registrarEgreso}>Registrar egreso</button>
              </div>

              <div className="card">
                <h2 className="mb-2">Cerrar caja</h2>
                <div className="row mb-2">
                  <div className="field"><label>Diferencia USD</label><input type="number" step="0.01" value={cierre.diferencia_usd} onChange={e => setCierre({...cierre, diferencia_usd: Number(e.target.value)})} /></div>
                  <div className="field"><label>Diferencia Bs</label><input type="number" step="0.01" value={cierre.diferencia_bs} onChange={e => setCierre({...cierre, diferencia_bs: Number(e.target.value)})} /></div>
                </div>
                <input placeholder="Explicación de diferencia (si aplica)" value={cierre.explicacion_diferencia} onChange={e => setCierre({...cierre, explicacion_diferencia: e.target.value})} className="mb-2" />
                <button className="danger" onClick={cerrarCaja}>Cerrar caja</button>
              </div>
            </>
          )}

          <div className="card">
            <h2 className="mb-2">Movimientos recientes {caja.es_resumen && '(resumen)'}</h2>
            <table>
              <thead><tr><th>Fecha</th><th>Tipo</th><th>Método</th><th>Moneda</th><th className="text-right">Monto</th><th>Usuario</th></tr></thead>
              <tbody>
                {caja.movimientos?.map(m => (
                  <tr key={m.id}>
                    <td className="small">{m.fecha_hora?.replace('T',' ').slice(0,16)}</td>
                    <td><span className="badge" style={{ background: '#eee' }}>{m.tipo_movimiento}</span></td>
                    <td className="small">{m.metodo_pago}</td>
                    <td>{m.moneda}</td>
                    <td className="text-right" style={{ color: m.monto < 0 ? '#cc3333' : '#2da44e' }}>{m.monto.toFixed(2)}</td>
                    <td className="small">{m.username}</td>
                  </tr>
                ))}
                {caja.movimientos?.length === 0 && <tr><td colSpan={6} className="text-center small">Sin movimientos</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
