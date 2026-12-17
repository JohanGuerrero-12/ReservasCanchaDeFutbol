import { FormEvent, useEffect, useState } from 'react';
import { Calendar, CheckCircle2, CreditCard } from 'lucide-react';
import { api } from '../../services/api';
import { Booking, CheckoutResponse, DayAvailabilityResponse, SlotStatus } from '../../types';
import { extractErrorMessage, formatCOP, formatTimeShort, todayBogotaISO } from '../../utils/format';

export function ClientBookingPage() {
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

  const loadAvailability = async (targetDate: string) => {
    setLoadingSlots(true);
    setSelectedSlot(null);
    setError('');
    try {
      const { data } = await api.get<DayAvailabilityResponse>(`/disponibilidad?fecha=${targetDate}&canchaId=1`);
      setAvailability(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'No se pudo consultar la disponibilidad.'));
    } finally {
      setLoadingSlots(false);
    }
  };

  useEffect(() => {
    void loadAvailability(fecha);
  }, [fecha]);

  const handleConfirm = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedSlot) return;
    setError('');
    setSubmitting(true);
    try {
      const { data: booking } = await api.post<Booking>('/reservas', {
        canchaId: 1,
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

      await loadAvailability(fecha);
    } catch (err) {
      setError(extractErrorMessage(err, 'No se pudo crear la reserva.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Reservar cancha</h1>
        <p className="text-sm text-slate-500">Selecciona la fecha y el horario de 60 minutos disponible.</p>
      </div>

      {error && <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}

      {createdBooking && (
        <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
          <div className="flex items-center gap-2 text-emerald-800 font-bold text-lg">
            <CheckCircle2 className="w-5 h-5" />
            <span>Reserva registrada: {createdBooking.codigoReserva}</span>
          </div>
          <p className="text-sm text-emerald-900">
            Fecha: <strong>{createdBooking.fecha}</strong> · Horario:{' '}
            <strong>{formatTimeShort(createdBooking.horaInicio)} - {formatTimeShort(createdBooking.horaFin)}</strong> · Valor:{' '}
            <strong>{formatCOP(createdBooking.precioAplicado)}</strong>
          </p>
          {checkout && (
            <div className="mt-3 p-3.5 rounded-xl bg-white border border-emerald-200 text-sm space-y-1">
              <p className="font-semibold text-slate-900">Checkout en línea ({checkout.reference})</p>
              <p className="text-slate-600">{checkout.message}</p>
              {createdBooking.retencionHasta && (
                <p className="text-xs text-amber-700 font-medium">
                  Retención temporal activa hasta: {createdBooking.retencionHasta.replace('T', ' ').slice(0, 16)}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <label className="flex items-center gap-2 font-bold text-slate-800">
              <Calendar className="w-5 h-5 text-emerald-600" />
              <span>Fecha del partido</span>
            </label>
            <input
              type="date"
              min={todayBogotaISO()}
              value={fecha}
              onChange={(e) => {
                setCreatedBooking(null);
                setFecha(e.target.value);
              }}
              className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-medium"
            />
          </div>

          {loadingSlots ? (
            <p className="text-sm text-slate-500">Consultando horarios...</p>
          ) : availability?.slots.length === 0 ? (
            <p className="text-sm text-slate-500">No hay horarios configurados para la fecha seleccionada.</p>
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
                        ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                        : isSelected
                          ? 'bg-emerald-600 border-emerald-700 text-white shadow cursor-pointer'
                          : 'bg-white border-slate-200 hover:border-emerald-500 cursor-pointer'
                    }`}
                  >
                    <p className="font-bold text-sm">
                      {formatTimeShort(slot.horaInicio)} - {formatTimeShort(slot.horaFin)}
                    </p>
                    <p className={`text-xs font-semibold mt-1 ${isSelected ? 'text-emerald-100' : 'text-emerald-700'}`}>
                      {formatCOP(slot.precio)}
                    </p>
                    <p className={`text-[11px] mt-0.5 ${isSelected ? 'text-emerald-100' : 'text-slate-500'}`}>
                      {slot.disponible ? 'Disponible' : slot.estadoSlot}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <form onSubmit={handleConfirm} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 h-fit">
          <h2 className="text-lg font-bold text-slate-900">Resumen de reserva</h2>
          {selectedSlot ? (
            <>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm space-y-1">
                <p><span className="text-slate-500">Cancha:</span> <strong>{availability?.canchaNombre}</strong></p>
                <p><span className="text-slate-500">Fecha:</span> <strong>{fecha}</strong></p>
                <p>
                  <span className="text-slate-500">Horario:</span>{' '}
                  <strong>{formatTimeShort(selectedSlot.horaInicio)} - {formatTimeShort(selectedSlot.horaFin)}</strong>
                </p>
                <p className="text-base pt-1">
                  <span className="text-slate-500">Total:</span>{' '}
                  <strong className="text-emerald-700">{formatCOP(selectedSlot.precio)}</strong>
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Método de pago</label>
                <select
                  value={tipoPago}
                  onChange={(e) => setTipoPago(e.target.value as 'PRESENCIAL' | 'ONLINE')}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                >
                  <option value="PRESENCIAL">Pago presencial en sede</option>
                  <option value="ONLINE">Pago en línea (Wompi · retención 10 min)</option>
                </select>
              </div>

              {tipoPago === 'ONLINE' && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Medio en línea</label>
                  <select
                    value={onlineMethod}
                    onChange={(e) => setOnlineMethod(e.target.value as 'WOMPI_CARD' | 'WOMPI_PSE' | 'WOMPI_NEQUI')}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                  >
                    <option value="WOMPI_PSE">PSE</option>
                    <option value="WOMPI_NEQUI">Nequi</option>
                    <option value="WOMPI_CARD">Tarjeta crédito / débito</option>
                  </select>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Notas (opcional)</label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={notas}
                  onChange={(e) => setNotas(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  placeholder="Ej. Necesitamos petos..."
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition disabled:opacity-60 cursor-pointer"
              >
                <CreditCard className="w-4 h-4" />
                <span>{submitting ? 'Confirmando...' : 'Confirmar reserva'}</span>
              </button>
            </>
          ) : (
            <p className="text-sm text-slate-500">Selecciona un horario disponible para ver el resumen y confirmar.</p>
          )}
        </form>
      </div>
    </div>
  );
}
