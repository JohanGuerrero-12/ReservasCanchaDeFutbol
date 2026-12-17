import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus, Clock } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Booking } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';
import { formatCOP, formatTimeShort } from '../../utils/format';

export function ClientHomePage() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);

  useEffect(() => {
    void api.get<Booking[]>('/reservas/mis-reservas').then((r) => setBookings(r.data));
  }, []);

  const upcoming = bookings.filter((b) => b.estado === 'CONFIRMADA' || b.estado === 'PENDIENTE_PAGO');

  return (
    <div className="space-y-6">
      <div className="bg-emerald-900 text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Hola, {user?.nombreCompleto}</h1>
          <p className="text-emerald-200 text-sm mt-1">Gestiona tus reservas y horarios en la cancha sintética.</p>
        </div>
        <Link
          to="/cliente/reservar"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition"
        >
          <CalendarPlus className="w-4 h-4" />
          <span>Nueva reserva</span>
        </Link>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <h2 className="text-lg font-bold mb-4">Próximas reservas activas ({upcoming.length})</h2>
        {upcoming.length === 0 ? (
          <p className="text-sm text-slate-500">No tienes reservas próximas activas.</p>
        ) : (
          <div className="space-y-3">
            {upcoming.slice(0, 5).map((b) => (
              <div key={b.id} className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <p className="font-bold text-slate-900">{b.codigoReserva} · {b.fecha}</p>
                  <p className="text-sm text-slate-600 flex items-center gap-1.5 mt-0.5">
                    <Clock className="w-4 h-4 text-emerald-600" />
                    {formatTimeShort(b.horaInicio)} - {formatTimeShort(b.horaFin)} · {formatCOP(b.precioAplicado)}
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
