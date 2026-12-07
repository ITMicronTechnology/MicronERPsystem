import { FormEvent, useState } from 'react';
<<<<<<< HEAD
import { useNavigate, Navigate, useSearchParams } from 'react-router-dom';
=======
import { useNavigate, Navigate } from 'react-router-dom';
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
import { post } from '../api/client';
import { LoginResponse, homePathFor } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import logoMark from '../assests/logo_red.png';
import logoWhite from '../assests/logo_white.png';

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
<<<<<<< HEAD
  // Set by the API client when it sees a 401 and clears the stored session.
  const [params] = useSearchParams();
  const expired = params.get('expired') === '1';
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

  if (user) return <Navigate to={homePathFor(user.role)} replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await post<LoginResponse>('/api/auth/login', { username, password });
      login(res);
      navigate(homePathFor(res.role), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: '#E4E4E4',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24
    }}>
      <style>{`
        @media (max-width: 640px) {
          .login-outer-card {
            flex-direction: column !important;
            min-height: auto !important;
            max-width: 420px !important;
          }
          .login-left-panel {
            flex: 0 0 auto !important;
            width: 100% !important;
            padding: 20px !important;
          }
          .login-left-panel img {
            width: 34% !important;
            max-width: 140px !important;
          }
          .login-right-panel {
            flex: 0 0 auto !important;
            width: 100% !important;
            padding: 28px 22px !important;
          }
        }
      `}</style>

      {/* Single popup card: red stroke around the whole outer card */}
      <div className="login-outer-card" style={{
        display: 'flex',
        width: '100%',
        maxWidth: 810,
        minHeight: 470,
        borderRadius: 16,
        border: '2px solid #E8191A',
        overflow: 'hidden',
        background: '#fff',
        boxShadow: '0 10px 30px rgba(0,0,0,0.08)'
      }}>
        {/* Left half: red panel */}
        <div className="login-left-panel" style={{
          flex: '0 0 50%',
          background: '#E8191A',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24
        }}>
          <img src={logoWhite} alt="Micron" style={{ width: '68%', maxWidth: 300, height: 'auto' }} />
        </div>

        {/* Right half: sign in form */}
        <form onSubmit={submit} className="login-right-panel" style={{
          flex: '0 0 50%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '40px 56px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'center', marginBottom: 28 }}>
            <img src={logoMark} alt="Micron logo" style={{ width: 40, height: 40 }} />
            <div>
              <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: 0.3, color: '#1A1A1A', lineHeight: 1.1 }}>MICRON</div>
              <div style={{ fontSize: 9.2, fontWeight: 600, color: '#4A4A4A', letterSpacing: 0.2 }}>Technology Holdings (Pvt) Ltd</div>
            </div>
          </div>

          <h1 style={{ textAlign: 'center', fontSize: 20, fontWeight: 700, margin: '0 0 10px', color: '#1A1A1A' }}>Sign In</h1>
          <p style={{ textAlign: 'center', fontSize: 13, color: '#8A8A8A', margin: '0 0 22px' }}>
            Welcome back ! Please enter your details
          </p>

<<<<<<< HEAD
          {expired && !error && (
            <div className="error" style={{ marginBottom: 14 }}>
              Your session has expired. Please sign in again.
            </div>
          )}
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
          {error && <div className="error" style={{ marginBottom: 14 }}>{error}</div>}

          <div style={{ marginBottom: 14 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#4A4A4A', marginBottom: 6 }}>User Name</label>
            <input
              value={username}
              onChange={e => setUsername(e.target.value)}
              autoFocus
              required
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '10px 14px',
                borderRadius: 20,
                border: '1px solid #DDD',
                fontSize: 14,
                outline: 'none'
              }}
            />
          </div>

          <div style={{ marginBottom: 22 }}>
  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#4A4A4A', marginBottom: 6 }}>Password</label>
  <div style={{ position: 'relative' }}>
    <input
      type={showPassword ? 'text' : 'password'}
      value={password}
      onChange={e => setPassword(e.target.value)}
      required
      style={{
        width: '100%',
        boxSizing: 'border-box',
        padding: '10px 44px 10px 14px',
        borderRadius: 20,
        border: '1px solid #DDD',
        fontSize: 14,
        outline: 'none'
      }}
    />
    <button
      type="button"
      onClick={() => setShowPassword(s => !s)}
      aria-label={showPassword ? 'Hide password' : 'Show password'}
      style={{
        position: 'absolute',
        right: 12,
        top: '50%',
        transform: 'translateY(-50%)',
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        padding: 4,
        display: 'flex',
        alignItems: 'center',
        color: '#8A8A8A'
      }}
    >
      {showPassword ? (
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
          <line x1="1" y1="1" x2="23" y2="23" />
        </svg>
      ) : (
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      )}
    </button>
  </div>
</div>

          <button
            disabled={loading}
            style={{
              width: '100%',
              padding: '12px 0',
              borderRadius: 24,
              border: 'none',
              background: '#E8191A',
              color: '#fff',
              fontSize: 15,
              fontWeight: 700,
              cursor: loading ? 'default' : 'pointer',
              opacity: loading ? 0.75 : 1
            }}
          >
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}