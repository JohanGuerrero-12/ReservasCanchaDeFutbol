import { useEffect, useState } from 'react';
import { XCircle } from 'lucide-react';
import { api } from '../../services/api';
import { Booking } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';
import { extractErrorMessage, formatCOP, formatTimeShort } from '../../utils/format';

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [cancelingId, setCancelingId] = useState<number | null>(null);
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadBookings = async () => {
    const { data } = await api.get<Booking[]>('/reservas/mis-reservas');
    setBookings(data);
  };

  useEffect(() => {
    void loadBookings();
  }, []);

  const handleCancel = async (id: number) => {
    setError('');
    setMessage('');
    if (motivo.trim().length < 3) {
      setError('Ingresa un motivo de cancelación (mínimo 3 caracteres).');
      return;
    }
    try {
      await api.patch(`/reservas/${id}/cancelar`, { motivo });
      setCancelingId(null);
      setMotivo('');
      setMessage('Reserva cancelada correctamente.');
      await loadBookings();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Mis reservas e historial</h1>

      {message && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">{message}</div>}
      {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}

      <div className="space-y-3">
        {bookings.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 text-sm text-slate-500">
            Aún no tienes reservas registradas.
          </div>
        ) : (
          bookings.map((b) => {
            const canCancel = b.estado === 'CONFIRMADA' || b.estado === 'PENDIENTE_PAGO';
            return (
              <div key={b.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <p className="font-bold text-slate-900">{b.codigoReserva} · {b.canchaNombre}</p>
                    <p className="text-sm text-slate-600">
                      {b.fecha} · {formatTimeShort(b.horaInicio)} - {formatTimeShort(b.horaFin)} ·{' '}
                      <span className="font-semibold">{formatCOP(b.precioAplicado)}</span> ({b.metodoReserva})
                    </p>
                    {b.motivoCancelacion && (
                      <p className="text-xs text-rose-600 mt-1">Motivo cancelación: {b.motivoCancelacion}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={b.estado} />
                    <StatusBadge status={b.estadoPago} />
                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => setCancelingId(cancelingId === b.id ? null : b.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Cancelar</span>
                      </button>
                    )}
                  </div>
                </div>

                {cancelingId === b.id && (
                  <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={motivo}
                      onChange={(e) => setMotivo(e.target.value)}
                      placeholder="Motivo de cancelación..."
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => void handleCancel(b.id)}
                      className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold cursor-pointer"
                    >
                      Confirmar cancelación
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
