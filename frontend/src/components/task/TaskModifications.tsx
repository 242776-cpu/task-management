import { useState } from 'react';
import { GitBranch, Plus, CheckCircle2, Clock, PlayCircle, Loader2, AlertCircle } from 'lucide-react';
import { TaskModification } from '../../types/task';
import { useAddModification, useUpdateModificationStatus } from '../../hooks/useTasks';
import { useAuth } from '../../context/AuthContext';

interface TaskModificationsProps {
  taskId: string;
  modifications?: TaskModification[];
}

export function TaskModifications({ taskId, modifications = [] }: TaskModificationsProps) {
  const { user } = useAuth();
  const addModification = useAddModification();
  const updateStatus = useUpdateModificationStatus();

  const canRequestModification = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN' || user?.role === 'DEPARTMENT_HEAD';

  const [isAdding, setIsAdding] = useState(false);
  const [description, setDescription] = useState('');
  const [errorText, setErrorText] = useState('');

  const nextModNo = modifications.length + 1;

  async function handleAddSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!description.trim()) {
      setErrorText('Please enter the details of the modification requested.');
      return;
    }
    setErrorText('');

    try {
      await addModification.mutateAsync({
        taskId,
        payload: {
          title: `Modification #${nextModNo}`,
          description: description.trim(),
        },
      });
      setDescription('');
      setIsAdding(false);
    } catch {
      setErrorText('Failed to submit modification. Please try again.');
    }
  }

  const handleStatusChange = (modId: string, status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED') => {
    updateStatus.mutate({ taskId, modId, status });
  };

  return (
    <div style={{ marginTop: 24, paddingTop: 20, borderTop: '1px solid var(--border)' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <h4 style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 8, margin: 0 }}>
          <GitBranch size={16} color="var(--accent)" />
          Modification History ({modifications.length})
        </h4>

        {canRequestModification && !isAdding && (
          <button
            type="button"
            onClick={() => setIsAdding(true)}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: 'rgba(99, 102, 241, 0.12)', border: '1px solid rgba(99, 102, 241, 0.3)',
              color: 'var(--accent)', borderRadius: 8, padding: '5px 10px',
              fontSize: 12, fontWeight: 600, cursor: 'pointer', transition: 'all 0.15s'
            }}
          >
            <Plus size={14} /> Request Modification #{nextModNo}
          </button>
        )}
      </div>

      {/* Add Modification Form */}
      {isAdding && (
        <form onSubmit={handleAddSubmit} style={{
          background: 'var(--bg-card)', border: '1px solid var(--border)',
          borderRadius: 12, padding: 16, marginBottom: 20,
          boxShadow: '0 4px 16px rgba(0,0,0,0.3)'
        }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ background: 'var(--accent)', color: 'white', padding: '2px 8px', borderRadius: 4, fontSize: 11 }}>
              Modification #{nextModNo}
            </span>
            Request Changes / Revisions
          </div>

          <textarea
            placeholder="Describe what needs to be changed or updated in this task..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            style={{
              width: '100%', padding: '10px 12px', background: 'var(--bg-input)',
              border: '1px solid var(--border)', borderRadius: 8,
              color: 'var(--text-primary)', fontSize: 13, fontFamily: 'var(--font)',
              resize: 'vertical', outline: 'none', marginBottom: 10, boxSizing: 'border-box'
            }}
          />

          {errorText && (
            <div style={{ color: '#ef4444', fontSize: 12, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 4 }}>
              <AlertCircle size={13} /> {errorText}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button
              type="button"
              onClick={() => { setIsAdding(false); setErrorText(''); }}
              style={{
                padding: '6px 14px', borderRadius: 6, fontSize: 12, fontWeight: 600,
                background: 'transparent', border: '1px solid var(--border)',
                color: 'var(--text-secondary)', cursor: 'pointer'
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={addModification.isPending}
              style={{
                padding: '6px 16px', borderRadius: 6, fontSize: 12, fontWeight: 600,
                background: 'var(--accent)', border: 'none', color: 'white',
                cursor: addModification.isPending ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', gap: 6
              }}
            >
              {addModification.isPending ? (
                <><Loader2 size={13} style={{ animation: 'spin 0.8s linear infinite' }} /> Submitting...</>
              ) : (
                'Submit Modification'
              )}
            </button>
          </div>
        </form>
      )}

      {/* Modifications Timeline */}
      {modifications.length === 0 ? (
        <div style={{
          padding: '16px 14px', borderRadius: 10, background: 'var(--bg-input)',
          border: '1px solid var(--border)', color: 'var(--text-muted)', fontSize: 13
        }}>
          No modifications requested for this task yet.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {modifications.map((mod) => {
            const isCompleted = mod.status === 'COMPLETED';
            const isInProgress = mod.status === 'IN_PROGRESS';

            let statusColor = '#3b82f6';
            let statusBg = 'rgba(59, 130, 246, 0.12)';
            let statusLabel = 'Pending';

            if (isInProgress) {
              statusColor = '#8b5cf6';
              statusBg = 'rgba(139, 92, 246, 0.12)';
              statusLabel = 'In Progress';
            } else if (isCompleted) {
              statusColor = '#10b981';
              statusBg = 'rgba(16, 185, 129, 0.12)';
              statusLabel = 'Completed';
            }

            return (
              <div key={mod.id} style={{
                padding: 14, borderRadius: 10, background: 'var(--bg-input)',
                border: `1px solid ${isCompleted ? 'rgba(16, 185, 129, 0.3)' : 'var(--border)'}`,
                boxShadow: '0 2px 6px rgba(0,0,0,0.15)'
              }}>
                {/* Title row */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{
                      fontWeight: 800, fontSize: 13, color: 'var(--text-primary)',
                      display: 'flex', alignItems: 'center', gap: 6
                    }}>
                      <span style={{
                        background: 'var(--accent)', color: 'white', padding: '1px 6px',
                        borderRadius: 4, fontSize: 11
                      }}>
                        Mod #{mod.modificationNo}
                      </span>
                      {mod.title || `Modification #${mod.modificationNo}`}
                    </span>
                  </div>

                  {/* Status Badge */}
                  <span style={{
                    padding: '2px 8px', borderRadius: 99, fontSize: 11, fontWeight: 700,
                    background: statusBg, color: statusColor, border: `1px solid ${statusColor}40`
                  }}>
                    {statusLabel}
                  </span>
                </div>

                {/* Requested by info */}
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 8 }}>
                  Requested by <strong style={{ color: 'var(--text-secondary)' }}>{mod.requestedBy?.name || 'Reviewer'}</strong> on {new Date(mod.createdAt).toLocaleString()}
                </div>

                {/* Description */}
                <div style={{
                  fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5,
                  whiteSpace: 'pre-wrap', background: 'var(--bg-card)', padding: '10px 12px',
                  borderRadius: 8, border: '1px solid var(--border)'
                }}>
                  {mod.description}
                </div>

                {/* Status action row for resolving / updating modification status */}
                <div style={{
                  marginTop: 10, paddingTop: 8, borderTop: '1px dashed var(--border)',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11
                }}>
                  <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>
                    Modification Status:
                  </span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      onClick={() => handleStatusChange(mod.id, 'PENDING')}
                      disabled={updateStatus.isPending || mod.status === 'PENDING'}
                      style={{
                        padding: '3px 10px', borderRadius: 6, fontSize: 11, fontWeight: 600,
                        background: mod.status === 'PENDING' ? '#3b82f6' : 'rgba(59, 130, 246, 0.1)',
                        border: '1px solid rgba(59, 130, 246, 0.3)',
                        color: mod.status === 'PENDING' ? 'white' : '#3b82f6',
                        cursor: mod.status === 'PENDING' ? 'default' : 'pointer',
                        opacity: mod.status === 'PENDING' ? 0.9 : 1
                      }}
                    >
                      Pending
                    </button>

                    <button
                      type="button"
                      onClick={() => handleStatusChange(mod.id, 'IN_PROGRESS')}
                      disabled={updateStatus.isPending || mod.status === 'IN_PROGRESS'}
                      style={{
                        padding: '3px 10px', borderRadius: 6, fontSize: 11, fontWeight: 600,
                        background: mod.status === 'IN_PROGRESS' ? '#8b5cf6' : 'rgba(139, 92, 246, 0.1)',
                        border: '1px solid rgba(139, 92, 246, 0.3)',
                        color: mod.status === 'IN_PROGRESS' ? 'white' : '#8b5cf6',
                        cursor: mod.status === 'IN_PROGRESS' ? 'default' : 'pointer',
                        opacity: mod.status === 'IN_PROGRESS' ? 0.9 : 1
                      }}
                    >
                      In Progress
                    </button>

                    <button
                      type="button"
                      onClick={() => handleStatusChange(mod.id, 'COMPLETED')}
                      disabled={updateStatus.isPending || mod.status === 'COMPLETED'}
                      style={{
                        padding: '3px 10px', borderRadius: 6, fontSize: 11, fontWeight: 600,
                        background: mod.status === 'COMPLETED' ? '#10b981' : 'rgba(16, 185, 129, 0.1)',
                        border: '1px solid rgba(16, 185, 129, 0.3)',
                        color: mod.status === 'COMPLETED' ? 'white' : '#10b981',
                        cursor: mod.status === 'COMPLETED' ? 'default' : 'pointer',
                        display: 'flex', alignItems: 'center', gap: 4,
                        opacity: mod.status === 'COMPLETED' ? 0.9 : 1
                      }}
                    >
                      <CheckCircle2 size={12} /> Completed
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          <div style={{ fontSize: 11, color: 'var(--text-muted)', fontStyle: 'italic', marginTop: 4 }}>
            💡 Completing a modification marks that specific revision as done. The overall task remains In Progress until all modifications are reviewed and approved.
          </div>
        </div>
      )}
    </div>
  );
}
