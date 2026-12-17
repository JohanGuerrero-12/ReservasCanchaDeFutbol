import { FormEvent, useEffect, useState } from 'react';
import { api } from '../../services/api';
import { Booking, Payment } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';
import { extractErrorMessage, formatCOP } from '../../utils/format';

export function AdminPaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [reservaId, setReservaId] = useState('');
  const [monto, setMonto] = useState('');
  const [metodoPago, setMetodoPago] = useState<'EFECTIVO' | 'TRANSFERENCIA' | 'OTRO'>('EFECTIVO');
  const [comprobanteReferencia, setComprobanteReferencia] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadData = async () => {
    const [pRes, bRes] = await Promise.all([
      api.get<Payment[]>('/admin/pagos'),
      api.get<Booking[]>('/admin/reservas'),
    ]);
    setPayments(pRes.data);
    setBookings(bRes.data.filter((b) => b.estado !== 'CANCELADA' && b.estado !== 'EXPIRADA' && b.estadoPago !== 'PAGADO'));
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await api.post('/admin/pagos', {
        reservaId: Number(reservaId),
        monto: Number(monto),
        metodoPago,
        comprobanteReferencia: comprobanteReferencia.trim() || null,
      });
      setMessage('Pago presencial registrado correctamente.');
      setReservaId('');
      setMonto('');
      setComprobanteReferencia('');
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Pagos presenciales y en línea</h1>

      {message && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">{message}</div>}
      {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-6 grid sm:grid-cols-5 gap-3">
        <select
          required
          value={reservaId}
          onChange={(e) => setReservaId(e.target.value)}
          className="sm:col-span-2 px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
        >
          <option value="">Reserva con saldo pendiente...</option>
          {bookings.map((b) => (
            <option key={b.id} value={b.id}>
              {b.codigoReserva} · {b.clienteNombre} ({formatCOP(b.precioAplicado)} - {b.estadoPago})
            </option>
          ))}
        </select>
        <input
          type="number"
          min={1}
          required
          placeholder="Valor COP"
          value={monto}
          onChange={(e) => setMonto(e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
        />
        <select
          value={metodoPago}
          onChange={(e) => setMetodoPago(e.target.value as 'EFECTIVO' | 'TRANSFERENCIA' | 'OTRO')}
          className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
        >
          <option value="EFECTIVO">Efectivo</option>
          <option value="TRANSFERENCIA">Transferencia</option>
          <option value="OTRO">Otro</option>
        </select>
        <input
          type="text"
          placeholder="Comprobante (opcional)"
          value={comprobanteReferencia}
          onChange={(e) => setComprobanteReferencia(e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
        />
        <button type="submit" className="sm:col-span-5 sm:w-fit px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer">
          Registrar pago presencial
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="px-4 py-3 font-semibold">Reserva</th>
              <th className="px-4 py-3 font-semibold">Cliente</th>
              <th className="px-4 py-3 font-semibold">Referencia</th>
              <th className="px-4 py-3 font-semibold">Método / Canal</th>
              <th className="px-4 py-3 font-semibold">Monto</th>
              <th className="px-4 py-3 font-semibold">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {payments.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3 font-semibold">{p.codigoReserva}</td>
                <td className="px-4 py-3">{p.clienteNombre}</td>
                <td className="px-4 py-3 text-xs text-slate-600">{p.referenciaUnica}</td>
                <td className="px-4 py-3">{p.metodoPago} ({p.tipoPago})</td>
                <td className="px-4 py-3 font-bold text-emerald-700">{formatCOP(p.monto)}</td>
                <td className="px-4 py-3"><StatusBadge status={p.estado} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
