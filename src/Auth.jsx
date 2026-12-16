import { useState } from 'react';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { api } from './api.js';
import { Brand } from './Brand.jsx';

export function Auth({ register }) {
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  const params = new URLSearchParams(location.search);
  async function submit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      await api(register ? '/auth/register' : '/auth/login', 'POST', values);
      const next = params.get('next');
      location.replace(/^\/projects\/[a-f0-9]{24}$/i.test(next) ? next : '/dashboard');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  return <main className="center wash">
    <Brand/>
    <form className="panel auth stack" onSubmit={submit}>
      <h1>{register ? 'Create your account' : 'Welcome back'}</h1>
      {params.has('expired') && <p role="status">Your session expired. Please log in again.</p>}
      {register && <label>Display name<input required name="displayName" maxLength={100} pattern=".*\S.*" autoComplete="name"/></label>}
      <label>Email address<input required name="email" type="email" autoComplete="email" maxLength={254}/></label>
      <div><label htmlFor="password">Password</label><div className="password">
        <input required id="password" name="password" type={visible ? 'text' : 'password'} minLength={8} maxLength={128}
          aria-describedby={register ? 'password-hint' : undefined}
          autoComplete={register ? 'new-password' : 'current-password'}/>
        <button type="button" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(!visible)}>
          {visible ? <EyeOff/> : <Eye/>}
        </button>
      </div>{register && <small id="password-hint">Use at least 8 characters.</small>}</div>
      {error && <p role="alert">{error}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Log in'}<ArrowRight/></button>
      <p className="text-center">{register ? 'Already have an account?' : 'New to CanvasX?'}{' '}
        <a className="link" href={register ? '/login' : '/register'}>{register ? 'Log in' : 'Create an account'}</a>
      </p>
    </form>
  </main>;
}
