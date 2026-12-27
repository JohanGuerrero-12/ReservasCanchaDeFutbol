import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { Payment } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';
import { formatCOP } from '../../utils/format';

export function MyPaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);

  useEffect(() => {
    void api.get<Payment[]>('/pagos/mis-pagos').then((r) => setPayments(r.data));
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black text-black uppercase tracking-tight">Mis pagos</h1>
      <div className="bg-white rounded-2xl border border-neutral-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F3F3F3] text-[#171717] border-b border-neutral-200">
            <tr>
              <th className="px-4 py-3 font-bold">Reserva</th>
              <th className="px-4 py-3 font-bold">Referencia</th>
              <th className="px-4 py-3 font-bold">Método</th>
              <th className="px-4 py-3 font-bold">Monto</th>
              <th className="px-4 py-3 font-bold">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {payments.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-[#525252]">No hay pagos registrados.</td>
              </tr>
            ) : (
              payments.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-bold">{p.codigoReserva}</td>
                  <td className="px-4 py-3 text-[#525252]">{p.referenciaUnica}</td>
                  <td className="px-4 py-3">{p.metodoPago} ({p.tipoPago})</td>
                  <td className="px-4 py-3 font-black text-black">{formatCOP(p.monto)}</td>
                  <td className="px-4 py-3"><StatusBadge status={p.estado} /></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
