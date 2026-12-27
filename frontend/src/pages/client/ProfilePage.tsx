import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Save } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Booking } from '../../types';
import { StatusBadge } from '../../components/StatusBadge';
import { extractErrorMessage, formatCOP, formatTimeShort } from '../../utils/format';

export function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [nombreCompleto, setNombreCompleto] = useState(user?.nombreCompleto || '');
  const [telefono, setTelefono] = useState(user?.telefono || '');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    void api.get<Booking[]>('/reservas/mis-reservas').then((r) => setBookings(r.data));
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      await api.put('/usuarios/me', { nombreCompleto, telefono });
      await refreshUser();
      setMessage('Perfil actualizado correctamente.');
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-black text-black uppercase tracking-tight">Mi perfil</h1>

      {message && <div className="p-3 rounded-xl bg-[#F3F3F3] border border-black text-black text-sm font-semibold">{message}</div>}
      {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}

      <div className="grid lg:grid-cols-2 gap-6">
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-4 h-fit">
          <h2 className="text-lg font-extrabold uppercase">Datos personales</h2>
          <div>
            <label className="block text-sm font-semibold text-[#171717] mb-1">Correo electrónico</label>
            <input
              type="email"
              disabled
              value={user?.email || ''}
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 bg-[#F3F3F3] text-[#525252] text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#171717] mb-1">Nombre completo</label>
            <input
              type="text"
              required
              minLength={3}
              value={nombreCompleto}
              onChange={(e) => setNombreCompleto(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#171717] mb-1">Teléfono</label>
            <input
              type="tel"
              required
              minLength={7}
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-black hover:bg-[#171717] text-white text-sm font-bold cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Guardar cambios</span>
          </button>
        </form>

        <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold uppercase">Mis reservas ({bookings.length})</h2>
            <Link to="/cliente/mis-reservas" className="text-xs font-bold text-black hover:underline">
              Gestionar →
            </Link>
          </div>
          {bookings.length === 0 ? (
            <p className="text-sm text-[#525252]">Aún no tienes reservas registradas.</p>
          ) : (
            <div className="space-y-2.5">
              {bookings.slice(0, 6).map((b) => (
                <div key={b.id} className="p-3.5 rounded-xl bg-[#F3F3F3] border border-neutral-200 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-bold text-black">{b.codigoReserva} · {b.canchaModalidad}</p>
                    <p className="text-[#525252]">
                      {b.fecha} · {formatTimeShort(b.horaInicio)} - {formatTimeShort(b.horaFin)} · {formatCOP(b.precioAplicado)}
                    </p>
                  </div>
                  <StatusBadge status={b.estado} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
