import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { loginApi } from '../../api/authApi';
import {
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
  Shield,
  Lock,
  Users,
  TrendingUp,
  Mail,
  ArrowRight,
  Sun,
  Moon,
} from 'lucide-react';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { login } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Please enter both email and password.');
      return;
    }

    setError(null);
    setInfoMessage(null);
    setIsSubmitting(true);

    try {
      const data = await loginApi(email.trim(), password.trim());
      login(data.token, data.user);
      navigate('/');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = (e: React.MouseEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage('Please contact your workspace administrator to reset your password.');
  };

  return (
    <main style={{
      minHeight: '100vh',
      width: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--bg-base)',
      padding: '32px 24px',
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
          minHeight: 540,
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
              Welcome to
              <span style={{ display: 'block', color: '#a5b4fc' }}>Evernest Workspace</span>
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
                <div style={{ fontSize: 13, fontWeight: 700, color: '#ffffff' }}>Role-Based Workspace</div>
                <div style={{ fontSize: 11.5, color: 'rgba(255, 255, 255, 0.72)', marginTop: 2 }}>
                  Department tasks, team tracking, and AI insights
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
          <div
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
                <img src="/evernest-logo.png" alt="Evernest Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
              </div>

              <h2 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.3px', margin: 0 }}>
                Sign In
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: 12.5, marginTop: 4 }}>
                Access your Evernest workspace
              </p>
            </div>

            {error && (
              <div role="alert" className="neu-alert-error" style={{ marginBottom: 16 }}>
                <AlertCircle size={15} style={{ flexShrink: 0 }} />
                <span>{error}</span>
              </div>
            )}

            {infoMessage && (
              <div role="status" className="neu-alert-info" style={{ marginBottom: 16 }}>
                <span>{infoMessage}</span>
              </div>
            )}

            <form onSubmit={handleLogin}>
              <div style={{ marginBottom: 16 }}>
                <label
                  htmlFor="login-email"
                  style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}
                >
                  Email Address
                </label>
                <div style={{ position: 'relative' }}>
                  <Mail
                    size={16}
                    color="var(--text-muted)"
                    style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
                  />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="neu-input"
                    style={{ width: '100%', padding: '12px 14px 12px 42px', fontSize: 14 }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: 12 }}>
                <label
                  htmlFor="login-password"
                  style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}
                >
                  Password
                </label>
                <div style={{ position: 'relative' }}>
                  <Lock
                    size={16}
                    color="var(--text-muted)"
                    style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
                  />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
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
              </div>

              <div style={{ textAlign: 'right', marginBottom: 20 }}>
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-accent)',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                  }}
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="neu-btn-primary"
                style={{ width: '100%', padding: '13px', fontSize: 14, fontWeight: 700, cursor: isSubmitting ? 'not-allowed' : 'pointer' }}
              >
                {isSubmitting ? (
                  <><Loader2 size={18} style={{ animation: 'spin 0.8s linear infinite' }} /> Signing in...</>
                ) : (
                  <>Sign In to Workspace <ArrowRight size={16} /></>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}
