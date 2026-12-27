import { useEffect, useState } from 'react';
import { XCircle } from 'lucide-react';
import { api } from '../../services/api';
import { Booking } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';
import { extractErrorMessage, formatCOP, formatTimeShort } from '../../utils/format';

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filter, setFilter] = useState<string>('TODAS');
  const [cancelingId, setCancelingId] = useState<number | null>(null);
  const [motivo, setMotivo] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadBookings = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get<Booking[]>('/reservas/mis-reservas');
      setBookings(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'No se pudieron cargar tus reservas.'));
    } finally {
      setLoading(false);
    }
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
            const canCancel = b.estado === 'CONFIRMADA' || b.estado === 'PENDIENTE_PAGO';
            return (
              <div key={b.id} className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-3">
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
                    </p>
                    {b.motivoCancelacion && (
                      <p className="text-xs text-rose-600">Motivo cancelación: {b.motivoCancelacion}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={b.estado} />
                    <StatusBadge status={b.estadoPago} />
                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => setCancelingId(cancelingId === b.id ? null : b.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-black text-black hover:bg-black hover:text-white text-xs font-bold transition cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Cancelar</span>
                      </button>
                    )}
                  </div>
                </div>

                {cancelingId === b.id && (
                  <div className="pt-3 border-t border-neutral-100 flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={motivo}
                      onChange={(e) => setMotivo(e.target.value)}
                      placeholder="Motivo de cancelación..."
                      className="flex-1 px-3 py-2 rounded-xl border border-neutral-300 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => void handleCancel(b.id)}
                      className="px-4 py-2 rounded-xl bg-black hover:bg-[#171717] text-white text-sm font-bold cursor-pointer"
                    >
                      Confirmar cancelación
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
