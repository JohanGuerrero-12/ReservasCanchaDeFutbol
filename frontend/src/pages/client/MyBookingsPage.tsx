import { useEffect, useState } from 'react';
import { XCircle } from 'lucide-react';
import { api } from '../../services/api';
import { Booking } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';
import { extractErrorMessage, formatCOP, formatTimeShort } from '../../utils/format';

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filter, setFilter] = useState<string>('TODAS');
  const [minMinutes, setMinMinutes] = useState<number>(60);
  const [confirmBooking, setConfirmBooking] = useState<Booking | null>(null);
  const [motivo, setMotivo] = useState('');
  const [loading, setLoading] = useState(true);
  const [canceling, setCanceling] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadBookings = async () => {
    setLoading(true);
    setError('');
    try {
      const [bookRes, cfgRes] = await Promise.all([
        api.get<Booking[]>('/reservas/mis-reservas'),
        api.get<{ minutosMinimosCancelacion?: number }>('/configuracion/publica'),
      ]);
      setBookings(bookRes.data);
      if (cfgRes.data?.minutosMinimosCancelacion) {
        setMinMinutes(cfgRes.data.minutosMinimosCancelacion);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'No se pudieron cargar tus reservas.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadBookings();
  }, []);

  const canClientCancel = (b: Booking): boolean => {
    if (b.estado !== 'CONFIRMADA' && b.estado !== 'PENDIENTE_PAGO') return false;
    const start = new Date(`${b.fecha}T${b.horaInicio}`);
    const now = new Date();
    const diffMs = start.getTime() - now.getTime();
    return diffMs >= minMinutes * 60 * 1000;
  };

  const handleConfirmCancel = async () => {
    if (!confirmBooking) return;
    setError('');
    setMessage('');
    setCanceling(true);
    try {
      await api.patch(`/reservas/${confirmBooking.id}/cancelar`, {
        motivo: motivo.trim() || 'Cancelada por el cliente',
      });
      setConfirmBooking(null);
      setMotivo('');
      setMessage('Reserva cancelada correctamente. El horario volvió a quedar disponible.');
      await loadBookings();
    } catch (err) {
      setConfirmBooking(null);
      setError(extractErrorMessage(err, 'No fue posible cancelar la reserva.'));
    } finally {
      setCanceling(false);
    }
  };

  const filtered = bookings.filter((b) => {
    if (filter === 'TODAS') return true;
    if (filter === 'PENDIENTES') return b.estado === 'PENDIENTE_PAGO';
    if (filter === 'CONFIRMADAS') return b.estado === 'CONFIRMADA';
    if (filter === 'CANCELADAS') return b.estado === 'CANCELADA' || b.estado === 'EXPIRADA';
    if (filter === 'FINALIZADAS') return b.estado === 'COMPLETADA' || b.estado === 'NO_ASISTIO';
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h1 className="text-2xl font-black text-black uppercase tracking-tight">Mis reservas</h1>
        <div className="flex flex-wrap gap-1.5">
          {['TODAS', 'PENDIENTES', 'CONFIRMADAS', 'FINALIZADAS', 'CANCELADAS'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                filter === tab
                  ? 'bg-black text-white'
                  : 'bg-white text-[#171717] border border-neutral-300 hover:border-black'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {message && <div className="p-3 rounded-xl bg-[#F3F3F3] border border-black text-black text-sm font-semibold">{message}</div>}
      {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}

      {loading ? (
        <div className="bg-white rounded-2xl border border-neutral-200 p-6 text-sm text-[#525252]">Cargando tus reservas...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-neutral-200 p-6 text-sm text-[#525252]">
          No tienes reservas en esta categoría.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((b) => {
            const allowCancel = canClientCancel(b);
            return (
              <div key={b.id} className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="space-y-1">
                    <p className="font-extrabold text-black">
                      {b.codigoReserva} · {b.canchaNombre} ({b.canchaModalidad})
                    </p>
                    <p className="text-sm text-[#171717]">
                      {b.fecha} · {formatTimeShort(b.horaInicio)} - {formatTimeShort(b.horaFin)} ({b.duracionMinutos} min) ·{' '}
                      <span className="font-black">{formatCOP(b.precioAplicado)}</span> ({b.metodoReserva})
                    </p>
                    <p className="text-xs text-[#525252]">
                      Creada el: {b.createdAt.replace('T', ' ').slice(0, 16)}
                      {b.valorPagado > 0 && ` · Pagado: ${formatCOP(b.valorPagado)} · Saldo: ${formatCOP(b.saldoPendiente)}`}
                    </p>
                    {b.motivoCancelacion && (
                      <p className="text-xs text-rose-600">Motivo cancelación: {b.motivoCancelacion}</p>
                    )}
                    {b.estado === 'CANCELADA' && b.tienePagosAsociados && (
                      <p className="text-xs text-[#525252] font-medium">
                        Esta reserva tiene pagos registrados asociados; su gestión corresponde al administrador.
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={b.estado} />
                    <StatusBadge status={b.estadoPago} />
                    {allowCancel && (
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmBooking(b);
                          setMotivo('');
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-black text-black hover:bg-black hover:text-white text-xs font-bold transition cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Cancelar reserva</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Ventana de confirmación de cancelación */}
      {confirmBooking && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-2xl border border-neutral-200 p-6 space-y-4 shadow-2xl">
            <h2 className="text-lg font-black text-black">
              ¿Estás seguro de que deseas cancelar esta reserva?
            </h2>
            <p className="text-sm text-[#525252]">
              Una vez cancelada, el horario volverá a estar disponible para otros clientes.
            </p>
            <div className="p-3 rounded-xl bg-[#F3F3F3] text-xs space-y-0.5">
              <p className="font-bold text-black">{confirmBooking.codigoReserva} · {confirmBooking.canchaNombre}</p>
              <p className="text-[#525252]">
                {confirmBooking.fecha} · {formatTimeShort(confirmBooking.horaInicio)} - {formatTimeShort(confirmBooking.horaFin)}
              </p>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#171717] mb-1">Motivo (opcional)</label>
              <input
                type="text"
                maxLength={255}
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                placeholder="Ej. Cambio de planes..."
                className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={canceling}
                onClick={() => setConfirmBooking(null)}
                className="px-4 py-2 rounded-xl border border-black bg-white text-black hover:bg-[#F3F3F3] text-sm font-bold cursor-pointer"
              >
                Volver
              </button>
              <button
                type="button"
                disabled={canceling}
                onClick={() => void handleConfirmCancel()}
                className="px-4 py-2 rounded-xl bg-black hover:bg-[#171717] text-white text-sm font-bold cursor-pointer disabled:opacity-60"
              >
                {canceling ? 'Cancelando...' : 'Confirmar cancelación'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
