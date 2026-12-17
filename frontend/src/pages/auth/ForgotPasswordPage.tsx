import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, Shield } from 'lucide-react';
import { api } from '../../services/api';
import { extractErrorMessage } from '../../utils/format';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleRequest = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const { data } = await api.post<{ message: string }>('/auth/forgot-password', { email });
      setMessage(data.message);
      setStep('reset');
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleReset = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const { data } = await api.post<{ message: string }>('/auth/reset-password', { token, newPassword });
      setMessage(data.message);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div className="min-h-screen bg-emerald-950 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 space-y-6">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex items-center gap-2 text-emerald-700 font-bold text-xl">
            <Shield className="w-7 h-7" />
            <span>Arena Sintética</span>
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">Recuperar contraseña</h1>
        </div>

        {message && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">{message}</div>}
        {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}

        {step === 'request' ? (
          <form onSubmit={handleRequest} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Correo electrónico</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
              />
            </div>
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
              <span>Solicitar recuperación</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleReset} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Token de recuperación</label>
              <input
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Nueva contraseña</label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
            >
              Actualizar contraseña
            </button>
          </form>
        )}

        <p className="text-sm text-center">
          <Link to="/login" className="text-emerald-700 hover:underline font-medium">Volver a iniciar sesión</Link>
        </p>
      </div>
    </div>
  );
}
