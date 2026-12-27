import { FormEvent, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { api } from '../../services/api';
import { extractErrorMessage } from '../../utils/format';
import { BRAND_NAME } from '../../utils/brand';
import { JuventusLogo } from '../../components/JuventusLogo';
import { PasswordInput } from '../../components/PasswordInput';

export function ForgotPasswordPage() {
  const [searchParams] = useSearchParams();
  const tokenFromUrl = searchParams.get('token') || '';

  const [email, setEmail] = useState('');
  const [token, setToken] = useState(tokenFromUrl);
  const [newPassword, setNewPassword] = useState('');
  const [step, setStep] = useState<'request' | 'reset'>(tokenFromUrl ? 'reset' : 'request');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (tokenFromUrl) {
      setToken(tokenFromUrl);
      setStep('reset');
    }
  }, [tokenFromUrl]);

  const handleRequest = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      const { data } = await api.post<{ message: string }>('/auth/forgot-password', { email });
      setMessage(data.message);
      setStep('reset');
    } catch (err) {
      setError(extractErrorMessage(err, 'No se pudo enviar el correo de recuperación.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      const { data } = await api.post<{ message: string }>('/auth/reset-password', { token, newPassword });
      setMessage(data.message);
    } catch (err) {
      setError(extractErrorMessage(err, 'No se pudo restablecer la contraseña.'));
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
          <h1 className="text-2xl font-black text-black uppercase tracking-tight pt-1">
            {step === 'request' ? 'Recuperar contraseña' : 'Nueva contraseña'}
          </h1>
        </div>

        {message && (
          <div className="p-3 rounded-xl bg-[#F3F3F3] border border-black text-black text-sm font-medium">
            {message}
          </div>
        )}
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {error}
          </div>
        )}

        {step === 'request' ? (
          <form onSubmit={handleRequest} className="space-y-4">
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
            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-black hover:bg-[#171717] text-white font-bold transition disabled:opacity-60 cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
              <span>{submitting ? 'Enviando...' : 'Enviar enlace de recuperación'}</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleReset} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-[#171717] mb-1.5">Token de recuperación</label>
              <input
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 focus:border-black focus:ring-2 focus:ring-black/15 outline-none"
              />
            </div>
            <PasswordInput
              label="Nueva contraseña (mín. 8 caracteres)"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-black hover:bg-[#171717] text-white font-bold transition disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Actualizando...' : 'Actualizar contraseña'}
            </button>
          </form>
        )}

        <p className="text-sm text-center">
          <Link to="/login" className="text-black hover:underline font-semibold">
            Volver a iniciar sesión
          </Link>
        </p>
      </div>
    </div>
  );
}
