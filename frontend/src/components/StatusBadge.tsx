const BADGE_COLORS: Record<string, string> = {
  CONFIRMADA: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  APROBADO: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  PAGADO: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  ACTIVA: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  COMPLETADA: 'bg-sky-100 text-sky-800 border-sky-200',
  PENDIENTE_PAGO: 'bg-amber-100 text-amber-800 border-amber-200',
  PENDIENTE: 'bg-amber-100 text-amber-800 border-amber-200',
  PARCIAL: 'bg-amber-100 text-amber-800 border-amber-200',
  MANTENIMIENTO: 'bg-amber-100 text-amber-800 border-amber-200',
  CANCELADA: 'bg-rose-100 text-rose-800 border-rose-200',
  RECHAZADO: 'bg-rose-100 text-rose-800 border-rose-200',
  INACTIVA: 'bg-rose-100 text-rose-800 border-rose-200',
  EXPIRADA: 'bg-slate-200 text-slate-700 border-slate-300',
  NO_ASISTIO: 'bg-slate-200 text-slate-700 border-slate-300',
};

export function StatusBadge({ status }: { status: string }) {
  const cls = BADGE_COLORS[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cls}`}>
      {status.replace(/_/g, ' ')}
    </span>
  );
}
