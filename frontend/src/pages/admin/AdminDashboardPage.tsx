import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { DashboardSummary } from '../../types';
import { formatCOP } from '../../utils/format';

export function AdminDashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);

  useEffect(() => {
    void api.get<DashboardSummary>('/admin/dashboard?canchaId=1').then((r) => setSummary(r.data));
  }, []);

  if (!summary) {
    return <p className="text-sm text-slate-500">Cargando métricas en tiempo real...</p>;
  }

  const cards = [
    { label: 'Reservas de hoy', value: summary.reservasDelDia.toString(), tone: 'text-slate-900' },
    { label: 'Confirmadas hoy', value: summary.reservasConfirmadas.toString(), tone: 'text-emerald-700' },
    { label: 'Pendientes de pago hoy', value: summary.reservasPendientes.toString(), tone: 'text-amber-700' },
    { label: 'Horarios libres hoy', value: summary.horariosDisponiblesHoy.toString(), tone: 'text-emerald-700' },
    { label: 'Horarios ocupados hoy', value: summary.horariosOcupadosHoy.toString(), tone: 'text-slate-900' },
    { label: 'Ingresos hoy', value: formatCOP(summary.ingresosDiarios), tone: 'text-emerald-700' },
    { label: 'Ingresos del mes', value: formatCOP(summary.ingresosMensuales), tone: 'text-emerald-700' },
    { label: 'Saldo por cobrar (mes)', value: formatCOP(summary.pagosPendientesTotal), tone: 'text-amber-700' },
    { label: 'Cancelaciones (mes)', value: summary.cancelacionesMes.toString(), tone: 'text-rose-700' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard Administrativo</h1>
        <p className="text-sm text-slate-500">Indicadores reales al {summary.fecha}</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{c.label}</p>
            <p className={`text-2xl font-extrabold mt-2 ${c.tone}`}>{c.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
