import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { PlusCircle, Star, Trash2, Upload } from 'lucide-react';
import { api } from '../../services/api';
import { Court, CourtBlock, CourtImage, OperatingSchedule, Tariff } from '../../types';
import { DAY_NAMES, extractErrorMessage, formatCOP, formatTimeShort, todayBogotaISO } from '../../utils/format';

export function AdminCourtPage() {
  const [courts, setCourts] = useState<Court[]>([]);
  const [selectedCourtId, setSelectedCourtId] = useState<number>(1);
  const [court, setCourt] = useState<Court | null>(null);
  const [images, setImages] = useState<CourtImage[]>([]);
  const [schedules, setSchedules] = useState<OperatingSchedule[]>([]);
  const [tariffs, setTariffs] = useState<Tariff[]>([]);
  const [blocks, setBlocks] = useState<CourtBlock[]>([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Crear nueva cancha
  const [showNewCourt, setShowNewCourt] = useState(false);
  const [newName, setNewName] = useState('');
  const [newModalidad, setNewModalidad] = useState('5 vs 5');
  const [newCapacity, setNewCapacity] = useState('10');
  const [newPrice, setNewPrice] = useState('100000');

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

  const loadCourts = async () => {
    const { data } = await api.get<Court[]>('/canchas');
    setCourts(data);
  };

  const loadCourtDetails = async (canchaId: number) => {
    const [cRes, iRes, sRes, tRes, bRes] = await Promise.all([
      api.get<Court>(`/canchas/${canchaId}`),
      api.get<CourtImage[]>(`/canchas/${canchaId}/imagenes`),
      api.get<OperatingSchedule[]>(`/canchas/${canchaId}/horarios`),
      api.get<Tariff[]>(`/canchas/${canchaId}/tarifas`),
      api.get<CourtBlock[]>(`/admin/canchas/${canchaId}/bloqueos`),
    ]);
    setCourt(cRes.data);
    setImages(iRes.data);
    setSchedules(sRes.data);
    setTariffs(tRes.data);
    setBlocks(bRes.data);
  };

  const handleUploadImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setMessage('');
    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      await api.post(`/admin/canchas/${selectedCourtId}/imagenes`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setMessage('Imagen cargada correctamente.');
      await loadCourtDetails(selectedCourtId);
    } catch (err) {
      setError(extractErrorMessage(err, 'No se pudo subir la imagen.'));
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleReplaceImage = async (imageId: number, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      await api.put(`/admin/canchas/imagenes/${imageId}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setMessage('Imagen reemplazada correctamente.');
      await loadCourtDetails(selectedCourtId);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      e.target.value = '';
    }
  };

  const handleSetPrincipal = async (imageId: number) => {
    await api.patch(`/admin/canchas/${selectedCourtId}/imagenes/${imageId}/principal`);
    await loadCourtDetails(selectedCourtId);
  };

  const handleDeleteImage = async (imageId: number) => {
    await api.delete(`/admin/canchas/imagenes/${imageId}`);
    await loadCourtDetails(selectedCourtId);
  };

  useEffect(() => {
    void loadCourts();
  }, []);

  useEffect(() => {
    if (selectedCourtId) {
      void loadCourtDetails(selectedCourtId);
    }
  }, [selectedCourtId]);

  const handleCreateCourt = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const { data } = await api.post<Court>('/admin/canchas', {
        nombre: newName,
        modalidad: newModalidad,
        descripcion: `Cancha ${newModalidad}`,
        tipoSuperficie: 'Grama Sintética FIFA Quality',
        capacidadJugadores: Number(newCapacity),
        precioBaseHora: Number(newPrice),
        estado: 'ACTIVA',
        direccion: court?.direccion || 'Calle 10 # 25-40',
        telefonoContacto: court?.telefonoContacto || '3001234567',
        emailContacto: court?.emailContacto || 'contacto@olenizafutbol.co',
        imagenUrl: '',
        caracteristicasJson: `["Modalidad ${newModalidad}","Iluminación LED"]`,
      });
      await loadCourts();
      setSelectedCourtId(data.id);
      setShowNewCourt(false);
      setNewName('');
      setMessage(`Cancha creada: ${data.nombre}`);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleSaveCourt = async (e: FormEvent) => {
    e.preventDefault();
    if (!court) return;
    setError('');
    setMessage('');
    try {
      await api.put(`/admin/canchas/${selectedCourtId}`, court);
      setMessage('Información de cancha actualizada.');
      await Promise.all([loadCourts(), loadCourtDetails(selectedCourtId)]);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleSaveSchedule = async (s: OperatingSchedule) => {
    setError('');
    try {
      await api.put(`/admin/canchas/${selectedCourtId}/horarios/${s.diaSemana}`, {
        horaApertura: s.horaApertura,
        horaCierre: s.horaCierre,
        activo: s.activo,
      });
      setMessage(`Horario de ${DAY_NAMES[s.diaSemana]} actualizado.`);
      await loadCourtDetails(selectedCourtId);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleCreateTariff = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.post(`/admin/canchas/${selectedCourtId}/tarifas`, {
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
      await loadCourtDetails(selectedCourtId);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleToggleTariff = async (id: number, activo: boolean) => {
    await api.patch(`/admin/tarifas/${id}/estado?activo=${!activo}`);
    await loadCourtDetails(selectedCourtId);
  };

  const handleCreateBlock = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/admin/bloqueos', {
        canchaId: selectedCourtId,
        fecha: bDate,
        horaInicio: `${bStart}:00`,
        horaFin: `${bEnd}:00`,
        tipo: bTipo,
        motivo: bMotivo,
      });
      setBMotivo('');
      await loadCourtDetails(selectedCourtId);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleDeactivateBlock = async (id: number) => {
    await api.patch(`/admin/bloqueos/${id}/desactivar`);
    await loadCourtDetails(selectedCourtId);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h1 className="text-2xl font-black text-black uppercase tracking-tight">Canchas, horarios, tarifas y mantenimiento</h1>
        <button
          type="button"
          onClick={() => setShowNewCourt(!showNewCourt)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-black text-white text-sm font-bold cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" />
          <span>{showNewCourt ? 'Cerrar' : 'Nueva cancha'}</span>
        </button>
      </div>

      {/* Selector de cancha */}
      <div className="flex flex-wrap gap-2">
        {courts.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setSelectedCourtId(c.id)}
            className={`px-4 py-2 rounded-xl text-sm font-bold border transition cursor-pointer ${
              c.id === selectedCourtId
                ? 'bg-black text-white border-black'
                : 'bg-white text-[#171717] border-neutral-300 hover:border-black'
            }`}
          >
            {c.nombre} ({c.modalidad})
          </button>
        ))}
      </div>

      {message && <div className="p-3 rounded-xl bg-[#F3F3F3] border border-black text-black text-sm font-semibold">{message}</div>}
      {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}

      {showNewCourt && (
        <form onSubmit={handleCreateCourt} className="bg-white rounded-2xl border border-black p-6 grid sm:grid-cols-5 gap-3">
          <input
            type="text"
            required
            placeholder="Nombre de la cancha"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="sm:col-span-2 px-3 py-2 rounded-xl border border-neutral-300 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Modalidad (ej. 8 vs 8)"
            value={newModalidad}
            onChange={(e) => setNewModalidad(e.target.value)}
            className="px-3 py-2 rounded-xl border border-neutral-300 text-sm"
          />
          <input
            type="number"
            min={2}
            required
            placeholder="Jugadores"
            value={newCapacity}
            onChange={(e) => setNewCapacity(e.target.value)}
            className="px-3 py-2 rounded-xl border border-neutral-300 text-sm"
          />
          <input
            type="number"
            min={0}
            required
            placeholder="Precio hora COP"
            value={newPrice}
            onChange={(e) => setNewPrice(e.target.value)}
            className="px-3 py-2 rounded-xl border border-neutral-300 text-sm"
          />
          <button type="submit" className="sm:col-span-5 sm:w-fit px-5 py-2.5 rounded-xl bg-black text-white text-sm font-bold cursor-pointer">
            Crear cancha
          </button>
        </form>
      )}

      {court && (
        <form onSubmit={handleSaveCourt} className="bg-white rounded-2xl border border-neutral-200 p-6 grid sm:grid-cols-2 gap-4">
          <h2 className="sm:col-span-2 text-lg font-extrabold uppercase">Datos de la cancha seleccionada</h2>
          <div>
            <label className="block text-xs font-bold text-[#525252] mb-1">Nombre</label>
            <input
              type="text"
              required
              value={court.nombre}
              onChange={(e) => setCourt({ ...court, nombre: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#525252] mb-1">Modalidad</label>
            <input
              type="text"
              required
              value={court.modalidad}
              onChange={(e) => setCourt({ ...court, modalidad: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#525252] mb-1">Estado operativo</label>
            <select
              value={court.estado}
              onChange={(e) => setCourt({ ...court, estado: e.target.value as Court['estado'] })}
              className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm"
            >
              <option value="ACTIVA">ACTIVA</option>
              <option value="INACTIVA">INACTIVA</option>
              <option value="MANTENIMIENTO">MANTENIMIENTO</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-[#525252] mb-1">Precio base por hora (COP)</label>
            <input
              type="number"
              min={0}
              required
              value={court.precioBaseHora}
              onChange={(e) => setCourt({ ...court, precioBaseHora: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#525252] mb-1">Teléfono de contacto</label>
            <input
              type="text"
              required
              value={court.telefonoContacto}
              onChange={(e) => setCourt({ ...court, telefonoContacto: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#525252] mb-1">Dirección</label>
            <input
              type="text"
              required
              value={court.direccion}
              onChange={(e) => setCourt({ ...court, direccion: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-black hover:bg-[#171717] text-white text-sm font-bold cursor-pointer">
              Guardar información de cancha
            </button>
          </div>
        </form>
      )}

      {/* Galería de imágenes de la cancha */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold uppercase">Imágenes de la cancha ({court?.modalidad})</h2>
            <p className="text-xs text-[#525252]">Formatos permitidos: JPEG, JPG, PNG, WebP (máximo 5 MB).</p>
          </div>
          <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-black hover:bg-[#171717] text-white text-xs font-bold cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>{uploadingImage ? 'Subiendo...' : 'Subir fotografía'}</span>
            <input
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              disabled={uploadingImage}
              onChange={(e) => void handleUploadImage(e)}
              className="hidden"
            />
          </label>
        </div>

        {images.length === 0 ? (
          <p className="text-sm text-[#525252]">No hay fotografías cargadas para esta cancha.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {images.map((img) => (
              <div key={img.id} className="rounded-xl border border-neutral-200 overflow-hidden bg-[#F3F3F3]">
                <div className="aspect-video bg-black relative">
                  <img src={img.url} alt={img.nombreArchivo} className="w-full h-full object-cover" />
                  {img.esPrincipal && (
                    <span className="absolute top-2 left-2 px-2.5 py-0.5 rounded-full bg-black text-white text-[10px] font-bold uppercase">
                      Principal
                    </span>
                  )}
                </div>
                <div className="p-3 space-y-2">
                  <p className="text-xs font-semibold truncate">{img.nombreArchivo}</p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {!img.esPrincipal && (
                      <button
                        type="button"
                        onClick={() => void handleSetPrincipal(img.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black text-white text-[11px] font-bold cursor-pointer"
                      >
                        <Star className="w-3 h-3" />
                        <span>Principal</span>
                      </button>
                    )}
                    <label className="px-2.5 py-1 rounded-lg border border-neutral-300 bg-white text-[11px] font-bold cursor-pointer">
                      Reemplazar
                      <input
                        type="file"
                        accept="image/jpeg,image/jpg,image/png,image/webp"
                        onChange={(e) => void handleReplaceImage(img.id, e)}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => void handleDeleteImage(img.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-300 text-rose-700 bg-white text-[11px] font-bold cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Eliminar</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Horarios de operación */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-3">
        <h2 className="text-lg font-extrabold uppercase">Horarios de operación ({court?.modalidad})</h2>
        {schedules.map((s) => (
          <div key={s.id} className="grid sm:grid-cols-5 gap-2 items-center py-2 border-b border-neutral-100 text-sm">
            <span className="font-bold">{DAY_NAMES[s.diaSemana]}</span>
            <input
              type="time"
              value={formatTimeShort(s.horaApertura)}
              onChange={(e) =>
                setSchedules((prev) =>
                  prev.map((item) => (item.id === s.id ? { ...item, horaApertura: `${e.target.value}:00` } : item))
                )
              }
              className="px-2.5 py-1.5 rounded-lg border border-neutral-300"
            />
            <input
              type="time"
              value={formatTimeShort(s.horaCierre)}
              onChange={(e) =>
                setSchedules((prev) =>
                  prev.map((item) => (item.id === s.id ? { ...item, horaCierre: `${e.target.value}:00` } : item))
                )
              }
              className="px-2.5 py-1.5 rounded-lg border border-neutral-300"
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
              className="px-3 py-1.5 rounded-lg bg-[#F3F3F3] border border-neutral-300 hover:border-black text-black font-bold text-xs cursor-pointer"
            >
              Guardar día
            </button>
          </div>
        ))}
      </div>

      {/* Tarifas */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-4">
        <h2 className="text-lg font-extrabold uppercase">Tarifas especiales ({court?.modalidad})</h2>
        <form onSubmit={handleCreateTariff} className="grid sm:grid-cols-6 gap-2 items-center">
          <input
            type="text"
            required
            placeholder="Nombre tarifa"
            value={tName}
            onChange={(e) => setTName(e.target.value)}
            className="sm:col-span-2 px-3 py-2 rounded-xl border border-neutral-300 text-sm"
          />
          <input type="time" value={tStart} onChange={(e) => setTStart(e.target.value)} className="px-3 py-2 rounded-xl border border-neutral-300 text-sm" />
          <input type="time" value={tEnd} onChange={(e) => setTEnd(e.target.value)} className="px-3 py-2 rounded-xl border border-neutral-300 text-sm" />
          <input type="number" min={0} value={tPrice} onChange={(e) => setTPrice(e.target.value)} className="px-3 py-2 rounded-xl border border-neutral-300 text-sm" />
          <button type="submit" className="px-4 py-2 rounded-xl bg-black text-white text-sm font-bold cursor-pointer">
            Agregar
          </button>
          <label className="sm:col-span-6 flex items-center gap-2 text-xs text-[#525252]">
            <input type="checkbox" checked={tWeekend} onChange={(e) => setTWeekend(e.target.checked)} />
            <span>Aplica solo a fines de semana</span>
          </label>
        </form>

        <div className="divide-y divide-neutral-100 text-sm">
          {tariffs.map((t) => (
            <div key={t.id} className="py-2.5 flex items-center justify-between">
              <div>
                <p className="font-bold">{t.nombre} — {formatCOP(t.precio)}</p>
                <p className="text-xs text-[#525252]">
                  {formatTimeShort(t.horaInicio)} - {formatTimeShort(t.horaFin)} · {t.esFinDeSemana ? 'Fin de semana' : 'Entre semana'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleToggleTariff(t.id, t.activo)}
                className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                  t.activo ? 'bg-black text-white' : 'bg-[#F3F3F3] text-[#525252] border border-neutral-300'
                }`}
              >
                {t.activo ? 'Activa' : 'Inactiva'}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Bloqueos de mantenimiento */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-4">
        <h2 className="text-lg font-extrabold uppercase">Bloqueos y mantenimiento ({court?.modalidad})</h2>
        <form onSubmit={handleCreateBlock} className="grid sm:grid-cols-6 gap-2">
          <input type="date" value={bDate} onChange={(e) => setBDate(e.target.value)} className="px-3 py-2 rounded-xl border border-neutral-300 text-sm" />
          <input type="time" value={bStart} onChange={(e) => setBStart(e.target.value)} className="px-3 py-2 rounded-xl border border-neutral-300 text-sm" />
          <input type="time" value={bEnd} onChange={(e) => setBEnd(e.target.value)} className="px-3 py-2 rounded-xl border border-neutral-300 text-sm" />
          <select value={bTipo} onChange={(e) => setBTipo(e.target.value as typeof bTipo)} className="px-3 py-2 rounded-xl border border-neutral-300 text-sm">
            <option value="MANTENIMIENTO">Mantenimiento</option>
            <option value="REPARACION">Reparación</option>
            <option value="EVENTO">Evento</option>
            <option value="CIERRE">Cierre</option>
          </select>
          <input type="text" required placeholder="Motivo" value={bMotivo} onChange={(e) => setBMotivo(e.target.value)} className="px-3 py-2 rounded-xl border border-neutral-300 text-sm" />
          <button type="submit" className="px-4 py-2 rounded-xl bg-black text-white text-sm font-bold cursor-pointer">
            Bloquear
          </button>
        </form>

        <div className="divide-y divide-neutral-100 text-sm">
          {blocks.map((b) => (
            <div key={b.id} className="py-2.5 flex items-center justify-between">
              <div>
                <p className="font-bold">{b.fecha} ({formatTimeShort(b.horaInicio)} - {formatTimeShort(b.horaFin)}) · {b.tipo}</p>
                <p className="text-xs text-[#525252]">{b.motivo}</p>
              </div>
              {b.activo ? (
                <button
                  type="button"
                  onClick={() => void handleDeactivateBlock(b.id)}
                  className="px-3 py-1 rounded-lg border border-rose-300 text-rose-700 text-xs font-bold cursor-pointer"
                >
                  Desactivar
                </button>
              ) : (
                <span className="text-xs text-[#525252]">Inactivo</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
