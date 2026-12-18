import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { confirmEmail, resendCode } from '../../services/authApi';

const localDevelopment = import.meta.env.DEV && import.meta.env.VITE_HALO_LOCAL === '1';

export default function VerifyEmailPage() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState(state?.email || '');
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      await confirmEmail(email.trim(), code);
      navigate('/login', { replace: true });
    } catch {
      setMessage('Código inválido o vencido.');
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setBusy(true);
    try {
      await resendCode(email.trim());
      setMessage('Si la cuenta está pendiente, recibirás un código.');
    } catch {
      setMessage('No se pudo solicitar otro código.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-primary-bg">
      <form onSubmit={submit} className="w-full max-w-md glass-premium rounded-3xl p-8 space-y-4">
        <h1 className="text-2xl font-bold">Verificar correo</h1>
        <label className="block">Correo
          <input className="block w-full border rounded-lg p-3" type="email" required value={email}
            onChange={(event) => setEmail(event.target.value)} />
        </label>
        <label className="block">Código de verificación
          <input className="block w-full border rounded-lg p-3" inputMode="numeric" autoComplete="one-time-code"
            pattern="[0-9]{6}" maxLength={6} required value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))} />
        </label>
        {message && <p role="alert">{message}</p>}
        <button className="rounded-lg bg-primary text-white px-4 py-2" disabled={busy}>Confirmar</button>
        <button type="button" className="block text-primary" disabled={busy || !email.includes('@')} onClick={() => { void resend(); }}>
          Reenviar código
        </button>
        {localDevelopment && (
          <p className="text-sm text-text-secondary">
            En una instalación local sin envío de correo configurado, busca el código en la
            terminal o en el registro del servidor.
          </p>
        )}
        <Link to="/login" className="block text-primary">Volver al inicio de sesión</Link>
      </form>
    </main>
  );
}
