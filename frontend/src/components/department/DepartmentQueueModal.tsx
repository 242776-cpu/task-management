import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Task } from '../../types/task';
import { useDepartmentUsers } from '../../hooks/useDepartments';
import { useAssignTaskEmployee } from '../../hooks/useTasks';
import { X, Layers, UserCheck, AlertCircle, Loader2 } from 'lucide-react';

interface DepartmentQueueModalProps {
  open: boolean;
  onClose: () => void;
  departmentId?: string;
  departmentName: string;
  tasks: Task[];
  onSelectTask?: (taskId: string) => void;
}

export function DepartmentQueueModal({
  open,
  onClose,
  departmentId,
  departmentName,
  tasks,
  onSelectTask,
}: DepartmentQueueModalProps) {
  const { data: deptUsers, isLoading: usersLoading } = useDepartmentUsers(departmentId);
  const assignEmployee = useAssignTaskEmployee();
  const [filter, setFilter] = useState<'unassigned' | 'assigned'>('unassigned');

  if (!open) return null;

  const unassignedTasks = tasks.filter(t => !t.assignedEmployee?.id && t.status !== 'COMPLETED' && t.status !== 'CANCELLED');
  const assignedTasks   = tasks.filter(t => Boolean(t.assignedEmployee?.id));
  const displayedTasks  = filter === 'unassigned' ? unassignedTasks : assignedTasks;

  return createPortal(
    <div style={{
      position: 'fixed', inset: 0, zIndex: 10000,
      background: 'rgba(0, 0, 0, 0.65)', backdropFilter: 'blur(4px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20
    }}>
      <div className="neu-card" style={{
        background: 'var(--bg-card)', border: '1px solid var(--border)',
        borderRadius: 20, width: '100%', maxWidth: 780, maxHeight: '85vh',
        display: 'flex', flexDirection: 'column',
        fontFamily: 'var(--font)'
      }}>
        {/* Header */}
        <div style={{
          padding: '20px 24px', borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          flexShrink: 0
        }}>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Layers size={20} color="var(--accent)" />
              {departmentName} — Assign Tasks from Queue
            </h2>
            <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
              Assign department tasks directly to your team members
            </p>
          </div>
          <button onClick={onClose} style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-muted)', borderRadius: 8, padding: 6, cursor: 'pointer' }}>
            <X size={18} />
          </button>
        </div>

        {/* Filter Bar */}
        <div style={{ padding: '14px 24px', borderBottom: '1px solid var(--border)', display: 'flex', gap: 10, background: 'rgba(255,255,255,0.01)', flexShrink: 0 }}>
          <button
            onClick={() => setFilter('unassigned')}
            style={{
              padding: '6px 14px', borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: 'pointer',
              border: filter === 'unassigned' ? '1px solid var(--accent)' : '1px solid var(--border)',
              background: filter === 'unassigned' ? 'var(--accent-light)' : 'var(--bg-input)',
              color: filter === 'unassigned' ? 'var(--accent-hover)' : 'var(--text-secondary)'
            }}
          >
            Unassigned Queue ({unassignedTasks.length})
          </button>
          <button
            onClick={() => setFilter('assigned')}
            style={{
              padding: '6px 14px', borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: 'pointer',
              border: filter === 'assigned' ? '1px solid var(--accent)' : '1px solid var(--border)',
              background: filter === 'assigned' ? 'var(--accent-light)' : 'var(--bg-input)',
              color: filter === 'assigned' ? 'var(--accent-hover)' : 'var(--text-secondary)'
            }}
          >
            Assigned Queue ({assignedTasks.length})
          </button>
        </div>

        {/* Task List Table */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
          {displayedTasks.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
              <AlertCircle size={36} style={{ opacity: 0.4, marginBottom: 12 }} />
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-secondary)' }}>
                {filter === 'unassigned' ? 'No unassigned tasks in queue' : 'No assigned tasks in queue'}
              </div>
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Task</th>
                  <th style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Priority</th>
                  <th style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Status</th>
                  <th style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Assign To Employee</th>
                </tr>
              </thead>
              <tbody>
                {displayedTasks.map(task => (
                  <tr key={task.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '14px' }}>
                      <div
                        onClick={() => onSelectTask?.(task.id)}
                        style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', cursor: onSelectTask ? 'pointer' : 'default' }}
                      >
                        {task.title}
                      </div>
                      {task.dueDate && (
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                          Due: {new Date(task.dueDate).toLocaleDateString()}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '14px' }}>
                      <span className={`badge badge-priority-${task.priority.toLowerCase()}`}>{task.priority}</span>
                    </td>
                    <td style={{ padding: '14px' }}>
                      <span className={`badge badge-status-${task.status.toLowerCase()}`}>{task.status.replace(/_/g, ' ')}</span>
                    </td>
                    <td style={{ padding: '14px' }}>
                      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <select
                          value={task.assignedEmployee?.id || ''}
                          disabled={assignEmployee.isPending || usersLoading}
                          onChange={(e) => assignEmployee.mutate({ id: task.id, employeeId: e.target.value || null })}
                          style={{
                            width: '100%', padding: '6px 10px', background: 'var(--bg-input)',
                            border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)',
                            boxShadow: 'var(--neu-inset-sm)',
                            fontSize: 12.5, fontFamily: 'var(--font)', outline: 'none', cursor: 'pointer',
                            colorScheme: 'inherit'
                          }}
                        >
                          <option value="" style={{ background: 'var(--bg-card)', color: 'var(--text-primary)' }}>Unassigned</option>
                          {deptUsers?.map(u => (
                            <option key={u.id} value={u.id} style={{ background: 'var(--bg-card)', color: 'var(--text-primary)' }}>{u.name}</option>
                          ))}
                        </select>
                        {task.assignedEmployee && <UserCheck size={14} color="#22c55e" />}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
