import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Moon,
  Shield,
  Sun,
  TrendingUp,
  UserRound,
  Users,
} from 'lucide-react';
import { registerApi } from '../../api/authApi';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

export function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (name.trim().length < 2) return setError('Please enter your full name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Please enter a valid email address.');
    if (password.length < 8) return setError('Password must contain at least 8 characters.');

    setBusy(true);
    try {
      const result = await registerApi({ name: name.trim(), email: email.trim(), password });
      login(result.token, result.user);
      navigate('/', { replace: true });
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{
      minHeight: '100vh',
      width: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '32px 24px',
      background: 'var(--bg-base)',
      color: 'var(--text-primary)',
      position: 'relative',
    }}>
      <button
        type="button"
        onClick={toggleTheme}
        className="topbar-btn"
        aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
        title={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
        style={{ position: 'absolute', top: 20, right: 20, zIndex: 10 }}
      >
        {resolvedTheme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
      </button>

      {/* Split Neumorphic Auth Container */}
      <div
        className="neu-card"
        style={{
          width: '100%',
          maxWidth: 980,
          minHeight: 560,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          borderRadius: 'var(--radius-xl)',
          overflow: 'hidden',
        }}
      >
        {/* Left Visual Brand Panel */}
        <div
          style={{
            position: 'relative',
            backgroundImage: 'linear-gradient(180deg, rgba(15, 19, 34, 0.62) 0%, rgba(15, 19, 34, 0.88) 100%), url("/workspace-desk.png")',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            padding: '44px 40px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            minHeight: 480,
            borderRight: '1px solid var(--border)',
          }}
        >
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 40,
              height: 40,
              borderRadius: 'var(--radius-sm)',
              background: '#ffffff',
              padding: 5,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 6px 20px rgba(0, 0, 0, 0.35)',
              flexShrink: 0,
            }}>
              <img src="/evernest-logo.png" alt="Evernest Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            </div>
            <div>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#ffffff', letterSpacing: '-0.4px', lineHeight: 1.1 }}>
                Evernest
              </div>
              <div style={{ fontSize: 11.5, color: '#a5b4fc', fontWeight: 600 }}>
                Workspace Portal
              </div>
            </div>
          </div>

          <div style={{ margin: 'auto 0', padding: '24px 0' }}>
            <h1 style={{ fontSize: 34, fontWeight: 800, lineHeight: 1.2, letterSpacing: '-0.7px', color: '#ffffff', marginBottom: 24 }}>
              Join your
              <span style={{ display: 'block', color: '#a5b4fc' }}>Evernest Team</span>
            </h1>

            <div style={{
              background: 'rgba(18, 22, 38, 0.72)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(165, 180, 252, 0.28)',
              borderRadius: 'var(--radius-md)',
              padding: '14px 18px',
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              marginBottom: 26,
            }}>
              <Shield size={20} color="#a5b4fc" style={{ flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#ffffff' }}>Unified Task Board</div>
                <div style={{ fontSize: 11.5, color: 'rgba(255, 255, 255, 0.72)', marginTop: 2 }}>
                  Track assignments, deadlines, and department progress
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(99, 102, 241, 0.24)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Lock size={15} color="#a5b4fc" />
                </div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#ffffff' }}>Protected</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(168, 85, 247, 0.24)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Users size={15} color="#d8b4fe" />
                </div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#ffffff' }}>Team Sync</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(34, 197, 94, 0.24)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <TrendingUp size={15} color="#86efac" />
                </div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#ffffff' }}>Analytics</div>
              </div>
            </div>
          </div>

          <div style={{ fontSize: 11.5, color: 'rgba(255, 255, 255, 0.55)' }}>
            Evernest Task Management
          </div>
        </div>

        {/* Right Neumorphic Form Panel */}
        <div style={{
          padding: '38px 34px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--bg-base)',
        }}>
          <section
            className="neu-card"
            style={{
              width: '100%',
              maxWidth: 410,
              padding: '34px 30px',
              borderRadius: 'var(--radius-lg)',
            }}
          >
            <div style={{ textAlign: 'center', marginBottom: 24 }}>
              <div
                className="neu-card"
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 'var(--radius-sm)',
                  padding: 5,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 12,
                }}
              >
                <img src="/evernest-logo.png" alt="Evernest" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
              </div>
              <h2 style={{ margin: '0 0 4px', fontSize: 22, fontWeight: 800, color: 'var(--text-primary)' }}>
                Create Account
              </h2>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 12.5 }}>
                Get started with Evernest Workspace
              </p>
            </div>

            {error && (
              <div role="alert" className="neu-alert-error" style={{ marginBottom: 16 }}>
                <AlertCircle size={16} style={{ flexShrink: 0 }} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <label htmlFor="reg-name" style={{ display: 'block', marginBottom: 6, fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)' }}>
                Full name
              </label>
              <div style={{ position: 'relative', marginBottom: 15 }}>
                <UserRound size={16} color="var(--text-muted)" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                <input
                  id="reg-name"
                  required
                  minLength={2}
                  autoComplete="name"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Your name"
                  className="neu-input"
                  style={{ width: '100%', padding: '12px 14px 12px 42px', fontSize: 14 }}
                />
              </div>

              <label htmlFor="reg-email" style={{ display: 'block', marginBottom: 6, fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)' }}>
                Email address
              </label>
              <div style={{ position: 'relative', marginBottom: 15 }}>
                <Mail size={16} color="var(--text-muted)" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                <input
                  id="reg-email"
                  required
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="neu-input"
                  style={{ width: '100%', padding: '12px 14px 12px 42px', fontSize: 14 }}
                />
              </div>

              <label htmlFor="reg-password" style={{ display: 'block', marginBottom: 6, fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)' }}>
                Password
              </label>
              <div style={{ position: 'relative', marginBottom: 22 }}>
                <Lock size={16} color="var(--text-muted)" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                <input
                  id="reg-password"
                  required
                  minLength={8}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="neu-input"
                  style={{ width: '100%', padding: '12px 42px 12px 42px', fontSize: 14 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    right: 12,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    padding: 4,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              <button
                disabled={busy}
                type="submit"
                className="neu-btn-primary"
                style={{ width: '100%', padding: 13, fontWeight: 700, fontSize: 14, cursor: busy ? 'wait' : 'pointer' }}
              >
                {busy ? (
                  <><Loader2 size={17} style={{ animation: 'spin 0.8s linear infinite' }} /> Creating account...</>
                ) : (
                  <>Create Account <ArrowRight size={16} /></>
                )}
              </button>
            </form>

            <p style={{ margin: '20px 0 0', textAlign: 'center', fontSize: 12.5, color: 'var(--text-secondary)' }}>
              Already have an account?{' '}
              <Link to="/login" style={{ color: 'var(--text-accent)', fontWeight: 600, textDecoration: 'none' }}>
                Sign in
              </Link>
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
