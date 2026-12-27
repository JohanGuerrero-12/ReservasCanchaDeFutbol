import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { UserSummary } from '../../types';
import { extractErrorMessage } from '../../utils/format';
import { BRAND_NAME } from '../../utils/brand';
import { JuventusLogo } from '../../components/JuventusLogo';
import { PasswordInput } from '../../components/PasswordInput';

export function RegisterPage() {
  const navigate = useNavigate();
  const { loginWithToken } = useAuth();
  const [nombreCompleto, setNombreCompleto] = useState('');
  const [email, setEmail] = useState('');
  const [telefono, setTelefono] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post<{ token: string; user: UserSummary }>('/auth/register', {
        nombreCompleto,
        email,
        telefono,
        password,
      });
      loginWithToken(data.token, data.user);
      navigate('/cliente');
    } catch (err) {
      setError(extractErrorMessage(err, 'No se pudo completar el registro.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl border border-neutral-200 shadow-2xl p-8 space-y-6">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex flex-col items-center gap-2 text-black font-black text-base">
            <JuventusLogo variant="dark" className="w-12 h-12" />
            <span>{BRAND_NAME}</span>
          </Link>
          <h1 className="text-2xl font-black text-black uppercase tracking-tight pt-1">Crear cuenta</h1>
          <p className="text-sm text-[#525252]">Regístrate para reservar tu cancha en línea</p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-[#171717] mb-1.5">Nombre completo</label>
            <input
              type="text"
              required
              minLength={3}
              value={nombreCompleto}
              onChange={(e) => setNombreCompleto(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 focus:border-black focus:ring-2 focus:ring-black/15 outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#171717] mb-1.5">Correo electrónico</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 focus:border-black focus:ring-2 focus:ring-black/15 outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#171717] mb-1.5">Teléfono</label>
            <input
              type="tel"
              required
              minLength={7}
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 focus:border-black focus:ring-2 focus:ring-black/15 outline-none"
              placeholder="3001234567"
            />
          </div>

          <PasswordInput
            label="Contraseña (mín. 8 caracteres)"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <button
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-black hover:bg-[#171717] text-white font-bold transition disabled:opacity-60 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>{submitting ? 'Registrando...' : 'Registrarse'}</span>
          </button>
        </form>

        <p className="text-sm text-center text-[#525252]">
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" className="text-black hover:underline font-bold">
            Inicia sesión
          </Link>
        </p>
      </div>
    </div>
  );
}
