import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, Clock, MapPin, Phone, Shield, Mail, ArrowRight } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Court, DayAvailabilityResponse, OperatingSchedule, Tariff } from '../../types';
import { DAY_NAMES, formatCOP, formatTimeShort, todayBogotaISO } from '../../utils/format';

export function HomePage() {
  const { user } = useAuth();
  const [court, setCourt] = useState<Court | null>(null);
  const [schedules, setSchedules] = useState<OperatingSchedule[]>([]);
  const [tariffs, setTariffs] = useState<Tariff[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(todayBogotaISO());
  const [availability, setAvailability] = useState<DayAvailabilityResponse | null>(null);
  const [establishmentName, setEstablishmentName] = useState<string>('Arena Sintética Fútbol 5');   

  useEffect(() => {
    void Promise.all([
      api.get<Court>('/canchas/1').then((r) => setCourt(r.data)),
      api.get<OperatingSchedule[]>('/canchas/1/horarios').then((r) => setSchedules(r.data)),
      api.get<Tariff[]>('/canchas/1/tarifas').then((r) => setTariffs(r.data.filter((t) => t.activo))),
      api.get<{ nombreEstablecimiento: string }>('/configuracion/publica').then((r) =>
        setEstablishmentName(r.data.nombreEstablecimiento)
      ),
    ]);
  }, []);

  useEffect(() => {
    void api
      .get<DayAvailabilityResponse>(`/disponibilidad?fecha=${selectedDate}&canchaId=1`)
      .then((r) => setAvailability(r.data));
  }, [selectedDate]);

  const features: string[] = (() => {
    if (!court?.caracteristicasJson) return [];
    try {
      const parsed = JSON.parse(court.caracteristicasJson);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  })();

  const reserveTarget = user ? (user.rol === 'ADMIN' ? '/admin/reservas' : '/cliente/reservar') : '/login';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Encabezado */}
      <header className="bg-emerald-950 text-white sticky top-0 z-30 border-b border-emerald-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 font-bold text-lg">
            <Shield className="w-7 h-7 text-emerald-400" />
            <span>{establishmentName}</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-emerald-100">
            <a href="#cancha" className="hover:text-white">La Cancha</a>
            <a href="#horarios" className="hover:text-white">Horarios y Tarifas</a>
            <a href="#disponibilidad" className="hover:text-white">Disponibilidad</a>
            <a href="#contacto" className="hover:text-white">Ubicación</a>
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <Link
                to={user.rol === 'ADMIN' ? '/admin' : '/cliente'}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold transition"
              >
                Ir a mi panel
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-2 rounded-xl border border-emerald-700 hover:bg-emerald-900 text-sm font-semibold transition"
                >
                  Iniciar sesión
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold transition"
                >
                  Registrarse
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero principal */}
      <section className="bg-gradient-to-br from-emerald-950 via-emerald-900 to-slate-900 text-white py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-10 items-center">
          <div className="space-y-6">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-800/70 text-emerald-200 text-xs font-semibold uppercase tracking-wider">
              Reserva en línea · Confirmación inmediata
            </span>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              {court?.nombre || 'Cancha Sintética Fútbol 5'}
            </h1>
            <p className="text-emerald-100 text-lg leading-relaxed">
              {court?.descripcion || 'Reserva tu partido de 60 minutos en segundos, consulta horarios reales y paga en línea o en sede.'}
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                to={reserveTarget}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold shadow-lg transition"
              >
                <span>Reserva ahora</span>
                <ArrowRight className="w-5 h-5" />
              </Link>
              {court && (
                <div className="px-4 py-2.5 rounded-xl bg-white/10 border border-white/15 text-sm">
                  Desde <span className="font-bold text-emerald-300 text-base">{formatCOP(court.precioBaseHora)}</span> en adelante / hora
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl overflow-hidden shadow-2xl border border-emerald-800 bg-emerald-900/40 aspect-video flex items-center justify-center">
            {court?.imagenUrl && court.imagenUrl.startsWith('http') ? (
              <img src={court.imagenUrl} alt={court.nombre} className="w-full h-full object-cover" />
            ) : (
              <div className="p-8 text-center space-y-3">
                <Shield className="w-16 h-16 text-emerald-400 mx-auto" />
                <p className="text-xl font-bold">{court?.tipoSuperficie || 'Grama Sintética Profesional'}</p>
                <p className="text-sm text-emerald-200">
                  Capacidad recomendada: {court?.capacidadJugadores || 10} jugadores 5 vs 5
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Características */}
      <section id="cancha" className="py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
          <h2 className="text-2xl font-bold mb-4">Características de la cancha</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map((feat) => (
              <div key={feat} className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span className="font-medium text-slate-700">{feat}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Horarios y tarifas */}
      <section id="horarios" className="pb-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Clock className="w-5 h-5 text-emerald-600" />
            <h2 className="text-xl font-bold">Horarios de atención</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {schedules.map((s) => (
              <div key={s.id} className="py-2.5 flex items-center justify-between text-sm">
                <span className="font-medium text-slate-700">{DAY_NAMES[s.diaSemana]}</span>
                {s.activo ? (
                  <span className="font-semibold text-emerald-700">
                    {formatTimeShort(s.horaApertura)} - {formatTimeShort(s.horaCierre)}
                  </span>
                ) : (
                  <span className="text-slate-400">Cerrado</span>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <h2 className="text-xl font-bold mb-4">Tarifas vigentes (COP / hora)</h2>
          <div className="space-y-3">
            {court && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-emerald-950">Tarifa Base Estándar</p>
                  <p className="text-xs text-emerald-700">Franja diurna entre semana</p>
                </div>
                <span className="font-bold text-lg text-emerald-800">{formatCOP(court.precioBaseHora)}</span>
              </div>
            )}
            {tariffs.map((t) => (
              <div key={t.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-slate-800">{t.nombre}</p>
                  <p className="text-xs text-slate-500">
                    {formatTimeShort(t.horaInicio)} - {formatTimeShort(t.horaFin)} · {t.esFinDeSemana ? 'Fin de semana' : 'Entre semana'}
                  </p>
                </div>
                <span className="font-bold text-lg text-slate-900">{formatCOP(t.precio)}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Consulta rápida de disponibilidad */}
      <section id="disponibilidad" className="pb-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Calendar className="w-6 h-6 text-emerald-600" />
              <div>
                <h2 className="text-xl font-bold">Disponibilidad en tiempo real</h2>
                <p className="text-sm text-slate-500">Turnos de 60 minutos consultados directamente desde la base de datos</p>
              </div>
            </div>
            <input
              type="date"
              min={todayBogotaISO()}
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-medium"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {availability?.slots.map((slot) => (
              <Link
                key={slot.horaInicio}
                to={slot.disponible ? reserveTarget : '#disponibilidad'}
                className={`p-3 rounded-xl border text-left transition ${
                  slot.disponible
                    ? 'bg-emerald-50 border-emerald-200 hover:border-emerald-500 hover:shadow-sm'
                    : 'bg-slate-100 border-slate-200 opacity-65 cursor-not-allowed'
                }`}
              >
                <p className="font-bold text-sm text-slate-900">
                  {formatTimeShort(slot.horaInicio)} - {formatTimeShort(slot.horaFin)}
                </p>
                <p className="text-xs font-semibold text-emerald-700 mt-1">{formatCOP(slot.precio)}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {slot.disponible ? 'Disponible' : slot.estadoSlot}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Ubicación y contacto */}
      <footer id="contacto" className="bg-emerald-950 text-emerald-100 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid sm:grid-cols-3 gap-8 text-sm">
          <div>
            <h3 className="font-bold text-white text-base mb-2">{establishmentName}</h3>
            <p className="text-emerald-300">Reservas deportivas en línea y atención presencial.</p>
          </div>
          <div className="space-y-2">
            <p className="flex items-center gap-2"><MapPin className="w-4 h-4 text-emerald-400" /> {court?.direccion}</p>
            <p className="flex items-center gap-2"><Phone className="w-4 h-4 text-emerald-400" /> {court?.telefonoContacto}</p>
            {court?.emailContacto && (
              <p className="flex items-center gap-2"><Mail className="w-4 h-4 text-emerald-400" /> {court.emailContacto}</p>
            )}
          </div>
          <div className="sm:text-right">
            <Link
              to={reserveTarget}
              className="inline-block px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
            >
              Reservar cancha
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
