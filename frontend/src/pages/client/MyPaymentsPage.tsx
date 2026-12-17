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
      <h1 className="text-2xl font-bold text-slate-900">Mis pagos</h1>
      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 font-semibold">Reserva</th>
              <th className="px-4 py-3 font-semibold">Referencia</th>
              <th className="px-4 py-3 font-semibold">Método</th>
              <th className="px-4 py-3 font-semibold">Monto</th>
              <th className="px-4 py-3 font-semibold">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {payments.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-500">No hay pagos registrados.</td>
              </tr>
            ) : (
              payments.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-semibold">{p.codigoReserva}</td>
                  <td className="px-4 py-3 text-slate-600">{p.referenciaUnica}</td>
                  <td className="px-4 py-3">{p.metodoPago} ({p.tipoPago})</td>
                  <td className="px-4 py-3 font-bold text-emerald-700">{formatCOP(p.monto)}</td>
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
