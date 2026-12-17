import { useEffect, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { api } from '../../services/api';
import { Booking, DayAvailabilityResponse } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';
import { formatCOP, formatTimeShort, todayBogotaISO } from '../../utils/format';

export function AdminCalendarPage() {
  const [viewMode, setViewMode] = useState<'day' | 'week'>('day');
  const [fecha, setFecha] = useState(todayBogotaISO());
  const [availability, setAvailability] = useState<DayAvailabilityResponse | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);

  useEffect(() => {
    if (viewMode === 'day') {
      void Promise.all([
        api.get<DayAvailabilityResponse>(`/disponibilidad?fecha=${fecha}&canchaId=1`).then((r) => setAvailability(r.data)),
        api.get<Booking[]>(`/admin/reservas?fechaDesde=${fecha}&fechaHasta=${fecha}`).then((r) => setBookings(r.data)),
      ]);
    } else {
      const start = new Date(`${fecha}T00:00:00`);
      const end = new Date(start);
      end.setDate(start.getDate() + 6);
      const endIso = end.toISOString().slice(0, 10);
      void api
        .get<Booking[]>(`/admin/reservas?fechaDesde=${fecha}&fechaHasta=${endIso}`)
        .then((r) => setBookings(r.data));
    }
  }, [fecha, viewMode]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-6 h-6 text-emerald-700" />
          <h1 className="text-2xl font-bold text-slate-900">Calendario de reservas</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('day')}
            className={`px-3.5 py-2 rounded-xl text-sm font-semibold cursor-pointer ${
              viewMode === 'day' ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-300 text-slate-700'
            }`}
          >
            Día
          </button>
          <button
            type="button"
            onClick={() => setViewMode('week')}
            className={`px-3.5 py-2 rounded-xl text-sm font-semibold cursor-pointer ${
              viewMode === 'week' ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-300 text-slate-700'
            }`}
          >
            Semana (7 días)
          </button>
          <input
            type="date"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm"
          />
        </div>
      </div>

      {viewMode === 'day' && availability && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {availability.slots.map((slot) => {
            const matched = bookings.find(
              (b) => b.horaInicio === slot.horaInicio && b.estado !== 'CANCELADA' && b.estado !== 'EXPIRADA'
            );
            return (
              <div
                key={slot.horaInicio}
                className={`p-4 rounded-2xl border ${
                  slot.disponible
                    ? 'bg-emerald-50/70 border-emerald-200'
                    : slot.estadoSlot === 'BLOQUEADO'
                      ? 'bg-amber-50 border-amber-200'
                      : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">
                    {formatTimeShort(slot.horaInicio)} - {formatTimeShort(slot.horaFin)}
                  </span>
                  <span className="text-xs font-semibold text-emerald-700">{formatCOP(slot.precio)}</span>
                </div>
                {matched ? (
                  <div className="mt-2 space-y-1 text-xs">
                    <p className="font-semibold text-slate-800">{matched.clienteNombre} ({matched.codigoReserva})</p>
                    <p className="text-slate-500">Canal: {matched.metodoReserva}</p>
                    <div className="flex gap-1.5 pt-1">
                      <StatusBadge status={matched.estado} />
                      <StatusBadge status={matched.estadoPago} />
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-slate-600">{slot.detalle}</p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {viewMode === 'week' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">Fecha</th>
                <th className="px-4 py-3 font-semibold">Horario</th>
                <th className="px-4 py-3 font-semibold">Código</th>
                <th className="px-4 py-3 font-semibold">Cliente</th>
                <th className="px-4 py-3 font-semibold">Canal</th>
                <th className="px-4 py-3 font-semibold">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500">Sin reservas en esta semana.</td>
                </tr>
              ) : (
                bookings.map((b) => (
                  <tr key={b.id}>
                    <td className="px-4 py-3 font-medium">{b.fecha}</td>
                    <td className="px-4 py-3">{formatTimeShort(b.horaInicio)} - {formatTimeShort(b.horaFin)}</td>
                    <td className="px-4 py-3 font-semibold">{b.codigoReserva}</td>
                    <td className="px-4 py-3">{b.clienteNombre}</td>
                    <td className="px-4 py-3">{b.metodoReserva}</td>
                    <td className="px-4 py-3"><StatusBadge status={b.estado} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
