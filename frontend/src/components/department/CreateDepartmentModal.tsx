import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createDepartmentApi } from '../../api/departmentApi';
import { X, Building, Loader2, AlertCircle, CheckCircle, Link, ImageOff } from 'lucide-react';

export function CreateDepartmentModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [iconUrl, setIconUrl] = useState('');
  const [imgValid, setImgValid] = useState<boolean | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const createDept = useMutation({
    mutationFn: ({ deptName, deptIconUrl }: { deptName: string; deptIconUrl?: string }) =>
      createDepartmentApi(deptName, deptIconUrl),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['departments'] });
    },
  });

  if (!open) return null;

  const handleClose = () => {
    setName('');
    setIconUrl('');
    setImgValid(null);
    setError('');
    setSuccess('');
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!name.trim()) {
      setError('Department name is required.');
      return;
    }

    try {
      await createDept.mutateAsync({
        deptName: name.trim(),
        deptIconUrl: iconUrl.trim() || undefined,
      });
      setSuccess(`Department "${name.trim()}" created successfully!`);
      setName('');
      setIconUrl('');
      setImgValid(null);
      setTimeout(() => {
        onClose();
        setSuccess('');
      }, 1500);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to create department.');
    }
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 1000,
      background: 'rgba(0,0,0,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20
    }}>
      <div style={{
        background: 'var(--bg-card)', border: '1px solid var(--border)',
        borderRadius: 20, padding: 32, width: '100%', maxWidth: 440,
        boxShadow: '0 25px 50px rgba(0,0,0,0.6)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
          <h2 style={{ fontSize: 18, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Building size={20} color="var(--accent)" /> Add Department
          </h2>
          <button onClick={handleClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
            <X size={20} />
          </button>
        </div>

        {error && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderRadius: 8, marginBottom: 16, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444', fontSize: 13 }}>
            <AlertCircle size={15} /> {error}
          </div>
        )}
        {success && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderRadius: 8, marginBottom: 16, background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)', color: '#22c55e', fontSize: 13 }}>
            <CheckCircle size={15} /> {success}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Department Name */}
          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>
              Department Name *
            </label>
            <input
              autoFocus
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Video Editing"
              style={{
                width: '100%', padding: '10px 14px', background: 'rgba(255,255,255,0.05)',
                border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)',
                fontSize: 14, fontFamily: 'var(--font)', outline: 'none', boxSizing: 'border-box'
              }}
            />
          </div>

          {/* Icon Image URL */}
          <div style={{ marginBottom: 24 }}>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>
              Icon Image URL <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(optional)</span>
            </label>

            {/* Preview + Input row */}
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              {/* Live preview box */}
              <div style={{
                width: 44, height: 44, borderRadius: 10, flexShrink: 0,
                background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden'
              }}>
                {iconUrl.trim() ? (
                  imgValid === false ? (
                    <ImageOff size={18} color="var(--text-muted)" />
                  ) : (
                    <img
                      src={iconUrl.trim()}
                      alt="preview"
                      onLoad={() => setImgValid(true)}
                      onError={() => setImgValid(false)}
                      style={{ width: 32, height: 32, objectFit: 'contain' }}
                    />
                  )
                ) : (
                  <Link size={16} color="var(--text-muted)" />
                )}
              </div>

              <input
                type="url"
                value={iconUrl}
                onChange={e => { setIconUrl(e.target.value); setImgValid(null); }}
                placeholder="https://example.com/icon.png"
                style={{
                  flex: 1, padding: '10px 14px', background: 'rgba(255,255,255,0.05)',
                  border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)',
                  fontSize: 13, fontFamily: 'var(--font)', outline: 'none', boxSizing: 'border-box'
                }}
              />
            </div>

            {imgValid === false && (
              <div style={{ fontSize: 11, color: '#ef4444', marginTop: 5, display: 'flex', alignItems: 'center', gap: 4 }}>
                <AlertCircle size={11} /> Could not load image — check the URL
              </div>
            )}
            {imgValid === true && (
              <div style={{ fontSize: 11, color: '#22c55e', marginTop: 5, display: 'flex', alignItems: 'center', gap: 4 }}>
                <CheckCircle size={11} /> Image loaded successfully
              </div>
            )}

            <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>
              Paste a direct link to a PNG, JPG, or SVG image. Leave blank to use a default icon.
            </p>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              onClick={handleClose}
              style={{ flex: 1, padding: '11px', borderRadius: 10, background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-secondary)', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createDept.isPending}
              style={{ flex: 2, padding: '11px', borderRadius: 10, background: 'var(--accent)', border: 'none', color: 'white', fontSize: 14, fontWeight: 700, cursor: createDept.isPending ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
            >
              {createDept.isPending ? <><Loader2 size={15} style={{ animation: 'spin 0.8s linear infinite' }} /> Creating...</> : 'Create Department'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
