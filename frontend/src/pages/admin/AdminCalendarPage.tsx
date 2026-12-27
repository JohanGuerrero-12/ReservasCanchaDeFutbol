import { useEffect, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { api } from '../../services/api';
import { Booking, Court, DayAvailabilityResponse } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';
import { formatCOP, formatTimeShort, todayBogotaISO } from '../../utils/format';

export function AdminCalendarPage() {
  const [courts, setCourts] = useState<Court[]>([]);
  const [selectedCourtId, setSelectedCourtId] = useState<number>(1);
  const [viewMode, setViewMode] = useState<'day' | 'week'>('day');
  const [fecha, setFecha] = useState(todayBogotaISO());
  const [availability, setAvailability] = useState<DayAvailabilityResponse | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);

  useEffect(() => {
    void api.get<Court[]>('/canchas').then((r) => setCourts(r.data));
  }, []);

  useEffect(() => {
    if (viewMode === 'day') {
      void Promise.all([
        api
          .get<DayAvailabilityResponse>(`/disponibilidad?fecha=${fecha}&canchaId=${selectedCourtId}`)
          .then((r) => setAvailability(r.data)),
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
  }, [fecha, viewMode, selectedCourtId]);

  const courtBookings = bookings.filter((b) => b.canchaId === selectedCourtId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-6 h-6 text-black" />
          <h1 className="text-2xl font-black text-black uppercase tracking-tight">Calendario de reservas</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedCourtId}
            onChange={(e) => setSelectedCourtId(Number(e.target.value))}
            className="px-3.5 py-2 rounded-xl border border-neutral-300 bg-white text-sm font-bold"
          >
            {courts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre} ({c.modalidad})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setViewMode('day')}
            className={`px-3.5 py-2 rounded-xl text-sm font-bold cursor-pointer ${
              viewMode === 'day' ? 'bg-black text-white' : 'bg-white border border-neutral-300 text-[#171717]'
            }`}
          >
            Día
          </button>
          <button
            type="button"
            onClick={() => setViewMode('week')}
            className={`px-3.5 py-2 rounded-xl text-sm font-bold cursor-pointer ${
              viewMode === 'week' ? 'bg-black text-white' : 'bg-white border border-neutral-300 text-[#171717]'
            }`}
          >
            Semana (7 días)
          </button>
          <input
            type="date"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-neutral-300 bg-white text-sm"
          />
        </div>
      </div>

      {viewMode === 'day' && availability && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {availability.slots.map((slot) => {
            const matched = courtBookings.find(
              (b) => b.horaInicio === slot.horaInicio && b.estado !== 'CANCELADA' && b.estado !== 'EXPIRADA'
            );
            return (
              <div
                key={slot.horaInicio}
                className={`p-4 rounded-2xl border ${
                  slot.disponible
                    ? 'bg-white border-neutral-300'
                    : slot.estadoSlot === 'BLOQUEADO'
                      ? 'bg-[#F3F3F3] border-black'
                      : 'bg-[#171717] text-white border-black'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-extrabold">
                    {formatTimeShort(slot.horaInicio)} - {formatTimeShort(slot.horaFin)}
                  </span>
                  <span className={`text-xs font-bold ${matched ? 'text-neutral-300' : 'text-black'}`}>
                    {formatCOP(slot.precio)}
                  </span>
                </div>
                {matched ? (
                  <div className="mt-2 space-y-1 text-xs">
                    <p className="font-bold">{matched.clienteNombre} ({matched.codigoReserva})</p>
                    <p className="text-neutral-300">Canal: {matched.metodoReserva}</p>
                    <div className="flex gap-1.5 pt-1">
                      <StatusBadge status={matched.estado} />
                      <StatusBadge status={matched.estadoPago} />
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-[#525252]">{slot.detalle}</p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {viewMode === 'week' && (
        <div className="bg-white rounded-2xl border border-neutral-200 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F3F3F3] border-b border-neutral-200 text-[#171717]">
              <tr>
                <th className="px-4 py-3 font-bold">Fecha</th>
                <th className="px-4 py-3 font-bold">Horario</th>
                <th className="px-4 py-3 font-bold">Código</th>
                <th className="px-4 py-3 font-bold">Cliente</th>
                <th className="px-4 py-3 font-bold">Canal</th>
                <th className="px-4 py-3 font-bold">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {courtBookings.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-[#525252]">Sin reservas en esta semana para esta cancha.</td>
                </tr>
              ) : (
                courtBookings.map((b) => (
                  <tr key={b.id}>
                    <td className="px-4 py-3 font-semibold">{b.fecha}</td>
                    <td className="px-4 py-3">{formatTimeShort(b.horaInicio)} - {formatTimeShort(b.horaFin)}</td>
                    <td className="px-4 py-3 font-bold">{b.codigoReserva}</td>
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
