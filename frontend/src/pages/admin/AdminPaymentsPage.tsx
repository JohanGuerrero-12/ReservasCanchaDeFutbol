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
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [pRes, bRes] = await Promise.all([
        api.get<Payment[]>('/admin/pagos'),
        api.get<Booking[]>('/admin/reservas'),
      ]);
      setPayments(pRes.data);
      setBookings(
        bRes.data.filter(
          (b) => b.estado !== 'CANCELADA' && b.estado !== 'EXPIRADA' && b.saldoPendiente > 0
        )
      );
    } catch (err) {
      setError(extractErrorMessage(err, 'No se pudo cargar la información de pagos.'));
    } finally {
      setLoading(false);
    }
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
      <h1 className="text-2xl font-black text-black uppercase tracking-tight">Pagos presenciales y en línea</h1>

      {message && <div className="p-3 rounded-xl bg-[#F3F3F3] border border-black text-black text-sm font-semibold">{message}</div>}
      {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-neutral-200 p-6 grid sm:grid-cols-5 gap-3">
        <select
          required
          value={reservaId}
          onChange={(e) => setReservaId(e.target.value)}
          className="sm:col-span-2 px-3 py-2.5 rounded-xl border border-neutral-300 text-sm"
        >
          <option value="">Reserva con saldo pendiente...</option>
          {bookings.map((b) => (
            <option key={b.id} value={b.id}>
              {b.codigoReserva} · {b.canchaModalidad} · {b.clienteNombre} (Saldo: {formatCOP(b.saldoPendiente)})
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
          className="px-3 py-2.5 rounded-xl border border-neutral-300 text-sm"
        />
        <select
          value={metodoPago}
          onChange={(e) => setMetodoPago(e.target.value as 'EFECTIVO' | 'TRANSFERENCIA' | 'OTRO')}
          className="px-3 py-2.5 rounded-xl border border-neutral-300 text-sm"
        >
          <option value="EFECTIVO">Efectivo</option>
          <option value="TRANSFERENCIA">Transferencia</option>
          <option value="OTRO">Otro</option>
        </select>
        <input
          type="text"
          placeholder="Referencia / Comprobante"
          value={comprobanteReferencia}
          onChange={(e) => setComprobanteReferencia(e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-neutral-300 text-sm"
        />
        <button type="submit" className="sm:col-span-5 sm:w-fit px-5 py-2.5 rounded-xl bg-black hover:bg-[#171717] text-white text-sm font-bold cursor-pointer">
          Registrar pago presencial
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-neutral-200 overflow-x-auto">
        {loading ? (
          <div className="p-6 text-sm text-[#525252]">Cargando historial de pagos...</div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F3F3F3] border-b border-neutral-200 text-[#171717]">
              <tr>
                <th className="px-4 py-3 font-bold">Reserva</th>
                <th className="px-4 py-3 font-bold">Cliente</th>
                <th className="px-4 py-3 font-bold">Fecha / Hora</th>
                <th className="px-4 py-3 font-bold">Método</th>
                <th className="px-4 py-3 font-bold">Valor pagado</th>
                <th className="px-4 py-3 font-bold">Saldo pendiente</th>
                <th className="px-4 py-3 font-bold">Estado</th>
                <th className="px-4 py-3 font-bold">Responsable</th>
                <th className="px-4 py-3 font-bold">Referencia</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {payments.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-6 text-center text-[#525252]">No hay pagos registrados.</td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-bold">{p.codigoReserva}</td>
                    <td className="px-4 py-3">{p.clienteNombre}</td>
                    <td className="px-4 py-3 text-xs text-[#525252]">
                      {(p.confirmadoEn || p.createdAt).replace('T', ' ').slice(0, 16)}
                    </td>
                    <td className="px-4 py-3">{p.metodoPago} ({p.tipoPago})</td>
                    <td className="px-4 py-3 font-black text-black">{formatCOP(p.monto)}</td>
                    <td className="px-4 py-3 font-semibold text-[#525252]">{formatCOP(p.saldoPendiente)}</td>
                    <td className="px-4 py-3"><StatusBadge status={p.estado} /></td>
                    <td className="px-4 py-3 text-xs">{p.registradoPorNombre || '-'}</td>
                    <td className="px-4 py-3 text-xs text-[#525252]">
                      {p.comprobanteReferencia || p.referenciaUnica}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
