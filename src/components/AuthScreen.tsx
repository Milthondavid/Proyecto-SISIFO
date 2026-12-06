import { FormEvent, useState } from 'react';
import { Cloud, LockKeyhole, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AuthScreen() {
  const { configured, signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setMessage('');
    setBusy(true);
    const result = mode === 'login' ? await signIn(email, password) : await signUp(email, password);
    setBusy(false);
    setMessage(result.error ?? (mode === 'signup' ? 'Revisa tu correo para confirmar la cuenta.' : ''));
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-card__brand"><span><Cloud size={20} /></span><strong>Sísifo</strong></div>
        <p className="eyebrow">Sincronización segura</p>
        <h1>{mode === 'login' ? 'Tus datos, en todos tus dispositivos.' : 'Crea tu cuenta de Sísifo.'}</h1>
        <p className="auth-card__copy">Inicia sesión para sincronizar finanzas, hábitos, tareas, rutinas y metas entre tu celular y tu laptop.</p>
        {!configured ? (
          <p className="form-error">Falta configurar la conexión con Supabase.</p>
        ) : (
          <form className="auth-form" onSubmit={submit}>
            <label><span>Correo electrónico</span><div className="input-with-icon"><Mail size={17} /><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" /></div></label>
            <label><span>Contraseña</span><div className="input-with-icon"><LockKeyhole size={17} /><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={6} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></div></label>
            <button className="button button--primary auth-form__submit" type="submit" disabled={busy}>{busy ? 'Procesando…' : mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}</button>
            {message && <p className={message.includes('Revisa') ? 'form-success' : 'form-error'}>{message}</p>}
          </form>
        )}
        <button className="button button--ghost auth-card__switch" type="button" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setMessage(''); }}>
          {mode === 'login' ? 'Crear una cuenta nueva' : 'Ya tengo una cuenta'}
        </button>
      </section>
    </main>
  );
}
