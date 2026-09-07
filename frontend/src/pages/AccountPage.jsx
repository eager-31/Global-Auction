import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { useAuth } from '../context/AuthContext.jsx';
import { login as loginRequest, register as registerRequest } from '../services/authService.js';

function ProfileView() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="rounded-2xl border border-hair bg-surface p-9">
      <h1 className="mb-1 text-[1.9rem]">Your account</h1>
      <p className="mb-6 text-[13.5px] text-ink-mute">Signed in to GlobalAuction.</p>

      {[
        ['Username', user.username],
        ['Email', user.email],
        ['User ID', user.id],
      ].map(([label, value]) => (
        <div
          key={label}
          className="flex justify-between border-b border-hair py-3 text-[14px]"
        >
          <span className="text-ink-mute">{label}</span>
          <span>{value}</span>
        </div>
      ))}

      <div className="mt-6 flex gap-2.5">
        <button type="button" className="btn btn-solid" onClick={() => navigate('/sell')}>
          List an item
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            logout();
            navigate('/');
          }}
        >
          Sign out
        </button>
      </div>
    </div>
  );
}

function Field({ label, ...props }) {
  return (
    <div className="mb-4">
      <label className="mb-1.5 block text-[11px] uppercase tracking-[0.12em] text-ink-mute">
        {label}
      </label>
      <input className="field-input" {...props} />
    </div>
  );
}

function AuthView() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [tab, setTab] = useState(params.get('tab') === 'register' ? 'register' : 'login');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const redirectAfterAuth = () => {
    const next = params.get('next');
    navigate(next ? decodeURIComponent(next) : '/', { replace: true });
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const form = new FormData(e.currentTarget);
    try {
      const payload = Object.fromEntries(form);
      const { token, user } =
        tab === 'login' ? await loginRequest(payload) : await registerRequest(payload);
      login(token, user);
      redirectAfterAuth();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-hair bg-surface p-9">
      <h1 className="mb-1 text-[1.9rem]">Welcome</h1>
      <p className="mb-6 text-[13.5px] text-ink-mute">
        Sign in or create an account to bid and sell.
      </p>

      <div className="mb-6 flex gap-1 rounded-lg border border-hair p-1">
        {['login', 'register'].map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setTab(key);
              setError('');
            }}
            className={`flex-1 rounded-md py-2.5 text-[13px] transition-colors ${
              tab === key ? 'bg-surface-2 text-ink' : 'text-ink-dim'
            }`}
          >
            {key === 'login' ? 'Sign in' : 'Register'}
          </button>
        ))}
      </div>

      <form onSubmit={submit} key={tab}>
        {tab === 'register' && (
          <Field label="Username" name="username" type="text" minLength={2} required />
        )}
        <Field label="Email" name="email" type="email" required />
        <Field
          label="Password"
          name="password"
          type="password"
          minLength={tab === 'register' ? 6 : undefined}
          required
        />
        <button type="submit" disabled={busy} className="btn btn-solid btn-block">
          {busy ? 'Please wait…' : tab === 'login' ? 'Sign in' : 'Create account'}
        </button>
        {error && <div className="mt-3 text-[12.5px] text-danger">{error}</div>}
      </form>
    </div>
  );
}

export default function AccountPage() {
  const { isAuthenticated } = useAuth();
  return (
    <div className="mx-auto my-16 max-w-[440px] px-4 sm:my-24">
      {isAuthenticated ? <ProfileView /> : <AuthView />}
    </div>
  );
}
