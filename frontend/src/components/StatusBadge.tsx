const BADGE_COLORS: Record<string, string> = {
  CONFIRMADA: 'bg-black text-white border-black',
  APROBADO: 'bg-black text-white border-black',
  PAGADO: 'bg-black text-white border-black',
  ACTIVA: 'bg-black text-white border-black',
  COMPLETADA: 'bg-[#171717] text-white border-[#171717]',
  PENDIENTE_PAGO: 'bg-[#F3F3F3] text-[#171717] border-neutral-400',
  PENDIENTE: 'bg-[#F3F3F3] text-[#171717] border-neutral-400',
  PARCIAL: 'bg-[#F3F3F3] text-[#171717] border-neutral-400',
  MANTENIMIENTO: 'bg-[#F3F3F3] text-[#171717] border-black',
  CANCELADA: 'bg-white text-rose-700 border-rose-300',
  RECHAZADO: 'bg-white text-rose-700 border-rose-300',
  INACTIVA: 'bg-white text-[#525252] border-neutral-300',
  EXPIRADA: 'bg-white text-[#525252] border-neutral-300',
  NO_ASISTIO: 'bg-white text-[#525252] border-neutral-300',
};

export function StatusBadge({ status }: { status: string }) {
  const cls = BADGE_COLORS[status] || 'bg-[#F3F3F3] text-[#171717] border-neutral-300';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wide border ${cls}`}>
      {status.replace(/_/g, ' ')}
    </span>
  );
}
