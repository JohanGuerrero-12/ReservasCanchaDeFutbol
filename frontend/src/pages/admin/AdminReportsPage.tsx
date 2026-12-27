import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { Booking, IncomeReport } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';
import { formatCOP, todayBogotaISO } from '../../utils/format';

export function AdminReportsPage() {
  const today = todayBogotaISO();
  const [fechaDesde, setFechaDesde] = useState(`${today.slice(0, 8)}01`);
  const [fechaHasta, setFechaHasta] = useState(today);
  const [income, setIncome] = useState<IncomeReport | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);

  const loadReports = async () => {
    const [incRes, bookRes] = await Promise.all([
      api.get<IncomeReport>(`/admin/reportes/ingresos?fechaDesde=${fechaDesde}&fechaHasta=${fechaHasta}`),
      api.get<Booking[]>(`/admin/reportes/reservas?fechaDesde=${fechaDesde}&fechaHasta=${fechaHasta}`),
    ]);
    setIncome(incRes.data);
    setBookings(bookRes.data);
  };

  useEffect(() => {
    void loadReports();
  }, [fechaDesde, fechaHasta]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-black text-black uppercase tracking-tight">Reportes e historial</h1>
        <div className="flex items-center gap-2">
          <input type="date" value={fechaDesde} onChange={(e) => setFechaDesde(e.target.value)} className="px-3 py-2 rounded-xl border border-neutral-300 bg-white text-sm" />
          <span className="text-[#525252]">a</span>
          <input type="date" value={fechaHasta} onChange={(e) => setFechaHasta(e.target.value)} className="px-3 py-2 rounded-xl border border-neutral-300 bg-white text-sm" />
        </div>
      </div>

      {income && (
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-neutral-200 p-5">
            <p className="text-xs font-bold uppercase text-[#525252]">Total ingresos aprobados</p>
            <p className="text-2xl font-black text-black mt-1">{formatCOP(income.totalIngresos)}</p>
          </div>
          <div className="bg-white rounded-2xl border border-neutral-200 p-5">
            <p className="text-xs font-bold uppercase text-[#525252]">Pagos confirmados</p>
            <p className="text-2xl font-black text-black mt-1">{income.cantidadPagos}</p>
          </div>
          <div className="bg-white rounded-2xl border border-neutral-200 p-5 text-sm">
            <p className="text-xs font-bold uppercase text-[#525252] mb-2">Por método</p>
            {Object.entries(income.porMetodoPago).map(([k, v]) => (
              <div key={k} className="flex justify-between">
                <span>{k}</span>
                <span className="font-bold">{formatCOP(v)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-neutral-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F3F3F3] border-b border-neutral-200 text-[#171717]">
            <tr>
              <th className="px-4 py-3 font-bold">Fecha</th>
              <th className="px-4 py-3 font-bold">Código</th>
              <th className="px-4 py-3 font-bold">Cancha</th>
              <th className="px-4 py-3 font-bold">Cliente</th>
              <th className="px-4 py-3 font-bold">Canal</th>
              <th className="px-4 py-3 font-bold">Valor</th>
              <th className="px-4 py-3 font-bold">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {bookings.map((b) => (
              <tr key={b.id}>
                <td className="px-4 py-3">{b.fecha}</td>
                <td className="px-4 py-3 font-bold">{b.codigoReserva}</td>
                <td className="px-4 py-3">{b.canchaModalidad}</td>
                <td className="px-4 py-3">{b.clienteNombre}</td>
                <td className="px-4 py-3">{b.metodoReserva}</td>
                <td className="px-4 py-3 font-bold">{formatCOP(b.precioAplicado)}</td>
                <td className="px-4 py-3"><StatusBadge status={b.estado} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
