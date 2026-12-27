import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { UserSummary } from '../../types';
import { extractErrorMessage } from '../../utils/format';
import { BRAND_NAME } from '../../utils/brand';
import { JuventusLogo } from '../../components/JuventusLogo';
import { PasswordInput } from '../../components/PasswordInput';

export function LoginPage() {
  const navigate = useNavigate();
  const { loginWithToken } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { data } = await api.post<{ token: string; user: UserSummary }>('/auth/login', {
        email,
        password,
      });
      loginWithToken(data.token, data.user);
      navigate(data.user.rol === 'ADMIN' ? '/admin' : '/cliente');
    } catch (err) {
      setError(extractErrorMessage(err, 'No se pudo iniciar sesión.'));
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
          <h1 className="text-2xl font-black text-black uppercase tracking-tight pt-1">Iniciar sesión</h1>
          <p className="text-sm text-[#525252]">Ingresa con tu correo electrónico y contraseña</p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-[#171717] mb-1.5">Correo electrónico</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 focus:border-black focus:ring-2 focus:ring-black/15 outline-none"
              placeholder="correo@ejemplo.com"
            />
          </div>

          <PasswordInput
            label="Contraseña"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />

          <button
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-black hover:bg-[#171717] text-white font-bold transition disabled:opacity-60 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>{submitting ? 'Ingresando...' : 'Ingresar'}</span>
          </button>
        </form>

        <div className="text-sm text-center space-y-2 text-[#525252]">
          <p>
            <Link to="/forgot-password" className="text-black hover:underline font-semibold">
              ¿Olvidaste tu contraseña?
            </Link>
          </p>
          <p>
            ¿No tienes cuenta?{' '}
            <Link to="/register" className="text-black hover:underline font-bold">
              Regístrate aquí
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
