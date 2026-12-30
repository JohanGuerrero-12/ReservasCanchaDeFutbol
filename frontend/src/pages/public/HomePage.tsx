import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, CheckCircle2, Clock, Mail, MapPin, Phone, Trophy } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Court, DayAvailabilityResponse, OperatingSchedule, Tariff } from '../../types';
import { DAY_NAMES, extractErrorMessage, formatCOP, formatTimeShort, todayBogotaISO } from '../../utils/format';
import { BRAND_NAME } from '../../utils/brand';
import { JuventusLogo } from '../../components/JuventusLogo';

export function HomePage() {
  const { user } = useAuth();
  const [courts, setCourts] = useState<Court[]>([]);
  const [selectedCourtId, setSelectedCourtId] = useState<number>(1);
  const [schedules, setSchedules] = useState<OperatingSchedule[]>([]);
  const [tariffs, setTariffs] = useState<Tariff[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(todayBogotaISO());
  const [availability, setAvailability] = useState<DayAvailabilityResponse | null>(null);
  const [loadingCourts, setLoadingCourts] = useState<boolean>(true);
  const [courtsError, setCourtsError] = useState<string>('');
  const [loadingDetails, setLoadingDetails] = useState<boolean>(false);
  const [detailsError, setDetailsError] = useState<string>('');

  const loadCourts = async () => {
    setLoadingCourts(true);
    setCourtsError('');
    try {
      const r = await api.get<Court[]>('/canchas');
      setCourts(r.data);
      const firstActive = r.data.find((c) => c.estado === 'ACTIVA') || r.data[0];
      if (firstActive) setSelectedCourtId(firstActive.id);
    } catch (err) {
      setCourtsError(
        extractErrorMessage(
          err,
          'No fue posible conectar con el servidor para cargar las canchas. Verifica que el backend esté activo.'
        )
      );
    } finally {
      setLoadingCourts(false);
    }
  };

  useEffect(() => {
    void loadCourts();
  }, []);

  useEffect(() => {
    if (!selectedCourtId || courts.length === 0) return;
    setLoadingDetails(true);
    setDetailsError('');
    void Promise.all([
      api.get<OperatingSchedule[]>(`/canchas/${selectedCourtId}/horarios`).then((r) => setSchedules(r.data)),
      api.get<Tariff[]>(`/canchas/${selectedCourtId}/tarifas`).then((r) => setTariffs(r.data.filter((t) => t.activo))),
      api
        .get<DayAvailabilityResponse>(`/disponibilidad?fecha=${selectedDate}&canchaId=${selectedCourtId}`)
        .then((r) => setAvailability(r.data)),
    ])
      .catch((err) => {
        setDetailsError(extractErrorMessage(err, 'No se pudieron cargar los horarios, tarifas o disponibilidad.'));
      })
      .finally(() => {
        setLoadingDetails(false);
      });
  }, [selectedCourtId, selectedDate, courts.length]);

  const activeCourt = courts.find((c) => c.id === selectedCourtId) || courts[0] || null;

  const features: string[] = (() => {
    if (!activeCourt?.caracteristicasJson) return [];
    try {
      const parsed = JSON.parse(activeCourt.caracteristicasJson);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  })();

  const reserveTarget = user ? (user.rol === 'ADMIN' ? '/admin/reservas' : '/cliente/reservar') : '/login';

  return (
    <div className="min-h-screen bg-[#F3F3F3] text-[#171717]">
      {/* Barra de navegación */}
      <header className="bg-black text-white sticky top-0 z-30 border-b border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 font-extrabold text-sm sm:text-base tracking-tight">
            <JuventusLogo variant="light" className="w-9 h-9 shrink-0" />
            <span className="truncate">{BRAND_NAME}</span>
          </Link>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-neutral-300">
            <a href="#canchas" className="hover:text-white transition">Canchas</a>
            <a href="#horarios" className="hover:text-white transition">Horarios y Tarifas</a>
            <a href="#disponibilidad" className="hover:text-white transition">Disponibilidad</a>
            <a href="#contacto" className="hover:text-white transition">Ubicación</a>
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <Link
                to={user.rol === 'ADMIN' ? '/admin' : '/cliente'}
                className="px-4 py-2 rounded-xl bg-white text-black hover:bg-neutral-200 text-sm font-bold transition"
              >
                Mi Panel
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-2 rounded-xl border border-white text-white hover:bg-white hover:text-black text-xs sm:text-sm font-semibold transition"
                >
                  Iniciar sesión
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-xl bg-white text-black hover:bg-neutral-200 text-xs sm:text-sm font-bold transition"
                >
                  Registrarse
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero estilo Juventus */}
      <section className="bg-black text-white py-14 lg:py-20 border-b border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-10 items-center">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#171717] border border-neutral-700 text-neutral-200 text-xs font-bold uppercase tracking-widest">
              <Trophy className="w-3.5 h-3.5" />
              <span>Fútbol 5 vs 5 · 8 vs 8 · 11 vs 11</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight uppercase">
              {BRAND_NAME}
            </h1>
            <p className="text-neutral-300 text-base sm:text-lg leading-relaxed">
              Reserva tu cancha sintética por 60 minutos con disponibilidad independiente por modalidad, confirmación inmediata y control total desde tu panel.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                to={reserveTarget}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white text-black hover:bg-neutral-200 font-extrabold text-sm uppercase tracking-wide transition"
              >
                <span>Reservar ahora</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              {activeCourt && (
                <div className="px-4 py-3 rounded-xl bg-[#171717] border border-neutral-700 text-sm">
                  Desde: <span className="font-extrabold text-white">{formatCOP(activeCourt.precioBaseHora)}</span> por hora
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-neutral-800 bg-[#171717] p-8 flex flex-col items-center justify-center text-center space-y-4 aspect-video">
            <JuventusLogo variant="light" className="w-20 h-20" />
            <div>
              <p className="text-xl font-extrabold uppercase tracking-wide">
                {activeCourt?.nombre || BRAND_NAME}
              </p>
              <p className="text-sm text-neutral-400 mt-1">
                {activeCourt?.tipoSuperficie || 'Grama Sintética FIFA Quality'}:  5 vs 5 / 8 vs 8 / 11 vs 11
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Selector de las 3 canchas */}
      <section id="canchas" className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-2xl font-black uppercase tracking-tight text-black">Nuestras Canchas</h2>
            <p className="text-sm text-[#525252]">Elige una modalidad para consultar sus tarifas, características y horarios disponibles.</p>
          </div>
        </div>

        {loadingCourts ? (
          <div className="bg-white rounded-2xl border border-neutral-200 p-6 text-sm text-[#525252]">
            Cargando información de canchas...
          </div>
        ) : courtsError ? (
          <div className="bg-white rounded-2xl border border-rose-300 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm text-rose-700 font-medium">{courtsError}</p>
            <button
              type="button"
              onClick={() => void loadCourts()}
              className="px-4 py-2 rounded-xl bg-black text-white text-xs font-bold cursor-pointer shrink-0"
            >
              Reintentar
            </button>
          </div>
        ) : courts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-neutral-200 p-6 text-sm text-[#525252]">
            No hay canchas registradas en el sistema.
          </div>
        ) : (
        <div className="grid md:grid-cols-3 gap-5">
          {courts.map((court) => {
            const selected = court.id === selectedCourtId;
            return (
              <button
                key={court.id}
                type="button"
                onClick={() => setSelectedCourtId(court.id)}
                className={`text-left rounded-2xl p-6 border transition cursor-pointer ${
                  selected
                    ? 'bg-black text-white border-black shadow-lg'
                    : 'bg-white text-[#171717] border-neutral-200 hover:border-black'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${
                      selected ? 'bg-white text-black' : 'bg-[#F3F3F3] text-black'
                    }`}
                  >
                    {court.modalidad}
                  </span>
                  <span className={`text-xs font-semibold ${selected ? 'text-neutral-300' : 'text-[#525252]'}`}>
                    {court.estado}
                  </span>
                </div>
                <h3 className="font-extrabold text-lg">{court.nombre}</h3>
                <p className={`text-xs mt-1.5 line-clamp-2 ${selected ? 'text-neutral-300' : 'text-[#525252]'}`}>
                  {court.descripcion}
                </p>
                <div className="mt-4 pt-4 border-t border-current/15 flex items-center justify-between">
                  <span className="text-xs opacity-75">Capacidad: {court.capacidadJugadores} jug.</span>
                  <span className="font-black text-base">{formatCOP(court.precioBaseHora)}/h</span>
                </div>
              </button>
            );
          })}
        </div>
        )}

        {features.length > 0 && (
          <div className="bg-white rounded-2xl border border-neutral-200 p-6">
            <h3 className="text-base font-extrabold uppercase tracking-wide mb-4">
              Especificaciones · {activeCourt?.nombre}
            </h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {features.map((feat) => (
                <div key={feat} className="flex items-center gap-2.5 p-3 rounded-xl bg-[#F3F3F3] border border-neutral-200 text-sm font-medium">
                  <CheckCircle2 className="w-4 h-4 text-black shrink-0" />
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Horarios y tarifas de la cancha seleccionada */}
      <section id="horarios" className="pb-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
        {detailsError && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {detailsError}
          </div>
        )}
        <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-neutral-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Clock className="w-5 h-5 text-black" />
            <h2 className="text-lg font-extrabold uppercase">Horarios · {activeCourt?.modalidad || '...'}</h2>
          </div>
          {loadingDetails ? (
            <p className="text-sm text-[#525252]">Cargando horarios...</p>
          ) : schedules.length === 0 ? (
            <p className="text-sm text-[#525252]">No hay horarios configurados para esta cancha.</p>
          ) : (
          <div className="divide-y divide-neutral-100">
            {schedules.map((s) => (
              <div key={s.id} className="py-2.5 flex items-center justify-between text-sm">
                <span className="font-semibold text-[#171717]">{DAY_NAMES[s.diaSemana]}</span>
                {s.activo ? (
                  <span className="font-bold text-black">
                    {formatTimeShort(s.horaApertura)} - {formatTimeShort(s.horaCierre)}
                  </span>
                ) : (
                  <span className="text-[#525252]">Cerrado</span>
                )}
              </div>
            ))}
          </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-neutral-200 p-6">
          <h2 className="text-lg font-extrabold uppercase mb-4">Tarifas (COP / hora) · {activeCourt?.modalidad || '...'}</h2>
          {loadingDetails ? (
            <p className="text-sm text-[#525252]">Cargando tarifas...</p>
          ) : !activeCourt ? (
            <p className="text-sm text-[#525252]">Selecciona una cancha para consultar sus tarifas.</p>
          ) : (
          <div className="space-y-3">
            {activeCourt && (
              <div className="p-4 rounded-xl bg-black text-white flex items-center justify-between">
                <div>
                  <p className="font-bold">Tarifa Base Estándar</p>
                  <p className="text-xs text-neutral-300">Modalidad {activeCourt.modalidad}</p>
                </div>
                <span className="font-black text-lg">{formatCOP(activeCourt.precioBaseHora)}</span>
              </div>
            )}
            {tariffs.map((t) => (
              <div key={t.id} className="p-4 rounded-xl bg-[#F3F3F3] border border-neutral-200 flex items-center justify-between">
                <div>
                  <p className="font-bold text-[#171717]">{t.nombre}</p>
                  <p className="text-xs text-[#525252]">
                    {formatTimeShort(t.horaInicio)} - {formatTimeShort(t.horaFin)} · {t.esFinDeSemana ? 'Fin de semana' : 'Entre semana'}
                  </p>
                </div>
                <span className="font-black text-base text-black">{formatCOP(t.precio)}</span>
              </div>
            ))}
          </div>
          )}
        </div>
        </div>
      </section>

      {/* Disponibilidad independiente */}
      <section id="disponibilidad" className="pb-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Calendar className="w-6 h-6 text-black" />
              <div>
                <h2 className="text-lg font-extrabold uppercase">
                  Disponibilidad en tiempo real · {activeCourt?.modalidad || '...'}
                </h2>
                <p className="text-xs text-[#525252]">Turnos de 60 minutos independientes por cancha</p>
              </div>
            </div>
            <input
              type="date"
              min={todayBogotaISO()}
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-neutral-300 text-sm font-semibold"
            />
          </div>

          {loadingDetails ? (
            <p className="text-sm text-[#525252]">Consultando disponibilidad en tiempo real...</p>
          ) : !availability || availability.slots.length === 0 ? (
            <p className="text-sm text-[#525252]">No hay horarios disponibles para esta fecha o cancha.</p>
          ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {availability.slots.map((slot) => (
              <Link
                key={slot.horaInicio}
                to={slot.disponible ? reserveTarget : '#disponibilidad'}
                className={`p-3.5 rounded-xl border text-left transition ${
                  slot.disponible
                    ? 'bg-white border-black hover:bg-black hover:text-white group'
                    : 'bg-[#F3F3F3] border-neutral-200 opacity-60 cursor-not-allowed'
                }`}
              >
                <p className="font-extrabold text-sm">
                  {formatTimeShort(slot.horaInicio)} - {formatTimeShort(slot.horaFin)}
                </p>
                <p className="text-xs font-bold mt-1">{formatCOP(slot.precio)}</p>
                <p className={`text-[11px] mt-0.5 ${slot.disponible ? 'text-[#525252] group-hover:text-neutral-300' : 'text-[#525252]'}`}>
                  {slot.disponible ? 'Disponible' : slot.estadoSlot}
                </p>
              </Link>
            ))}
          </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer id="contacto" className="bg-black text-neutral-300 py-12 border-t border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid sm:grid-cols-3 gap-8 text-sm items-center">
          <div className="flex items-center gap-3">
            <JuventusLogo variant="light" className="w-10 h-10 shrink-0" />
            <div>
              <h3 className="font-extrabold text-white text-sm">{BRAND_NAME}</h3>
              <p className="text-xs text-neutral-400">Reservas en línea y atención presencial.</p>
            </div>
          </div>
          <div className="space-y-1.5 text-xs">
            <p className="flex items-center gap-2"><MapPin className="w-4 h-4 text-white" /> {activeCourt?.direccion}</p>
            <p className="flex items-center gap-2"><Phone className="w-4 h-4 text-white" /> {activeCourt?.telefonoContacto}</p>
            {activeCourt?.emailContacto && (
              <p className="flex items-center gap-2"><Mail className="w-4 h-4 text-white" /> {activeCourt.emailContacto}</p>
            )}
          </div>
          <div className="sm:text-right">
            <Link
              to={reserveTarget}
              className="inline-block px-5 py-2.5 rounded-xl bg-white text-black hover:bg-neutral-200 font-bold text-sm transition"
            >
              Reservar cancha
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
