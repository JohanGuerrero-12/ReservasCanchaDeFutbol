import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, CreditCard } from 'lucide-react';
import { api } from '../../services/api';
import { Booking, CheckoutResponse, Court, DayAvailabilityResponse, SlotStatus } from '../../types';
import { extractErrorMessage, formatCOP, formatTimeShort, todayBogotaISO } from '../../utils/format';

export function ClientBookingPage() {
  const [courts, setCourts] = useState<Court[]>([]);
  const [selectedCourtId, setSelectedCourtId] = useState<number>(1);
  const [fecha, setFecha] = useState(todayBogotaISO());
  const [availability, setAvailability] = useState<DayAvailabilityResponse | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<SlotStatus | null>(null);
  const [tipoPago, setTipoPago] = useState<'PRESENCIAL' | 'ONLINE'>('PRESENCIAL');
  const [onlineMethod, setOnlineMethod] = useState<'WOMPI_CARD' | 'WOMPI_PSE' | 'WOMPI_NEQUI'>('WOMPI_PSE');
  const [notas, setNotas] = useState('');
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdBooking, setCreatedBooking] = useState<Booking | null>(null);
  const [checkout, setCheckout] = useState<CheckoutResponse | null>(null);

  useEffect(() => {
    void api.get<Court[]>('/canchas').then((r) => {
      setCourts(r.data);
      const firstActive = r.data.find((c) => c.estado === 'ACTIVA') || r.data[0];
      if (firstActive) setSelectedCourtId(firstActive.id);
    });
  }, []);

  const loadAvailability = async (canchaId: number, targetDate: string) => {
    setLoadingSlots(true);
    setSelectedSlot(null);
    setError('');
    try {
      const { data } = await api.get<DayAvailabilityResponse>(
        `/disponibilidad?fecha=${targetDate}&canchaId=${canchaId}`
      );
      setAvailability(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'No se pudo consultar la disponibilidad.'));
    } finally {
      setLoadingSlots(false);
    }
  };

  useEffect(() => {
    if (selectedCourtId) {
      void loadAvailability(selectedCourtId, fecha);
    }
  }, [selectedCourtId, fecha]);

  const handleConfirm = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedSlot) return;
    setError('');
    setSubmitting(true);
    try {
      const { data: booking } = await api.post<Booking>('/reservas', {
        canchaId: selectedCourtId,
        fecha,
        horaInicio: selectedSlot.horaInicio,
        tipoPagoSeleccionado: tipoPago,
        notas: notas.trim() || null,
      });
      setCreatedBooking(booking);

      if (tipoPago === 'ONLINE') {
        const { data: checkoutData } = await api.post<CheckoutResponse>('/pagos/checkout', {
          reservaId: booking.id,
          metodoPago: onlineMethod,
        });
        setCheckout(checkoutData);
      } else {
        setCheckout(null);
      }

      await loadAvailability(selectedCourtId, fecha);
    } catch (err) {
      setError(extractErrorMessage(err, 'No se pudo crear la reserva.'));
    } finally {
      setSubmitting(false);
    }
  };

  const selectedCourt = courts.find((c) => c.id === selectedCourtId) || null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-black uppercase tracking-tight">Reservar cancha</h1>
        <p className="text-sm text-[#525252]">Elige la modalidad, la fecha y un horario disponible de 60 minutos.</p>
      </div>

      {/* Selector de las 3 canchas */}
      <div className="grid sm:grid-cols-3 gap-3">
        {courts.map((c) => {
          const active = c.id === selectedCourtId;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setCreatedBooking(null);
                setSelectedCourtId(c.id);
              }}
              className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
                active
                  ? 'bg-black text-white border-black shadow-md'
                  : 'bg-white text-[#171717] border-neutral-200 hover:border-black'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold uppercase mb-1">
                <span>{c.modalidad}</span>
                <span className={active ? 'text-neutral-300' : 'text-[#525252]'}>{c.estado}</span>
              </div>
              <p className="font-extrabold text-sm">{c.nombre}</p>
              <p className={`text-xs mt-1 font-bold ${active ? 'text-neutral-200' : 'text-black'}`}>
                Desde {formatCOP(c.precioBaseHora)} / hora
              </p>
            </button>
          );
        })}
      </div>

      {error && <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}

      {createdBooking && (
        <div className="p-5 rounded-2xl bg-black text-white space-y-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 font-extrabold text-lg">
              <CheckCircle2 className="w-5 h-5" />
              <span>Reserva confirmada: {createdBooking.codigoReserva}</span>
            </div>
            <Link
              to="/cliente/mis-reservas"
              className="px-3.5 py-1.5 rounded-xl bg-white text-black text-xs font-bold hover:bg-neutral-200"
            >
              Ver en Mis reservas →
            </Link>
          </div>
          <p className="text-sm text-neutral-200">
            Cancha: <strong>{createdBooking.canchaNombre}</strong> ({createdBooking.canchaModalidad}) · Fecha:{' '}
            <strong>{createdBooking.fecha}</strong> · Horario:{' '}
            <strong>{formatTimeShort(createdBooking.horaInicio)} - {formatTimeShort(createdBooking.horaFin)}</strong> · Valor:{' '}
            <strong>{formatCOP(createdBooking.precioAplicado)}</strong>
          </p>
          {checkout && (
            <div className="mt-3 p-3.5 rounded-xl bg-[#171717] border border-neutral-700 text-sm space-y-1">
              <p className="font-bold text-white">Checkout en línea ({checkout.reference})</p>
              <p className="text-neutral-300">{checkout.message}</p>
              {createdBooking.retencionHasta && (
                <p className="text-xs text-neutral-400 font-medium">
                  Retención temporal activa hasta: {createdBooking.retencionHasta.replace('T', ' ').slice(0, 16)}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-neutral-200 p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <label className="flex items-center gap-2 font-extrabold text-black">
              <Calendar className="w-5 h-5" />
              <span>Horarios · {selectedCourt?.modalidad}</span>
            </label>
            <input
              type="date"
              min={todayBogotaISO()}
              value={fecha}
              onChange={(e) => {
                setCreatedBooking(null);
                setFecha(e.target.value);
              }}
              className="px-3.5 py-2 rounded-xl border border-neutral-300 text-sm font-semibold"
            />
          </div>

          {loadingSlots ? (
            <p className="text-sm text-[#525252]">Consultando horarios...</p>
          ) : availability?.slots.length === 0 ? (
            <p className="text-sm text-[#525252]">No hay horarios configurados para la fecha seleccionada.</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {availability?.slots.map((slot) => {
                const isSelected = selectedSlot?.horaInicio === slot.horaInicio;
                return (
                  <button
                    key={slot.horaInicio}
                    type="button"
                    disabled={!slot.disponible}
                    onClick={() => setSelectedSlot(slot)}
                    className={`p-3.5 rounded-xl border text-left transition ${
                      !slot.disponible
                        ? 'bg-[#F3F3F3] border-neutral-200 text-neutral-400 cursor-not-allowed'
                        : isSelected
                          ? 'bg-black border-black text-white shadow cursor-pointer'
                          : 'bg-white border-neutral-300 hover:border-black cursor-pointer'
                    }`}
                  >
                    <p className="font-extrabold text-sm">
                      {formatTimeShort(slot.horaInicio)} - {formatTimeShort(slot.horaFin)}
                    </p>
                    <p className={`text-xs font-bold mt-1 ${isSelected ? 'text-neutral-200' : 'text-black'}`}>
                      {formatCOP(slot.precio)}
                    </p>
                    <p className={`text-[11px] mt-0.5 ${isSelected ? 'text-neutral-300' : 'text-[#525252]'}`}>
                      {slot.disponible ? 'Disponible' : slot.estadoSlot}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <form onSubmit={handleConfirm} className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-4 h-fit">
          <h2 className="text-lg font-extrabold text-black uppercase">Resumen de reserva</h2>
          {selectedSlot ? (
            <>
              <div className="p-3.5 rounded-xl bg-[#F3F3F3] border border-neutral-200 text-sm space-y-1">
                <p><span className="text-[#525252]">Cancha:</span> <strong>{availability?.canchaNombre}</strong></p>
                <p><span className="text-[#525252]">Modalidad:</span> <strong>{selectedCourt?.modalidad}</strong></p>
                <p><span className="text-[#525252]">Fecha:</span> <strong>{fecha}</strong></p>
                <p>
                  <span className="text-[#525252]">Horario:</span>{' '}
                  <strong>{formatTimeShort(selectedSlot.horaInicio)} - {formatTimeShort(selectedSlot.horaFin)} (60 min)</strong>
                </p>
                <p className="text-base pt-1">
                  <span className="text-[#525252]">Total:</span>{' '}
                  <strong className="text-black">{formatCOP(selectedSlot.precio)}</strong>
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#171717] mb-1.5">Método de pago</label>
                <select
                  value={tipoPago}
                  onChange={(e) => setTipoPago(e.target.value as 'PRESENCIAL' | 'ONLINE')}
                  className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 text-sm"
                >
                  <option value="PRESENCIAL">Pago presencial en sede</option>
                  <option value="ONLINE">Pago en línea (Wompi · retención 10 min)</option>
                </select>
              </div>

              {tipoPago === 'ONLINE' && (
                <div>
                  <label className="block text-sm font-semibold text-[#171717] mb-1.5">Medio en línea</label>
                  <select
                    value={onlineMethod}
                    onChange={(e) => setOnlineMethod(e.target.value as 'WOMPI_CARD' | 'WOMPI_PSE' | 'WOMPI_NEQUI')}
                    className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 text-sm"
                  >
                    <option value="WOMPI_PSE">PSE</option>
                    <option value="WOMPI_NEQUI">Nequi</option>
                    <option value="WOMPI_CARD">Tarjeta crédito / débito</option>
                  </select>
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-[#171717] mb-1">Notas (opcional)</label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={notas}
                  onChange={(e) => setNotas(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm"
                  placeholder="Ej. Necesitamos petos..."
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-black hover:bg-[#171717] text-white font-bold text-sm transition disabled:opacity-60 cursor-pointer"
              >
                <CreditCard className="w-4 h-4" />
                <span>{submitting ? 'Confirmando...' : 'Confirmar reserva'}</span>
              </button>
            </>
          ) : (
            <p className="text-sm text-[#525252]">Selecciona un horario disponible para ver el resumen y confirmar.</p>
          )}
        </form>
      </div>
    </div>
  );
}
