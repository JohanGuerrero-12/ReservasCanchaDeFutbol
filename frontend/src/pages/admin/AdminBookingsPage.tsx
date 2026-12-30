import { FormEvent, useEffect, useState } from 'react';
import { Eye, PlusCircle, Search, X } from 'lucide-react';
import { api } from '../../services/api';
import { Booking, Court, DayAvailabilityResponse, Payment, UserProfile } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';
import { extractErrorMessage, formatCOP, formatTimeShort, todayBogotaISO } from '../../utils/format';

export function AdminBookingsPage() {
  const [courts, setCourts] = useState<Court[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [clients, setClients] = useState<UserProfile[]>([]);
  const [availability, setAvailability] = useState<DayAvailabilityResponse | null>(null);

  const [filterEstado, setFilterEstado] = useState('');
  const [filterMetodo, setFilterMetodo] = useState('');
  const [searchCodeInput, setSearchCodeInput] = useState('');
  const [activeCodeQuery, setActiveCodeQuery] = useState('');
  const [loadingList, setLoadingList] = useState(false);

  // Modal Ver detalles
  const [detailBooking, setDetailBooking] = useState<Booking | null>(null);
  const [detailPayments, setDetailPayments] = useState<Payment[]>([]);
  const [payMonto, setPayMonto] = useState('');
  const [payMetodo, setPayMetodo] = useState<'EFECTIVO' | 'TRANSFERENCIA' | 'OTRO'>('EFECTIVO');
  const [payRef, setPayRef] = useState('');

  // Formulario de reserva presencial
  const [canchaId, setCanchaId] = useState<number>(1);
  const [clienteId, setClienteId] = useState('');
  const [fecha, setFecha] = useState(todayBogotaISO());
  const [horaInicio, setHoraInicio] = useState('');
  const [estadoPagoInicial, setEstadoPagoInicial] = useState<'PENDIENTE' | 'PARCIAL' | 'PAGADO'>('PENDIENTE');
  const [montoAbonoInicial, setMontoAbonoInicial] = useState('');
  const [metodoPagoInicial, setMetodoPagoInicial] = useState<'EFECTIVO' | 'TRANSFERENCIA' | 'OTRO'>('EFECTIVO');
  const [comprobanteRef, setComprobanteRef] = useState('');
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

  const loadBookings = async (codeOverride?: string) => {
    setLoadingList(true);
    try {
      const params = new URLSearchParams();
      if (filterEstado) params.append('estado', filterEstado);
      if (filterMetodo) params.append('metodo', filterMetodo);
      const codeToUse = codeOverride !== undefined ? codeOverride : activeCodeQuery;
      if (codeToUse) params.append('codigo', codeToUse);

      const { data } = await api.get<Booking[]>(`/admin/reservas?${params.toString()}`);
      setBookings(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'No se pudieron consultar las reservas.'));
    } finally {
      setLoadingList(false);
    }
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
  }, [filterEstado, filterMetodo, activeCodeQuery]);

  useEffect(() => {
    if (canchaId) {
      void loadSlots(canchaId, fecha);
    }
  }, [canchaId, fecha]);

  const handleSearchCode = (e: FormEvent) => {
    e.preventDefault();
    const normalized = searchCodeInput.trim().toUpperCase();
    if (!normalized) {
      setError('Ingresa un código de reserva para buscar.');
      return;
    }
    setError('');
    setActiveCodeQuery(normalized);
  };

  const handleClearSearch = () => {
    setSearchCodeInput('');
    setActiveCodeQuery('');
    setError('');
  };

  const openDetails = async (b: Booking) => {
    setDetailBooking(b);
    setPayMonto(b.saldoPendiente > 0 ? b.saldoPendiente.toString() : '');
    setPayRef('');
    try {
      const { data } = await api.get<Payment[]>(`/admin/pagos/reserva/${b.id}`);
      setDetailPayments(data);
    } catch {
      setDetailPayments([]);
    }
  };

  const handleRegisterPaymentFromDetail = async (e: FormEvent) => {
    e.preventDefault();
    if (!detailBooking) return;
    setError('');
    setMessage('');
    try {
      await api.post('/admin/pagos', {
        reservaId: detailBooking.id,
        monto: Number(payMonto),
        metodoPago: payMetodo,
        comprobanteReferencia: payRef.trim() || null,
      });
      setMessage('Pago presencial registrado correctamente.');
      await loadBookings();
      const { data: updatedBooking } = await api.get<Booking>(`/reservas/${detailBooking.id}`);
      const { data: updatedPayments } = await api.get<Payment[]>(`/admin/pagos/reserva/${detailBooking.id}`);
      setDetailBooking(updatedBooking);
      setDetailPayments(updatedPayments);
      setPayMonto(updatedBooking.saldoPendiente > 0 ? updatedBooking.saldoPendiente.toString() : '');
      setPayRef('');
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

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
        montoAbonoInicial: estadoPagoInicial === 'PARCIAL' ? Number(montoAbonoInicial) : null,
        metodoPagoInicial: estadoPagoInicial === 'PENDIENTE' ? null : metodoPagoInicial,
        comprobanteReferencia: comprobanteRef.trim() || null,
        notas: notas.trim() || null,
      });
      setMessage(`Reserva presencial creada: ${data.codigoReserva}`);
      setHoraInicio('');
      setMontoAbonoInicial('');
      setComprobanteRef('');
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
      if (detailBooking?.id === id) setDetailBooking(null);
      await Promise.all([loadBookings(), loadSlots(canchaId, fecha)]);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleStatusChange = async (id: number, estado: 'COMPLETADA' | 'NO_ASISTIO') => {
    setError('');
    try {
      await api.patch(`/admin/reservas/${id}`, { estado });
      if (detailBooking?.id === id) setDetailBooking(null);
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

          {estadoPagoInicial !== 'PENDIENTE' && (
            <>
              <select
                value={metodoPagoInicial}
                onChange={(e) => setMetodoPagoInicial(e.target.value as 'EFECTIVO' | 'TRANSFERENCIA' | 'OTRO')}
                className="px-3 py-2.5 rounded-xl border border-neutral-300 text-sm"
              >
                <option value="EFECTIVO">Efectivo</option>
                <option value="TRANSFERENCIA">Transferencia</option>
                <option value="OTRO">Otro</option>
              </select>
              {estadoPagoInicial === 'PARCIAL' && (
                <input
                  type="number"
                  min={1}
                  required
                  placeholder="Monto abono COP"
                  value={montoAbonoInicial}
                  onChange={(e) => setMontoAbonoInicial(e.target.value)}
                  className="px-3 py-2.5 rounded-xl border border-neutral-300 text-sm"
                />
              )}
              <input
                type="text"
                placeholder="Referencia / Comprobante"
                value={comprobanteRef}
                onChange={(e) => setComprobanteRef(e.target.value)}
                className="px-3 py-2.5 rounded-xl border border-neutral-300 text-sm"
              />
            </>
          )}
        </form>
      </div>

      {/* Buscador por código de reserva + Filtros */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <form onSubmit={handleSearchCode} className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-[#525252] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchCodeInput}
                onChange={(e) => setSearchCodeInput(e.target.value)}
                placeholder="Buscar por código (ej. RES-ABC123)..."
                className="pl-9 pr-3 py-2 rounded-xl border border-neutral-300 text-sm w-64 focus:border-black outline-none"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-black hover:bg-[#171717] text-white text-sm font-bold cursor-pointer"
            >
              Buscar
            </button>
            {(activeCodeQuery || searchCodeInput) && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="px-3 py-2 rounded-xl border border-neutral-300 text-[#171717] hover:border-black text-sm font-semibold cursor-pointer"
              >
                Limpiar
              </button>
            )}
          </form>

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
        </div>

        {loadingList ? (
          <p className="text-sm text-[#525252] py-4">Buscando reservas en base de datos...</p>
        ) : bookings.length === 0 ? (
          <p className="text-sm text-[#525252] py-4">
            {activeCodeQuery
              ? `No se encontró ninguna reserva con el código "${activeCodeQuery}".`
              : 'No hay reservas que coincidan con los filtros.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F3F3F3] border-b border-neutral-200 text-[#171717]">
                <tr>
                  <th className="px-3 py-2.5 font-bold">Código</th>
                  <th className="px-3 py-2.5 font-bold">Cliente</th>
                  <th className="px-3 py-2.5 font-bold">Cancha</th>
                  <th className="px-3 py-2.5 font-bold">Fecha / Hora</th>
                  <th className="px-3 py-2.5 font-bold">Valor / Saldo</th>
                  <th className="px-3 py-2.5 font-bold">Pago</th>
                  <th className="px-3 py-2.5 font-bold">Estado</th>
                  <th className="px-3 py-2.5 font-bold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <td className="px-3 py-3 font-bold">
                      {b.codigoReserva}
                      <br />
                      <span className="text-xs text-[#525252]">{b.metodoReserva}</span>
                    </td>
                    <td className="px-3 py-3">
                      {b.clienteNombre}
                      <br />
                      <span className="text-xs text-[#525252]">{b.clienteTelefono}</span>
                    </td>
                    <td className="px-3 py-3 font-semibold">
                      {b.canchaModalidad}
                      <br />
                      <span className="text-xs text-[#525252]">{b.canchaNombre}</span>
                    </td>
                    <td className="px-3 py-3">
                      {b.fecha}
                      <br />
                      <span className="text-xs text-[#525252]">
                        {formatTimeShort(b.horaInicio)} - {formatTimeShort(b.horaFin)}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-xs">
                      <span className="font-bold text-black">Total: {formatCOP(b.precioAplicado)}</span>
                      <br />
                      <span>Pagado: {formatCOP(b.valorPagado)}</span>
                      <br />
                      <span className="font-semibold">Saldo: {formatCOP(b.saldoPendiente)}</span>
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge status={b.estadoPago} />
                      <br />
                      <span className="text-xs text-[#525252]">{b.metodoPago}</span>
                    </td>
                    <td className="px-3 py-3"><StatusBadge status={b.estado} /></td>
                    <td className="px-3 py-3 space-y-1">
                      <button
                        type="button"
                        onClick={() => void openDetails(b)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black text-white text-xs font-bold cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Ver detalles</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Ver detalles */}
      {detailBooking && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
          <div className="max-w-2xl w-full bg-white rounded-2xl border border-neutral-200 p-6 space-y-5 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
              <div>
                <h2 className="text-xl font-black text-black">Reserva {detailBooking.codigoReserva}</h2>
                <p className="text-xs text-[#525252]">{detailBooking.canchaNombre} ({detailBooking.canchaModalidad})</p>
              </div>
              <button
                type="button"
                onClick={() => setDetailBooking(null)}
                className="p-1.5 rounded-lg hover:bg-[#F3F3F3] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-sm bg-[#F3F3F3] p-4 rounded-xl">
              <p><strong>Cliente:</strong> {detailBooking.clienteNombre}</p>
              <p><strong>Teléfono:</strong> {detailBooking.clienteTelefono}</p>
              <p><strong>Fecha:</strong> {detailBooking.fecha}</p>
              <p><strong>Horario:</strong> {formatTimeShort(detailBooking.horaInicio)} - {formatTimeShort(detailBooking.horaFin)}</p>
              <p><strong>Valor total:</strong> {formatCOP(detailBooking.precioAplicado)}</p>
              <p><strong>Valor pagado:</strong> {formatCOP(detailBooking.valorPagado)}</p>
              <p><strong>Saldo pendiente:</strong> {formatCOP(detailBooking.saldoPendiente)}</p>
              <p><strong>Método de pago:</strong> {detailBooking.metodoPago}</p>
              <div><strong>Estado reserva:</strong> <StatusBadge status={detailBooking.estado} /></div>
              <div><strong>Estado pago:</strong> <StatusBadge status={detailBooking.estadoPago} /></div>
            </div>

            {/* Pagos asociados */}
            <div className="space-y-2">
              <h3 className="text-sm font-extrabold uppercase">Pagos registrados ({detailPayments.length})</h3>
              {detailPayments.length === 0 ? (
                <p className="text-xs text-[#525252]">No hay pagos registrados para esta reserva.</p>
              ) : (
                <div className="divide-y divide-neutral-100 border border-neutral-200 rounded-xl text-xs">
                  {detailPayments.map((p) => (
                    <div key={p.id} className="p-3 flex items-center justify-between gap-2">
                      <div>
                        <p className="font-bold">{p.metodoPago} · {formatCOP(p.monto)}</p>
                        <p className="text-[#525252]">
                          {(p.confirmadoEn || p.createdAt).replace('T', ' ').slice(0, 16)} · Responsable: {p.registradoPorNombre}
                        </p>
                      </div>
                      <StatusBadge status={p.estado} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Registrar abono/pago desde detalles */}
            {detailBooking.estado !== 'CANCELADA' &&
              detailBooking.estado !== 'EXPIRADA' &&
              detailBooking.saldoPendiente > 0 && (
                <form onSubmit={handleRegisterPaymentFromDetail} className="p-4 rounded-xl border border-neutral-300 space-y-3">
                  <h3 className="text-sm font-extrabold uppercase">Registrar pago presencial</h3>
                  <div className="grid sm:grid-cols-3 gap-2">
                    <input
                      type="number"
                      min={1}
                      max={detailBooking.saldoPendiente}
                      required
                      placeholder="Monto COP"
                      value={payMonto}
                      onChange={(e) => setPayMonto(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-neutral-300 text-sm"
                    />
                    <select
                      value={payMetodo}
                      onChange={(e) => setPayMetodo(e.target.value as 'EFECTIVO' | 'TRANSFERENCIA' | 'OTRO')}
                      className="px-3 py-2 rounded-xl border border-neutral-300 text-sm"
                    >
                      <option value="EFECTIVO">Efectivo</option>
                      <option value="TRANSFERENCIA">Transferencia</option>
                      <option value="OTRO">Otro</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Referencia (opcional)"
                      value={payRef}
                      onChange={(e) => setPayRef(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-neutral-300 text-sm"
                    />
                  </div>
                  <button type="submit" className="px-4 py-2 rounded-xl bg-black text-white text-xs font-bold cursor-pointer">
                    Guardar pago
                  </button>
                </form>
              )}

            {/* Acciones administrativas */}
            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-neutral-200">
              {detailBooking.estado === 'CONFIRMADA' && (
                <>
                  <button
                    type="button"
                    onClick={() => void handleStatusChange(detailBooking.id, 'COMPLETADA')}
                    className="px-3.5 py-2 rounded-xl bg-black text-white text-xs font-bold cursor-pointer"
                  >
                    Marcar completada
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleStatusChange(detailBooking.id, 'NO_ASISTIO')}
                    className="px-3.5 py-2 rounded-xl border border-neutral-300 text-xs font-bold cursor-pointer"
                  >
                    No asistió
                  </button>
                </>
              )}
              {(detailBooking.estado === 'CONFIRMADA' || detailBooking.estado === 'PENDIENTE_PAGO') && (
                <button
                  type="button"
                  onClick={() => void handleCancel(detailBooking.id)}
                  className="px-3.5 py-2 rounded-xl border border-rose-300 text-rose-700 text-xs font-bold cursor-pointer"
                >
                  Cancelar reserva
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
