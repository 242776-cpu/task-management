import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { updateProfileApi } from '../../api/userApi';
import { User, Mail, Lock, CheckCircle, AlertCircle, Loader2, Shield } from 'lucide-react';

export function ProfilePage() {
  const { user, setActiveUser } = useAuth();
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [wrongPasswordModal, setWrongPasswordModal] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setWrongPasswordModal(null);

    if (newPassword && (newPassword.length < 8 || !/^(?=.*[A-Za-z])(?=.*\d).+$/.test(newPassword))) {
      setErrorMsg('New password must be at least 8 characters and include a letter and a number.');
      return;
    }

    if (newPassword && newPassword !== confirmPassword) {
      setErrorMsg('New password and confirmation do not match.');
      return;
    }

    if (newPassword && !currentPassword) {
      setErrorMsg('Current password is required to set a new password.');
      return;
    }

    setIsSubmitting(true);

    try {
      const updatedUser = await updateProfileApi({
        name: name.trim(),
        email: isAdmin ? email.trim().toLowerCase() : undefined,
        currentPassword: currentPassword || undefined,
        newPassword: newPassword || undefined,
      });

      // Keep the current authenticated session & role intact
      setActiveUser(updatedUser);

      setSuccessMsg('Profile updated successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Failed to update profile.';
      setErrorMsg(msg);
      if (String(msg).toLowerCase().includes('current password')) {
        setWrongPasswordModal('Please enter the correct current password.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '11px 14px 11px 40px',
    background: 'var(--bg-input)',
    border: '1px solid var(--border)',
    borderRadius: 10,
    boxShadow: 'var(--neu-inset-sm)',
    color: 'var(--text-primary)',
    fontSize: 14,
    fontFamily: 'var(--font)',
    outline: 'none',
    boxSizing: 'border-box'
  };

  return (
    <div style={{ padding: '0 0 40px' }}>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: -0.5, display: 'flex', alignItems: 'center', gap: 10 }}>
          <Shield size={24} color="var(--accent)" /> Account Settings
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 4 }}>
          Update your profile details and security credentials
        </p>
      </div>

      {/* Main Form Card */}
      <div className="neu-card" style={{ padding: 32 }}>
        {/* Alerts */}
        {errorMsg && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '12px 16px', borderRadius: 10, marginBottom: 24,
            background: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.3)',
            color: '#ef4444', fontSize: 13
          }}>
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '12px 16px', borderRadius: 10, marginBottom: 24,
            background: 'rgba(34, 197, 94, 0.12)', border: '1px solid rgba(34, 197, 94, 0.3)',
            color: '#22c55e', fontSize: 13
          }}>
            <CheckCircle size={16} style={{ flexShrink: 0 }} />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* User Info Section */}
          <div style={{ marginBottom: 24 }}>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>
              DISPLAY NAME
            </label>
            <div style={{ position: 'relative' }}>
              <User size={16} color="var(--text-muted)" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Enter your name"
                required
                style={inputStyle}
              />
            </div>
          </div>

          <div style={{ marginBottom: 28 }}>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>
              EMAIL ADDRESS {!isAdmin && <span style={{ textTransform: 'none', fontWeight: 500, color: 'var(--text-muted)' }}>(Locked for non-admin)</span>}
            </label>
            <div style={{ position: 'relative' }}>
              <Mail size={16} color="var(--text-muted)" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="email@company.com"
                required
                disabled={!isAdmin}
                style={{
                  ...inputStyle,
                  ...(!isAdmin ? { opacity: 0.6, cursor: 'not-allowed', background: 'rgba(0,0,0,0.2)' } : {})
                }}
              />
            </div>
          </div>

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 24, marginBottom: 24 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 6, color: 'var(--text-primary)' }}>
              Change Password
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: 12, marginBottom: 20 }}>
              Leave blank if you don't want to change your password.
            </p>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>
                CURRENT PASSWORD
              </label>
              <div style={{ position: 'relative' }}>
                <Lock size={16} color="var(--text-muted)" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="password"
                  value={currentPassword}
                  onChange={e => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  style={inputStyle}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>
                  NEW PASSWORD
                </label>
                <div style={{ position: 'relative' }}>
                  <Lock size={16} color="var(--text-muted)" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="password"
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    style={inputStyle}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>
                  CONFIRM NEW PASSWORD
                </label>
                <div style={{ position: 'relative' }}>
                  <Lock size={16} color="var(--text-muted)" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    style={inputStyle}
                  />
                </div>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            style={{
              padding: '12px 24px', borderRadius: 10,
              background: 'var(--accent)', border: 'none',
              color: 'white', fontSize: 14, fontWeight: 700,
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              boxShadow: '0 4px 14px rgba(99,102,241,0.35)', transition: 'all 0.15s'
            }}
          >
            {isSubmitting ? (
              <><Loader2 size={16} style={{ animation: 'spin 0.8s linear infinite' }} /> Saving...</>
            ) : (
              'Save Changes'
            )}
          </button>
        </form>
      </div>

      {wrongPasswordModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Incorrect Password"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10050,
            background: 'var(--bg-overlay)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <div className="neu-card" style={{ width: '100%', maxWidth: 380, padding: 26, textAlign: 'center' }}>
            <div
              style={{
                width: 46,
                height: 46,
                borderRadius: 'var(--radius-sm)',
                background: 'var(--red-light)',
                color: 'var(--red)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 14,
              }}
            >
              <AlertCircle size={22} />
            </div>
            <h2 style={{ fontSize: 17, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>
              Incorrect Password
            </h2>
            <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginBottom: 20 }}>
              {wrongPasswordModal}
            </p>
            <button
              type="button"
              onClick={() => setWrongPasswordModal(null)}
              className="neu-btn-primary"
              style={{ width: '100%', padding: '10px 16px', fontSize: 13.5 }}
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
