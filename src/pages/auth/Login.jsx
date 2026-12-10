import { useState } from 'react';
import { RiEyeLine, RiEyeOffLine } from '@remixicon/react';
import Button from '../../components/common/Button';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  DEMO_ACCOUNTS,
  ROLES,
  getSession,
  homePathFor,
  login,
} from '../../services/authService';

const TABS = [
  { role: ROLES.TENANT, label: 'Penghuni' },
  { role: ROLES.OWNER, label: 'Pemilik' },
];

export default function Login() {
  const navigate = useNavigate();
  const [role, setRole] = useState(ROLES.TENANT);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const session = getSession();
  if (session) return <Navigate to={homePathFor(session.role)} replace />;

  const demo = DEMO_ACCOUNTS.find((a) => a.role === role);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Isi email dan kata sandi terlebih dahulu.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const result = await login({ email, password, role });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      navigate(homePathFor(result.user.role), { replace: true });
    } finally {
      setSubmitting(false);
    }
  }

  function changeRole(nextRole) {
    setRole(nextRole);
    setError('');
  }

  return (
    <div className="auth-card">
      <Link to="/" className="auth-back">‹ Kembali ke beranda</Link>
      <div className="auth-brand">KostKu</div>
      <h1 className="auth-title">Masuk ke akunmu</h1>
      <p className="auth-subtitle">Pilih peran, lalu masuk dengan email dan kata sandi.</p>

      <hr className="auth-divider" />

      <div className="role-tabs" role="tablist" aria-label="Pilih peran">
        {TABS.map((tab) => (
          <button
            key={tab.role}
            type="button"
            role="tab"
            aria-selected={role === tab.role}
            className={`role-tab ${role === tab.role ? 'active' : ''}`}
            onClick={() => changeRole(tab.role)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="email">Email</label>
          <div className="field-input">
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="nama@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="password">Kata sandi</label>
          <div className="field-input">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Masukkan kata sandi"
              className="has-toggle"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              className="toggle-visibility"
              aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
              onClick={() => setShowPassword((v) => !v)}
            >
              {showPassword ? <RiEyeOffLine size={20} /> : <RiEyeLine size={20} />}
            </button>
          </div>
        </div>

        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        <Button type="submit" block disabled={submitting}>
          {submitting
            ? 'Memverifikasi...'
            : `Masuk sebagai ${role === ROLES.OWNER ? 'Pemilik' : 'Penghuni'}`}
        </Button>
      </form>

      {demo && (
        <div className="demo-hint">
          <strong>Akun demo {role === ROLES.OWNER ? 'pemilik' : 'penghuni'}</strong>
          <br />
          Email: {demo.email}
          <br />
          Kata sandi: {demo.password}
        </div>
      )}
    </div>
  );
}
