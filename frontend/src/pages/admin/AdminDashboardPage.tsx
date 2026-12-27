import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { Court, DashboardSummary } from '../../types';
import { formatCOP } from '../../utils/format';

export function AdminDashboardPage() {
  const [courts, setCourts] = useState<Court[]>([]);
  const [selectedCourtId, setSelectedCourtId] = useState<number>(1);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);

  useEffect(() => {
    void api.get<Court[]>('/canchas').then((r) => setCourts(r.data));
  }, []);

  useEffect(() => {
    void api.get<DashboardSummary>(`/admin/dashboard?canchaId=${selectedCourtId}`).then((r) => setSummary(r.data));
  }, [selectedCourtId]);

  if (!summary) {
    return <p className="text-sm text-[#525252]">Cargando métricas en tiempo real...</p>;
  }

  const cards = [
    { label: 'Reservas de hoy', value: summary.reservasDelDia.toString(), tone: 'text-black' },
    { label: 'Confirmadas hoy', value: summary.reservasConfirmadas.toString(), tone: 'text-black' },
    { label: 'Pendientes de pago hoy', value: summary.reservasPendientes.toString(), tone: 'text-[#525252]' },
    { label: 'Horarios libres hoy', value: summary.horariosDisponiblesHoy.toString(), tone: 'text-black' },
    { label: 'Horarios ocupados hoy', value: summary.horariosOcupadosHoy.toString(), tone: 'text-black' },
    { label: 'Ingresos hoy (total)', value: formatCOP(summary.ingresosDiarios), tone: 'text-black' },
    { label: 'Ingresos del mes (total)', value: formatCOP(summary.ingresosMensuales), tone: 'text-black' },
    { label: 'Saldo por cobrar (mes)', value: formatCOP(summary.pagosPendientesTotal), tone: 'text-[#525252]' },
    { label: 'Cancelaciones (mes)', value: summary.cancelacionesMes.toString(), tone: 'text-rose-700' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-black uppercase tracking-tight">Dashboard Administrativo</h1>
          <p className="text-sm text-[#525252]">Indicadores reales al {summary.fecha}</p>
        </div>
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
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="bg-white rounded-2xl border border-neutral-200 p-5 shadow-xs">
            <p className="text-xs font-bold uppercase tracking-wider text-[#525252]">{c.label}</p>
            <p className={`text-2xl font-black mt-2 ${c.tone}`}>{c.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
