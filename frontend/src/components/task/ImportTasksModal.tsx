import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { useImportTasks } from '../../hooks/useTasks';
import { ImportTasksResponse } from '../../api/taskApi';

interface ImportTasksModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ImportTasksModal: React.FC<ImportTasksModalProps> = ({ isOpen, onClose }) => {
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ImportTasksResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const importTasksMutation = useImportTasks();

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      setFile(selected);
      setErrorMsg(null);
      setResult(null);
    }
  };

  const handleDownloadTemplate = () => {
    const templateData = [
      {
        'Title': 'API Backend Setup',
        'Description': 'Set up database models and REST endpoints',
        'Priority': 'HIGH',
        'Status': 'PENDING',
        'Due Date': '2026-10-15',
        'Department': 'Development',
        'Assigned Employee Email': 'salma@evernest.com',
      },
      {
        'Title': 'UI Dashboard Mockup',
        'Description': 'Create Figma wireframes for main dashboard',
        'Priority': 'MEDIUM',
        'Status': 'PENDING',
        'Due Date': '2026-10-20',
        'Department': 'Graphics',
        'Assigned Employee Email': '',
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(templateData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Tasks');
    XLSX.writeFile(workbook, 'Task_Import_Template.xlsx');
  };

  const handleUpload = async () => {
    if (!file) {
      setErrorMsg('Please select an Excel (.xlsx) file first');
      return;
    }

    setErrorMsg(null);
    setResult(null);

    importTasksMutation.mutate(file, {
      onSuccess: (data) => {
        setResult(data);
      },
      onError: (err: any) => {
        const message = err.response?.data?.message || err.message || 'Failed to upload Excel file';
        setErrorMsg(message);
      },
    });
  };

  const handleReset = () => {
    setFile(null);
    setResult(null);
    setErrorMsg(null);
  };

  const handleClose = () => {
    handleReset();
    onClose();
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <div style={styles.headerTitle}>
            <span style={{ fontSize: '1.25rem' }}>📊</span>
            <h3 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.15rem' }}>Import Tasks from Excel</h3>
          </div>
          <button style={styles.closeBtn} onClick={handleClose}>&times;</button>
        </div>

        <div style={styles.body}>
          {/* Instructions and Download Template */}
          <div style={styles.sectionCard}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <strong style={{ color: 'var(--text-primary)', fontSize: '0.9rem' }}>Step 1: Download Template</strong>
                <p style={{ margin: '4px 0 0 0', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                  Use our standardized Excel template with mandatory columns (<span style={{ color: '#ef4444' }}>*Department is required</span>).
                </p>
              </div>
              <button style={styles.templateBtn} onClick={handleDownloadTemplate}>
                📥 Download Template (.xlsx)
              </button>
            </div>
          </div>

          {/* Upload Dropzone */}
          <div style={styles.sectionCard}>
            <strong style={{ color: 'var(--text-primary)', fontSize: '0.9rem', display: 'block', marginBottom: '8px' }}>
              Step 2: Upload Completed File
            </strong>

            <label style={styles.dropzone}>
              <input
                type="file"
                accept=".xlsx, .xls"
                onChange={handleFileChange}
                style={{ display: 'none' }}
              />
              <span style={{ fontSize: '2rem', marginBottom: '8px' }}>📁</span>
              {file ? (
                <div>
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{file.name}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    {(file.size / 1024).toFixed(1)} KB — Click to change
                  </div>
                </div>
              ) : (
                <div>
                  <div style={{ color: 'var(--text-primary)', fontWeight: 500 }}>Click or Drag & Drop Excel file here</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    Supports .xlsx or .xls format
                  </div>
                </div>
              )}
            </label>
          </div>

          {/* Error Banner */}
          {errorMsg && (
            <div style={styles.errorAlert}>
              ⚠️ <strong>Error:</strong> {errorMsg}
            </div>
          )}

          {/* Import Results Summary */}
          {result && (
            <div style={styles.resultBox}>
              <div style={{ display: 'flex', gap: '12px', marginBottom: '12px' }}>
                <div style={{ ...styles.statBadge, backgroundColor: 'rgba(34, 197, 94, 0.15)', color: '#22c55e', border: '1px solid rgba(34, 197, 94, 0.3)' }}>
                  ✅ Created: {result.createdCount}
                </div>
                <div style={{ ...styles.statBadge, backgroundColor: result.skippedCount > 0 ? 'rgba(239, 68, 68, 0.15)' : 'rgba(148, 163, 184, 0.15)', color: result.skippedCount > 0 ? '#ef4444' : '#94a3b8', border: result.skippedCount > 0 ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid rgba(148, 163, 184, 0.3)' }}>
                  ⚠️ Skipped / Failed: {result.skippedCount}
                </div>
              </div>

              {result.errors.length > 0 && (
                <div style={styles.errorList}>
                  <strong style={{ fontSize: '0.8rem', color: '#ef4444', display: 'block', marginBottom: '6px' }}>Row Errors:</strong>
                  <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    {result.errors.map((err, idx) => (
                      <li key={idx} style={{ marginBottom: '4px' }}>
                        Row <strong>{err.row}</strong> {err.title ? `("${err.title}")` : ''}: <span style={{ color: '#f87171' }}>{err.reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        <div style={styles.footer}>
          <button style={styles.cancelBtn} onClick={handleClose}>
            {result ? 'Done' : 'Cancel'}
          </button>
          {!result && (
            <button
              style={{
                ...styles.uploadBtn,
                opacity: !file || importTasksMutation.isPending ? 0.6 : 1,
                cursor: !file || importTasksMutation.isPending ? 'not-allowed' : 'pointer',
              }}
              onClick={handleUpload}
              disabled={!file || importTasksMutation.isPending}
            >
              {importTasksMutation.isPending ? 'Importing...' : 'Upload & Import Tasks'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    backdropFilter: 'blur(4px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    padding: '16px',
  },
  modal: {
    backgroundColor: 'var(--bg-card, #1e293b)',
    borderRadius: '12px',
    border: '1px solid var(--border-color, rgba(255,255,255,0.1))',
    width: '100%',
    maxWidth: '540px',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
    overflow: 'hidden',
  },
  header: {
    padding: '16px 20px',
    borderBottom: '1px solid var(--border-color, rgba(255,255,255,0.1))',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-secondary, #94a3b8)',
    fontSize: '1.5rem',
    cursor: 'pointer',
    lineHeight: 1,
  },
  body: {
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    maxHeight: '70vh',
    overflowY: 'auto',
  },
  sectionCard: {
    padding: '14px',
    borderRadius: '8px',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    border: '1px solid rgba(255, 255, 255, 0.07)',
  },
  templateBtn: {
    padding: '8px 12px',
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
    color: '#60a5fa',
    border: '1px solid rgba(59, 130, 246, 0.3)',
    borderRadius: '6px',
    fontSize: '0.8rem',
    fontWeight: 600,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  dropzone: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '24px 16px',
    borderRadius: '8px',
    border: '2px dashed var(--border-color, rgba(255, 255, 255, 0.2))',
    backgroundColor: 'rgba(0, 0, 0, 0.15)',
    cursor: 'pointer',
    textAlign: 'center',
    transition: 'all 0.2s ease',
  },
  errorAlert: {
    padding: '12px 14px',
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    borderRadius: '8px',
    color: '#f87171',
    fontSize: '0.85rem',
  },
  resultBox: {
    padding: '14px',
    borderRadius: '8px',
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    border: '1px solid rgba(255, 255, 255, 0.08)',
  },
  statBadge: {
    padding: '6px 12px',
    borderRadius: '6px',
    fontSize: '0.82rem',
    fontWeight: 600,
  },
  errorList: {
    marginTop: '10px',
    maxHeight: '120px',
    overflowY: 'auto',
    padding: '8px 10px',
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: '6px',
  },
  footer: {
    padding: '14px 20px',
    borderTop: '1px solid var(--border-color, rgba(255,255,255,0.1))',
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '10px',
  },
  cancelBtn: {
    padding: '8px 16px',
    borderRadius: '6px',
    border: '1px solid var(--border-color, rgba(255,255,255,0.2))',
    backgroundColor: 'transparent',
    color: 'var(--text-secondary, #94a3b8)',
    cursor: 'pointer',
    fontSize: '0.85rem',
  },
  uploadBtn: {
    padding: '8px 18px',
    borderRadius: '6px',
    border: 'none',
    backgroundColor: 'var(--primary, #3b82f6)',
    color: '#ffffff',
    fontWeight: 600,
    fontSize: '0.85rem',
  },
};
