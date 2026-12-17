import { FormEvent, useEffect, useState } from 'react';
import { api } from '../../services/api';
import { Court, CourtBlock, OperatingSchedule, Tariff } from '../../types';
import { DAY_NAMES, extractErrorMessage, formatCOP, formatTimeShort, todayBogotaISO } from '../../utils/format';

export function AdminCourtPage() {
  const [court, setCourt] = useState<Court | null>(null);
  const [schedules, setSchedules] = useState<OperatingSchedule[]>([]);
  const [tariffs, setTariffs] = useState<Tariff[]>([]);
  const [blocks, setBlocks] = useState<CourtBlock[]>([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Nueva tarifa
  const [tName, setTName] = useState('');
  const [tStart, setTStart] = useState('18:00');
  const [tEnd, setTEnd] = useState('22:00');
  const [tPrice, setTPrice] = useState('115000');
  const [tWeekend, setTWeekend] = useState(false);

  // Nuevo bloqueo
  const [bDate, setBDate] = useState(todayBogotaISO());
  const [bStart, setBStart] = useState('10:00');
  const [bEnd, setBEnd] = useState('12:00');
  const [bTipo, setBTipo] = useState<'MANTENIMIENTO' | 'REPARACION' | 'EVENTO' | 'CIERRE'>('MANTENIMIENTO');
  const [bMotivo, setBMotivo] = useState('');

  const loadAll = async () => {
    const [cRes, sRes, tRes, bRes] = await Promise.all([
      api.get<Court>('/canchas/1'),
      api.get<OperatingSchedule[]>('/canchas/1/horarios'),
      api.get<Tariff[]>('/canchas/1/tarifas'),
      api.get<CourtBlock[]>('/admin/canchas/1/bloqueos'),
    ]);
    setCourt(cRes.data);
    setSchedules(sRes.data);
    setTariffs(tRes.data);
    setBlocks(bRes.data);
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const handleSaveCourt = async (e: FormEvent) => {
    e.preventDefault();
    if (!court) return;
    setError('');
    setMessage('');
    try {
      await api.put('/admin/canchas/1', court);
      setMessage('Información de cancha actualizada.');
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleSaveSchedule = async (s: OperatingSchedule) => {
    setError('');
    try {
      await api.put(`/admin/canchas/1/horarios/${s.diaSemana}`, {
        horaApertura: s.horaApertura,
        horaCierre: s.horaCierre,
        activo: s.activo,
      });
      setMessage(`Horario de ${DAY_NAMES[s.diaSemana]} actualizado.`);
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleCreateTariff = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/admin/canchas/1/tarifas', {
        nombre: tName,
        diaSemana: null,
        horaInicio: `${tStart}:00`,
        horaFin: `${tEnd}:00`,
        precio: Number(tPrice),
        esFinDeSemana: tWeekend,
        prioridad: 5,
        activo: true,
      });
      setTName('');
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleToggleTariff = async (id: number, activo: boolean) => {
    await api.patch(`/admin/tarifas/${id}/estado?activo=${!activo}`);
    await loadAll();
  };

  const handleCreateBlock = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/admin/bloqueos', {
        canchaId: 1,
        fecha: bDate,
        horaInicio: `${bStart}:00`,
        horaFin: `${bEnd}:00`,
        tipo: bTipo,
        motivo: bMotivo,
      });
      setBMotivo('');
      await loadAll();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleDeactivateBlock = async (id: number) => {
    await api.patch(`/admin/bloqueos/${id}/desactivar`);
    await loadAll();
  };

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-slate-900">Cancha, horarios, tarifas y mantenimiento</h1>

      {message && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">{message}</div>}
      {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}

      {court && (
        <form onSubmit={handleSaveCourt} className="bg-white rounded-2xl border border-slate-200 p-6 grid sm:grid-cols-2 gap-4">
          <h2 className="sm:col-span-2 text-lg font-bold">Datos de la cancha</h2>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Nombre</label>
            <input
              type="text"
              required
              value={court.nombre}
              onChange={(e) => setCourt({ ...court, nombre: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Estado operativo</label>
            <select
              value={court.estado}
              onChange={(e) => setCourt({ ...court, estado: e.target.value as Court['estado'] })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            >
              <option value="ACTIVA">ACTIVA</option>
              <option value="INACTIVA">INACTIVA</option>
              <option value="MANTENIMIENTO">MANTENIMIENTO</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Precio base por hora (COP)</label>
            <input
              type="number"
              min={0}
              required
              value={court.precioBaseHora}
              onChange={(e) => setCourt({ ...court, precioBaseHora: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Teléfono de contacto</label>
            <input
              type="text"
              required
              value={court.telefonoContacto}
              onChange={(e) => setCourt({ ...court, telefonoContacto: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 mb-1">Dirección</label>
            <input
              type="text"
              required
              value={court.direccion}
              onChange={(e) => setCourt({ ...court, direccion: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer">
              Guardar información de cancha
            </button>
          </div>
        </form>
      )}

      {/* Horarios de operación */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
        <h2 className="text-lg font-bold">Horarios de operación</h2>
        {schedules.map((s) => (
          <div key={s.id} className="grid sm:grid-cols-5 gap-2 items-center py-2 border-b border-slate-100 text-sm">
            <span className="font-semibold">{DAY_NAMES[s.diaSemana]}</span>
            <input
              type="time"
              value={formatTimeShort(s.horaApertura)}
              onChange={(e) =>
                setSchedules((prev) =>
                  prev.map((item) => (item.id === s.id ? { ...item, horaApertura: `${e.target.value}:00` } : item))
                )
              }
              className="px-2.5 py-1.5 rounded-lg border border-slate-300"
            />
            <input
              type="time"
              value={formatTimeShort(s.horaCierre)}
              onChange={(e) =>
                setSchedules((prev) =>
                  prev.map((item) => (item.id === s.id ? { ...item, horaCierre: `${e.target.value}:00` } : item))
                )
              }
              className="px-2.5 py-1.5 rounded-lg border border-slate-300"
            />
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={s.activo}
                onChange={(e) =>
                  setSchedules((prev) =>
                    prev.map((item) => (item.id === s.id ? { ...item, activo: e.target.checked } : item))
                  )
                }
              />
              <span>Abierto</span>
            </label>
            <button
              type="button"
              onClick={() => void handleSaveSchedule(s)}
              className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 font-semibold text-xs cursor-pointer"
            >
              Guardar día
            </button>
          </div>
        ))}
      </div>

      {/* Tarifas */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <h2 className="text-lg font-bold">Tarifas especiales</h2>
        <form onSubmit={handleCreateTariff} className="grid sm:grid-cols-6 gap-2 items-center">
          <input
            type="text"
            required
            placeholder="Nombre tarifa"
            value={tName}
            onChange={(e) => setTName(e.target.value)}
            className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <input type="time" value={tStart} onChange={(e) => setTStart(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          <input type="time" value={tEnd} onChange={(e) => setTEnd(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          <input type="number" min={0} value={tPrice} onChange={(e) => setTPrice(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold cursor-pointer">
            Agregar
          </button>
          <label className="sm:col-span-6 flex items-center gap-2 text-xs text-slate-600">
            <input type="checkbox" checked={tWeekend} onChange={(e) => setTWeekend(e.target.checked)} />
            <span>Aplica solo a fines de semana</span>
          </label>
        </form>

        <div className="divide-y divide-slate-100 text-sm">
          {tariffs.map((t) => (
            <div key={t.id} className="py-2.5 flex items-center justify-between">
              <div>
                <p className="font-semibold">{t.nombre} — {formatCOP(t.precio)}</p>
                <p className="text-xs text-slate-500">
                  {formatTimeShort(t.horaInicio)} - {formatTimeShort(t.horaFin)} · {t.esFinDeSemana ? 'Fin de semana' : 'Entre semana'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleToggleTariff(t.id, t.activo)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                  t.activo ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                }`}
              >
                {t.activo ? 'Activa' : 'Inactiva'}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Bloqueos de mantenimiento */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <h2 className="text-lg font-bold">Bloqueos y mantenimiento</h2>
        <form onSubmit={handleCreateBlock} className="grid sm:grid-cols-6 gap-2">
          <input type="date" value={bDate} onChange={(e) => setBDate(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          <input type="time" value={bStart} onChange={(e) => setBStart(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          <input type="time" value={bEnd} onChange={(e) => setBEnd(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          <select value={bTipo} onChange={(e) => setBTipo(e.target.value as typeof bTipo)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
            <option value="MANTENIMIENTO">Mantenimiento</option>
            <option value="REPARACION">Reparación</option>
            <option value="EVENTO">Evento</option>
            <option value="CIERRE">Cierre</option>
          </select>
          <input type="text" required placeholder="Motivo" value={bMotivo} onChange={(e) => setBMotivo(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          <button type="submit" className="px-4 py-2 rounded-xl bg-amber-600 text-white text-sm font-semibold cursor-pointer">
            Bloquear
          </button>
        </form>

        <div className="divide-y divide-slate-100 text-sm">
          {blocks.map((b) => (
            <div key={b.id} className="py-2.5 flex items-center justify-between">
              <div>
                <p className="font-semibold">{b.fecha} ({formatTimeShort(b.horaInicio)} - {formatTimeShort(b.horaFin)}) · {b.tipo}</p>
                <p className="text-xs text-slate-500">{b.motivo}</p>
              </div>
              {b.activo ? (
                <button
                  type="button"
                  onClick={() => void handleDeactivateBlock(b.id)}
                  className="px-3 py-1 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold cursor-pointer"
                >
                  Desactivar
                </button>
              ) : (
                <span className="text-xs text-slate-400">Inactivo</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
