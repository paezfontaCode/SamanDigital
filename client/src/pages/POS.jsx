// POS.jsx
import React, { useState, useEffect } from 'react';
import { apiGet, apiPost } from '../api';

export default function POS() {
  const [productos, setProductos] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [carrito, setCarrito] = useState([]);
  const [cliente, setCliente] = useState(null);
  const [busCliente, setBusCliente] = useState('');
  const [clientesRes, setClientesRes] = useState([]);
  const [descuento, setDescuento] = useState(0);
  const [tasa, setTasa] = useState(50);
  const [componentes, setComponentes] = useState([{ moneda: 'USD', monto_en_moneda: 0, metodo_pago: 'EFECTIVO_USD' }]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiGet('/tasas/activa').then(r => r.data && setTasa(r.data.valor)).catch(() => {});
  }, []);

  async function buscar() {
    const r = await apiGet(`/productos?q=${encodeURIComponent(busqueda)}`);
    setProductos(r.data);
  }

  useEffect(() => {
    const t = setTimeout(buscar, 300);
    return () => clearTimeout(t);
  }, [busqueda]);

  async function buscarCliente() {
    if (busCliente.length < 2) return;
    const r = await apiGet(`/clientes?q=${encodeURIComponent(busCliente)}`);
    setClientesRes(r.data);
  }

  useEffect(() => {
    const t = setTimeout(buscarCliente, 300);
    return () => clearTimeout(t);
  }, [busCliente]);

  function agregarAlCarrito(p) {
    const existing = carrito.find(i => i.producto_id === p.id);
    if (existing) {
      setCarrito(carrito.map(i => i.producto_id === p.id ? { ...i, cantidad: i.cantidad + 1 } : i));
    } else {
      setCarrito([...carrito, { producto_id: p.id, descripcion: p.nombre, cantidad: 1, precio_unitario_usd: p.precio_usd, stock: p.stock_actual }]);
    }
  }

  function quitarDelCarrito(idx) {
    setCarrito(carrito.filter((_, i) => i !== idx));
  }

  const subtotal = carrito.reduce((s, i) => s + i.precio_unitario_usd * i.cantidad, 0);
  const total = Math.max(0, subtotal - Number(descuento || 0));
  const totalBs = (total * tasa).toFixed(2);

  const totalPagadoUsd = componentes.reduce((s, c) => {
    if (c.moneda === 'USD') return s + Number(c.monto_en_moneda || 0);
    return s + (Number(c.monto_en_moneda || 0) / Number(c.tasa_cambio || tasa));
  }, 0);
  const vuelto = Math.max(0, totalPagadoUsd - total);

  function addComponente() {
    setComponentes([...componentes, { moneda: 'USD', monto_en_moneda: 0, metodo_pago: 'EFECTIVO_USD', tasa_cambio: tasa }]);
  }
  function updateComponente(idx, field, value) {
    setComponentes(componentes.map((c, i) => i === idx ? { ...c, [field]: value, ...(field === 'moneda' ? { tasa_cambio: value === 'BS' ? tasa : 1 } : {}) } : c));
  }

  async function cobrar() {
    setLoading(true);
    try {
      if (carrito.length === 0) { alert('Carrito vacío'); return; }
      if (totalPagadoUsd < total - 0.01) { alert(`Pago insuficiente. Faltan $${(total - totalPagadoUsd).toFixed(2)}`); return; }
      const r = await apiPost('/ventas', {
        items: carrito.map(i => ({ producto_id: i.producto_id, cantidad: i.cantidad, descripcion: i.descripcion, precio_unitario_usd: i.precio_unitario_usd })),
        componentes: componentes.filter(c => Number(c.monto_en_moneda) > 0),
        cliente_id: cliente?.id || null,
        descuento_usd: Number(descuento) || 0,
      });
      alert(`Venta creada: ${r.data.numero_venta} — Total: $${r.data.totalUsd.toFixed(2)} — Vuelto: $${r.data.vuelto.toFixed(2)}`);
      setCarrito([]); setCliente(null); setBusCliente(''); setDescuento(0); setComponentes([{ moneda: 'USD', monto_en_moneda: 0, metodo_pago: 'EFECTIVO_USD' }]);
    } catch (e) {
      alert(e.error?.message || e.message);
    } finally { setLoading(false); }
  }

  return (
    <div>
      <div className="header"><h1>POS — Punto de venta</h1></div>
      <div className="grid2">
        <div className="card">
          <h2 className="mb-2">Productos</h2>
          <input placeholder="Buscar producto" value={busqueda} onChange={e => setBusqueda(e.target.value)} className="mb-2" />
          <div style={{ maxHeight: 400, overflowY: 'auto' }}>
            {productos.map(p => (
              <div key={p.id} style={{ padding: 10, border: '1px solid #eee', borderRadius: 6, marginBottom: 4, cursor: 'pointer' }} onClick={() => agregarAlCarrito(p)}>
                <strong>{p.nombre}</strong> — ${p.precio_usd?.toFixed(2)} <span className="small">({p.stock_actual} disp.)</span>
              </div>
            ))}
            {productos.length === 0 && <div className="small text-center">Escribe para buscar</div>}
          </div>
        </div>

        <div className="card">
          <h2 className="mb-2">Carrito</h2>
          <div className="field">
            <label>Cliente (opcional)</label>
            {cliente ? (
              <div className="row">
                <strong>{cliente.nombre_apellido}</strong>
                <button style={{ background: '#666', padding: '6px 12px' }} onClick={() => setCliente(null)}>Quitar</button>
              </div>
            ) : (
              <div>
                <input placeholder="Buscar cliente" value={busCliente} onChange={e => setBusCliente(e.target.value)} />
                {clientesRes.map(c => (
                  <div key={c.id} className="small" style={{ padding: 6, cursor: 'pointer' }} onClick={() => { setCliente(c); setBusCliente(''); setClientesRes([]); }}>
                    {c.nombre_apellido} — {c.nacionalidad}-{c.cedula}
                  </div>
                ))}
              </div>
            )}
          </div>

          <table>
            <thead><tr><th>Producto</th><th className="text-right">Precio</th><th className="text-right">Cant.</th><th className="text-right">Subtotal</th><th></th></tr></thead>
            <tbody>
              {carrito.map((i, idx) => (
                <tr key={idx}>
                  <td className="small">{i.descripcion}</td>
                  <td className="text-right">${i.precio_unitario_usd.toFixed(2)}</td>
                  <td className="text-right">
                    <input type="number" min="1" value={i.cantidad} style={{ width: 60, padding: 4 }} onChange={e => setCarrito(carrito.map((x, j) => j === idx ? { ...x, cantidad: Number(e.target.value) } : x))} />
                  </td>
                  <td className="text-right">${(i.precio_unitario_usd * i.cantidad).toFixed(2)}</td>
                  <td><button className="danger" style={{ padding: '4px 8px' }} onClick={() => quitarDelCarrito(idx)}>✕</button></td>
                </tr>
              ))}
              {carrito.length === 0 && <tr><td colSpan={5} className="text-center small">Carrito vacío</td></tr>}
            </tbody>
          </table>

          <div className="mt-2">
            <div className="row mb-1"><strong>Subtotal:</strong><span className="text-right">${subtotal.toFixed(2)}</span></div>
            <div className="row mb-1">
              <label>Descuento USD:</label>
              <input type="number" step="0.01" value={descuento} onChange={e => setDescuento(e.target.value)} style={{ width: 100 }} />
            </div>
            <div className="row mb-1"><strong>Total USD:</strong><span className="text-right" style={{ fontSize: 20, color: '#0066cc' }}>${total.toFixed(2)}</span></div>
            <div className="row mb-1"><span className="small">Equiv. Bs (tasa {tasa}):</span><span className="text-right small">Bs {totalBs}</span></div>
          </div>

          <h3 className="mt-2 mb-1">Pagos</h3>
          {componentes.map((c, idx) => (
            <div key={idx} className="row mb-1">
              <select value={c.metodo_pago} onChange={e => updateComponente(idx, 'metodo_pago', e.target.value)}>
                <option value="EFECTIVO_USD">Efectivo USD</option>
                <option value="EFECTIVO_BS">Efectivo Bs</option>
                <option value="PAGO_MOVIL">Pago Móvil</option>
                <option value="TRANSFERENCIA">Transferencia</option>
                <option value="POS">POS</option>
                <option value="ZELLE">Zelle</option>
                <option value="BINANCE_USDT">Binance/USDT</option>
              </select>
              <select value={c.moneda} onChange={e => updateComponente(idx, 'moneda', e.target.value)}>
                <option value="USD">USD</option>
                <option value="BS">Bs</option>
              </select>
              <input type="number" step="0.01" placeholder="Monto" value={c.monto_en_moneda} onChange={e => updateComponente(idx, 'monto_en_moneda', Number(e.target.value))} />
              {c.moneda === 'BS' && <input type="number" step="0.01" placeholder="Tasa" value={c.tasa_cambio || tasa} onChange={e => updateComponente(idx, 'tasa_cambio', Number(e.target.value))} />}
            </div>
          ))}
          <button style={{ background: '#666', padding: '6px 12px' }} onClick={addComponente}>+ Componente</button>

          <div className="mt-2">
            <div className="row mb-1"><strong>Pagado:</strong><span className="text-right">${totalPagadoUsd.toFixed(2)}</span></div>
            <div className="row mb-1"><strong>Vuelto:</strong><span className="text-right">${vuelto.toFixed(2)}</span></div>
          </div>

          <button className="success" style={{ width: '100%', padding: 16, fontSize: 18, marginTop: 16 }} onClick={cobrar} disabled={loading || carrito.length === 0}>
            {loading ? 'Procesando...' : `Cobrar $${total.toFixed(2)}`}
          </button>
        </div>
      </div>
    </div>
  );
}
