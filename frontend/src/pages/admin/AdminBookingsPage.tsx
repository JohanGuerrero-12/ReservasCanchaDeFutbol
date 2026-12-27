import { FormEvent, useEffect, useState } from 'react';
import { PlusCircle } from 'lucide-react';
import { api } from '../../services/api';
import { Booking, Court, DayAvailabilityResponse, UserProfile } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';
import { extractErrorMessage, formatCOP, formatTimeShort, todayBogotaISO } from '../../utils/format';

export function AdminBookingsPage() {
  const [courts, setCourts] = useState<Court[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [clients, setClients] = useState<UserProfile[]>([]);
  const [availability, setAvailability] = useState<DayAvailabilityResponse | null>(null);

  const [filterEstado, setFilterEstado] = useState('');
  const [filterMetodo, setFilterMetodo] = useState('');

  // Formulario de reserva presencial
  const [canchaId, setCanchaId] = useState<number>(1);
  const [clienteId, setClienteId] = useState('');
  const [fecha, setFecha] = useState(todayBogotaISO());
  const [horaInicio, setHoraInicio] = useState('');
  const [estadoPagoInicial, setEstadoPagoInicial] = useState<'PENDIENTE' | 'PARCIAL' | 'PAGADO'>('PENDIENTE');
  const [notas, setNotas] = useState('');

  // Registro rápido de cliente presencial
  const [newClientName, setNewClientName] = useState('');
  const [newClientEmail, setNewClientEmail] = useState('');
  const [newClientPhone, setNewClientPhone] = useState('');
  const [showNewClient, setShowNewClient] = useState(false);

  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    void api.get<Court[]>('/canchas').then((r) => {
      setCourts(r.data);
      const firstActive = r.data.find((c) => c.estado === 'ACTIVA') || r.data[0];
      if (firstActive) setCanchaId(firstActive.id);
    });
  }, []);

  const loadBookings = async () => {
    const params = new URLSearchParams();
    if (filterEstado) params.append('estado', filterEstado);
    if (filterMetodo) params.append('metodo', filterMetodo);
    const { data } = await api.get<Booking[]>(`/admin/reservas?${params.toString()}`);
    setBookings(data);
  };

  const loadClients = async () => {
    const { data } = await api.get<UserProfile[]>('/admin/clientes');
    setClients(data);
  };

  const loadSlots = async (targetCourtId: number, targetDate: string) => {
    const { data } = await api.get<DayAvailabilityResponse>(
      `/disponibilidad?fecha=${targetDate}&canchaId=${targetCourtId}`
    );
    setAvailability(data);
  };

  useEffect(() => {
    void loadBookings();
    void loadClients();
  }, [filterEstado, filterMetodo]);

  useEffect(() => {
    if (canchaId) {
      void loadSlots(canchaId, fecha);
    }
  }, [canchaId, fecha]);

  const handleCreateClient = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const { data } = await api.post<UserProfile>('/admin/clientes', {
        nombreCompleto: newClientName,
        email: newClientEmail,
        telefono: newClientPhone,
      });
      await loadClients();
      setClienteId(data.id.toString());
      setShowNewClient(false);
      setNewClientName('');
      setNewClientEmail('');
      setNewClientPhone('');
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleCreateWalkIn = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const { data } = await api.post<Booking>('/admin/reservas', {
        canchaId,
        clienteId: Number(clienteId),
        fecha,
        horaInicio,
        estadoPagoInicial,
        notas: notas.trim() || null,
      });
      setMessage(`Reserva presencial creada: ${data.codigoReserva}`);
      setHoraInicio('');
      setNotas('');
      await Promise.all([loadBookings(), loadSlots(canchaId, fecha)]);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleCancel = async (id: number) => {
    const motivo = window.prompt('Ingresa el motivo de cancelación:');
    if (!motivo || motivo.trim().length < 3) return;
    setError('');
    try {
      await api.patch(`/admin/reservas/${id}/cancelar`, { motivo });
      await Promise.all([loadBookings(), loadSlots(canchaId, fecha)]);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleStatusChange = async (id: number, estado: 'COMPLETADA' | 'NO_ASISTIO') => {
    setError('');
    try {
      await api.patch(`/admin/reservas/${id}`, { estado });
      await loadBookings();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black text-black uppercase tracking-tight">Gestión de reservas</h1>

      {message && <div className="p-3 rounded-xl bg-[#F3F3F3] border border-black text-black text-sm font-semibold">{message}</div>}
      {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}

      {/* Crear reserva presencial */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold flex items-center gap-2 uppercase">
            <PlusCircle className="w-5 h-5 text-black" />
            <span>Nueva reserva presencial</span>
          </h2>
          <button
            type="button"
            onClick={() => setShowNewClient(!showNewClient)}
            className="text-xs font-bold text-black hover:underline cursor-pointer"
          >
            {showNewClient ? 'Cerrar registro rápido' : '+ Registrar cliente nuevo'}
          </button>
        </div>

        {showNewClient && (
          <form onSubmit={handleCreateClient} className="p-4 rounded-xl bg-[#F3F3F3] border border-neutral-200 grid sm:grid-cols-4 gap-3">
            <input
              type="text"
              required
              placeholder="Nombre completo"
              value={newClientName}
              onChange={(e) => setNewClientName(e.target.value)}
              className="px-3 py-2 rounded-xl border border-neutral-300 bg-white text-sm"
            />
            <input
              type="email"
              required
              placeholder="Correo electrónico"
              value={newClientEmail}
              onChange={(e) => setNewClientEmail(e.target.value)}
              className="px-3 py-2 rounded-xl border border-neutral-300 bg-white text-sm"
            />
            <input
              type="tel"
              required
              placeholder="Teléfono"
              value={newClientPhone}
              onChange={(e) => setNewClientPhone(e.target.value)}
              className="px-3 py-2 rounded-xl border border-neutral-300 bg-white text-sm"
            />
            <button type="submit" className="px-4 py-2 rounded-xl bg-black text-white text-sm font-bold cursor-pointer">
              Guardar cliente
            </button>
          </form>
        )}

        <form onSubmit={handleCreateWalkIn} className="grid sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <select
            value={canchaId}
            onChange={(e) => {
              setCanchaId(Number(e.target.value));
              setHoraInicio('');
            }}
            className="px-3 py-2.5 rounded-xl border border-neutral-300 text-sm font-semibold"
          >
            {courts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre} ({c.modalidad})
              </option>
            ))}
          </select>

          <select
            required
            value={clienteId}
            onChange={(e) => setClienteId(e.target.value)}
            className="px-3 py-2.5 rounded-xl border border-neutral-300 text-sm"
          >
            <option value="">Seleccionar cliente...</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>{c.nombreCompleto} ({c.telefono})</option>
            ))}
          </select>

          <input
            type="date"
            min={todayBogotaISO()}
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            className="px-3 py-2.5 rounded-xl border border-neutral-300 text-sm"
          />

          <select
            required
            value={horaInicio}
            onChange={(e) => setHoraInicio(e.target.value)}
            className="px-3 py-2.5 rounded-xl border border-neutral-300 text-sm"
          >
            <option value="">Horario disponible...</option>
            {availability?.slots
              .filter((s) => s.disponible)
              .map((s) => (
                <option key={s.horaInicio} value={s.horaInicio}>
                  {formatTimeShort(s.horaInicio)} - {formatTimeShort(s.horaFin)} ({formatCOP(s.precio)})
                </option>
              ))}
          </select>

          <select
            value={estadoPagoInicial}
            onChange={(e) => setEstadoPagoInicial(e.target.value as 'PENDIENTE' | 'PARCIAL' | 'PAGADO')}
            className="px-3 py-2.5 rounded-xl border border-neutral-300 text-sm"
          >
            <option value="PENDIENTE">Pago pendiente</option>
            <option value="PARCIAL">Abono parcial</option>
            <option value="PAGADO">Pagado total</option>
          </select>

          <button type="submit" className="px-4 py-2.5 rounded-xl bg-black hover:bg-[#171717] text-white font-bold text-sm cursor-pointer">
            Crear reserva
          </button>
        </form>
      </div>

      {/* Filtros y listado */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-4">
        <div className="flex flex-wrap gap-3">
          <select
            value={filterEstado}
            onChange={(e) => setFilterEstado(e.target.value)}
            className="px-3 py-2 rounded-xl border border-neutral-300 text-sm"
          >
            <option value="">Todos los estados</option>
            <option value="CONFIRMADA">Confirmada</option>
            <option value="PENDIENTE_PAGO">Pendiente pago</option>
            <option value="COMPLETADA">Completada</option>
            <option value="CANCELADA">Cancelada</option>
            <option value="NO_ASISTIO">No asistió</option>
            <option value="EXPIRADA">Expirada</option>
          </select>
          <select
            value={filterMetodo}
            onChange={(e) => setFilterMetodo(e.target.value)}
            className="px-3 py-2 rounded-xl border border-neutral-300 text-sm"
          >
            <option value="">Todos los canales</option>
            <option value="DIGITAL">Digital</option>
            <option value="PRESENCIAL">Presencial</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F3F3F3] border-b border-neutral-200 text-[#171717]">
              <tr>
                <th className="px-3 py-2.5 font-bold">Código</th>
                <th className="px-3 py-2.5 font-bold">Cancha</th>
                <th className="px-3 py-2.5 font-bold">Cliente</th>
                <th className="px-3 py-2.5 font-bold">Fecha / Hora</th>
                <th className="px-3 py-2.5 font-bold">Valor</th>
                <th className="px-3 py-2.5 font-bold">Estado</th>
                <th className="px-3 py-2.5 font-bold">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td className="px-3 py-3 font-bold">{b.codigoReserva}<br /><span className="text-xs text-[#525252]">{b.metodoReserva}</span></td>
                  <td className="px-3 py-3 font-semibold">{b.canchaModalidad}<br /><span className="text-xs text-[#525252]">{b.canchaNombre}</span></td>
                  <td className="px-3 py-3">{b.clienteNombre}<br /><span className="text-xs text-[#525252]">{b.clienteTelefono}</span></td>
                  <td className="px-3 py-3">{b.fecha}<br /><span className="text-xs text-[#525252]">{formatTimeShort(b.horaInicio)} - {formatTimeShort(b.horaFin)}</span></td>
                  <td className="px-3 py-3 font-bold">{formatCOP(b.precioAplicado)}<br /><StatusBadge status={b.estadoPago} /></td>
                  <td className="px-3 py-3"><StatusBadge status={b.estado} /></td>
                  <td className="px-3 py-3 space-x-1.5">
                    {b.estado === 'CONFIRMADA' && (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleStatusChange(b.id, 'COMPLETADA')}
                          className="px-2.5 py-1 rounded-lg bg-black text-white text-xs font-bold cursor-pointer"
                        >
                          Completar
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleStatusChange(b.id, 'NO_ASISTIO')}
                          className="px-2.5 py-1 rounded-lg bg-[#F3F3F3] border border-neutral-300 text-[#171717] text-xs font-semibold cursor-pointer"
                        >
                          No asistió
                        </button>
                      </>
                    )}
                    {(b.estado === 'CONFIRMADA' || b.estado === 'PENDIENTE_PAGO') && (
                      <button
                        type="button"
                        onClick={() => void handleCancel(b.id)}
                        className="px-2.5 py-1 rounded-lg border border-rose-300 text-rose-700 text-xs font-semibold cursor-pointer"
                      >
                        Cancelar
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
