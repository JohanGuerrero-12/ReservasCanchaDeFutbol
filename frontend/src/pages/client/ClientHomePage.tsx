import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus, Clock } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Booking } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';
import { extractErrorMessage, formatCOP, formatTimeShort } from '../../utils/format';
import { BRAND_NAME } from '../../utils/brand';

export function ClientHomePage() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    void api
      .get<Booking[]>('/reservas/mis-reservas')
      .then((r) => setBookings(r.data))
      .catch((err) => setError(extractErrorMessage(err, 'No se pudieron cargar tus reservas.')));
  }, []);

  const upcoming = bookings.filter((b) => b.estado === 'CONFIRMADA' || b.estado === 'PENDIENTE_PAGO');

  return (
    <div className="space-y-6">
      <div className="bg-black text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border border-neutral-800">
        <div>
          <p className="text-xs uppercase tracking-widest text-neutral-400 font-bold">{BRAND_NAME}</p>
          <h1 className="text-2xl font-black mt-1">Hola, {user?.nombreCompleto}</h1>
          <p className="text-neutral-300 text-sm mt-1">Gestiona tus reservas en nuestras canchas 5 vs 5, 8 vs 8 y 11 vs 11.</p>
        </div>
        <Link
          to="/cliente/reservar"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-black hover:bg-neutral-200 font-bold text-sm transition shrink-0"
        >
          <CalendarPlus className="w-4 h-4" />
          <span>Nueva reserva</span>
        </Link>
      </div>

      {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}

      <div className="bg-white rounded-2xl border border-neutral-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-extrabold uppercase">Próximas reservas activas ({upcoming.length})</h2>
          <Link to="/cliente/mis-reservas" className="text-xs font-bold text-black hover:underline">
            Ver todas →
          </Link>
        </div>
        {upcoming.length === 0 ? (
          <p className="text-sm text-[#525252]">No tienes reservas próximas activas.</p>
        ) : (
          <div className="space-y-3">
            {upcoming.slice(0, 5).map((b) => (
              <div key={b.id} className="p-4 rounded-xl border border-neutral-200 bg-[#F3F3F3] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <p className="font-bold text-black">
                    {b.codigoReserva} · {b.canchaNombre} ({b.canchaModalidad})
                  </p>
                  <p className="text-sm text-[#525252] flex items-center gap-1.5 mt-0.5">
                    <Clock className="w-4 h-4 text-black" />
                    {b.fecha} · {formatTimeShort(b.horaInicio)} - {formatTimeShort(b.horaFin)} ({b.duracionMinutos} min) ·{' '}
                    <span className="font-bold text-black">{formatCOP(b.precioAplicado)}</span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={b.estado} />
                  <StatusBadge status={b.estadoPago} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
