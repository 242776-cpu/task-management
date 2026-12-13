import { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { X, CheckCircle2, AlertCircle, ChevronDown, Calendar, Tag, Building2, User, FileText, Loader2, Users, Check } from 'lucide-react';
import { useCreateTask } from '../../hooks/useTasks';
import { useDepartments, useDepartmentUsers } from '../../hooks/useDepartments';
import { useAuth } from '../../context/AuthContext';
import { CreateTaskPayload } from '../../api/taskApi';

interface CreateTaskModalProps {
  open: boolean;
  onClose: () => void;
  defaultDepartmentId?: string;
}

const PRIORITIES = [
  { value: 'LOW', label: 'Low', color: '#94a3b8', bg: 'rgba(148,163,184,0.12)' },
  { value: 'MEDIUM', label: 'Medium', color: '#3b82f6', bg: 'rgba(59,130,246,0.12)' },
  { value: 'HIGH', label: 'High', color: '#f97316', bg: 'rgba(249,115,22,0.12)' },
  { value: 'URGENT', label: 'Urgent', color: '#ef4444', bg: 'rgba(239,68,68,0.12)' },
] as const;

const DEPT_COLORS: Record<string, string> = {
  'Video Editing': '#f97316',
  'Development': '#6366f1',
  'SEO': '#22c55e',
  'Content Writing': '#f59e0b',
  'Graphics': '#a855f7',
};

const DEPT_EMOJIS: Record<string, string> = {
  'Video Editing': '🎬',
  'Development': '💻',
  'SEO': '🔍',
  'Content Writing': '✍️',
  'Graphics': '🎨',
};

type FormState = {
  title: string;
  description: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  dueDate: string;
  assignedDepartmentId: string;
};

const INITIAL: FormState = {
  title: '',
  description: '',
  priority: 'MEDIUM',
  dueDate: '',
  assignedDepartmentId: '',
};

export function CreateTaskModal({ open, onClose, defaultDepartmentId }: CreateTaskModalProps) {
  const { user } = useAuth();
  const { data: departments = [], isLoading: depsLoading } = useDepartments();
  const createTask = useCreateTask();

  const availableDepartments = useMemo(() => {
    if (user?.role === 'DEPARTMENT_HEAD') {
      const ledIds = user.headedDepartments?.map(d => d.id) || [];
      return departments.filter(dept => ledIds.includes(dept.id));
    }
    return departments;
  }, [departments, user]);

  const [form, setForm] = useState<FormState>({ ...INITIAL, assignedDepartmentId: defaultDepartmentId ?? '' });
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<string[]>([]);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [success, setSuccess] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);

  // Fetch team members when department is selected
  const { data: departmentUsers = [], isLoading: usersLoading } = useDepartmentUsers(form.assignedDepartmentId || undefined);

  // Focus title input and initialize modal state when opened
  useEffect(() => {
    if (open) {
      const initialDeptId = defaultDepartmentId ?? (user?.role === 'DEPARTMENT_HEAD' && availableDepartments.length > 0 ? availableDepartments[0].id : '');
      setForm({ ...INITIAL, assignedDepartmentId: initialDeptId });
      setSelectedEmployeeIds([]);
      setErrors({});
      setSuccess(false);
      setTimeout(() => titleRef.current?.focus(), 100);
    }
  }, [open, defaultDepartmentId, user, availableDepartments]);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape' && open) onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm(prev => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors(prev => ({ ...prev, [key]: undefined }));
  }

  function validate(): boolean {
    const errs: typeof errors = {};
    if (!form.title.trim()) errs.title = 'Task title is required';
    if (form.title.trim().length > 200) errs.title = 'Title must be under 200 characters';
    if (!form.assignedDepartmentId) errs.assignedDepartmentId = 'Please select a department';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;

    const payload: CreateTaskPayload = {
      title: form.title.trim(),
      description: form.description.trim() || undefined,
      priority: form.priority,
      dueDate: form.dueDate || undefined,
      assignedDepartmentId: form.assignedDepartmentId || undefined,
      assignedEmployeeIds: selectedEmployeeIds.length > 0 ? selectedEmployeeIds : undefined,
      assignedEmployeeId: selectedEmployeeIds.length > 0 ? selectedEmployeeIds[0] : undefined,
    };

    try {
      await createTask.mutateAsync(payload);
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        onClose();
      }, 1200);
    } catch {
      // errors shown via isPending/isError below
    }
  }

  const selectedDept = departments.find(d => d.id === form.assignedDepartmentId);
  const selectedPriority = PRIORITIES.find(p => p.value === form.priority)!;

  if (!open) return null;

  return createPortal(
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed', inset: 0,
          background: 'rgba(0,0,0,0.65)',
          backdropFilter: 'blur(4px)',
          zIndex: 200,
          animation: 'fadeIn 0.2s ease',
        }}
      />

      {/* Modal */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Create new task"
        style={{
          position: 'fixed',
          top: '50%', left: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: 201,
          width: '100%',
          maxWidth: 560,
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderRadius: 16,
          boxShadow: '0 24px 80px rgba(0,0,0,0.6)',
          animation: 'slideUp 0.25s cubic-bezier(0.4,0,0.2,1)',
          overflow: 'hidden',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '20px 24px', borderBottom: '1px solid var(--border)',
          background: 'rgba(255,255,255,0.02)',
        }}>
          <div>
            <div style={{ fontSize: 17, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: -0.3 }}>
              Create New Task
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
              Assign a task to a department
            </div>
          </div>
          <button
            id="create-task-modal-close"
            onClick={onClose}
            style={{
              width: 32, height: 32, borderRadius: 8,
              background: 'var(--bg-input)', border: '1px solid var(--border)',
              cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'var(--text-secondary)', transition: 'all 0.15s',
            }}
            onMouseOver={e => { e.currentTarget.style.background = 'var(--bg-card-hover)'; e.currentTarget.style.color = 'var(--text-primary)'; }}
            onMouseOut={e => { e.currentTarget.style.background = 'var(--bg-input)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}
          >
            <X size={15} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>

          {/* Success banner */}
          {success && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '12px 16px', borderRadius: 10, marginBottom: 20,
              background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)',
              color: '#22c55e', fontSize: 14, fontWeight: 600,
            }}>
              <CheckCircle2 size={18} />
              Task created successfully!
            </div>
          )}

          {/* API error banner */}
          {createTask.isError && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '12px 16px', borderRadius: 10, marginBottom: 20,
              background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
              color: '#ef4444', fontSize: 13,
            }}>
              <AlertCircle size={16} />
              Failed to create task. Please try again.
            </div>
          )}

          {/* Title */}
          <div style={{ marginBottom: 20 }}>
            <label style={labelStyle}>
              <Tag size={13} /> Task Title <span style={{ color: 'var(--red)' }}>*</span>
            </label>
            <input
              ref={titleRef}
              id="create-task-title"
              type="text"
              placeholder="e.g. Design landing page hero section"
              value={form.title}
              onChange={e => set('title', e.target.value)}
              style={{ ...inputStyle, ...(errors.title ? errorInputStyle : {}) }}
              onFocus={e => { if (!errors.title) e.currentTarget.style.borderColor = 'var(--accent)'; }}
              onBlur={e => { e.currentTarget.style.borderColor = errors.title ? 'var(--red)' : 'var(--border)'; }}
            />
            {errors.title && <div style={errorTextStyle}><AlertCircle size={12} /> {errors.title}</div>}
          </div>

          {/* Description */}
          <div style={{ marginBottom: 20 }}>
            <label style={labelStyle}>
              <FileText size={13} /> Description <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span>
            </label>
            <textarea
              id="create-task-description"
              placeholder="Add more context, requirements, or notes..."
              value={form.description}
              onChange={e => set('description', e.target.value)}
              rows={3}
              style={{
                ...inputStyle,
                resize: 'vertical',
                minHeight: 80,
                fontFamily: 'var(--font)',
                lineHeight: 1.6,
              }}
              onFocus={e => { e.currentTarget.style.borderColor = 'var(--accent)'; }}
              onBlur={e => { e.currentTarget.style.borderColor = 'var(--border)'; }}
            />
          </div>

          {/* Department selector */}
          <div style={{ marginBottom: 20 }}>
            <label style={labelStyle}>
              <Building2 size={13} /> Assign to Department <span style={{ color: 'var(--red)' }}>*</span>
            </label>
            {depsLoading ? (
              <div style={{ ...inputStyle, display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-muted)' }}>
                <Loader2 size={14} style={{ animation: 'spin 0.8s linear infinite' }} /> Loading departments...
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {availableDepartments.map(dept => {
                  const color = DEPT_COLORS[dept.name] ?? '#6366f1';
                  const emoji = DEPT_EMOJIS[dept.name] ?? '📋';
                  const isSelected = form.assignedDepartmentId === dept.id;
                  return (
                    <button
                      key={dept.id}
                      type="button"
                      id={`dept-btn-${dept.name.toLowerCase().replace(/\s+/g, '-')}`}
                      onClick={() => {
                        set('assignedDepartmentId', dept.id);
                        setSelectedEmployeeIds([]);
                      }}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 10,
                        padding: '10px 14px', borderRadius: 10, cursor: 'pointer',
                        background: isSelected ? `${color}18` : 'var(--bg-input)',
                        border: `1px solid ${isSelected ? color : 'var(--border)'}`,
                        color: isSelected ? color : 'var(--text-secondary)',
                        fontFamily: 'var(--font)', fontSize: 13, fontWeight: isSelected ? 600 : 400,
                        transition: 'all 0.15s', textAlign: 'left',
                        boxShadow: isSelected ? `0 0 0 3px ${color}20` : 'none',
                      }}
                    >
                      {dept.iconUrl ? (
                        <img
                          src={dept.iconUrl}
                          alt={dept.name}
                          style={{ width: 20, height: 20, objectFit: 'contain', borderRadius: 4, flexShrink: 0 }}
                          onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                        />
                      ) : (
                        <span style={{ fontSize: 18, lineHeight: 1 }}>{emoji}</span>
                      )}
                      <span>{dept.name}</span>
                    </button>
                  );
                })}
              </div>
            )}
            {errors.assignedDepartmentId && (
              <div style={errorTextStyle}><AlertCircle size={12} /> {errors.assignedDepartmentId}</div>
            )}
          </div>

          {/* Assigned Team Members (Multi-select: Displays automatically when department is selected) */}
          {form.assignedDepartmentId && (
            <div style={{
              marginBottom: 20,
              padding: '14px 16px',
              borderRadius: 12,
              background: 'rgba(255, 255, 255, 0.02)',
              border: '1px solid var(--border)',
              animation: 'fadeIn 0.2s ease',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                <label style={{ ...labelStyle, marginBottom: 0, color: 'var(--text-primary)' }}>
                  <Users size={13} color="var(--accent)" /> Assign to Team Members
                  <span style={{ color: 'var(--text-muted)', fontWeight: 400, textTransform: 'none', fontSize: 11 }}>
                    (Optional — Multi-select)
                  </span>
                </label>
                {departmentUsers.length > 0 && (
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <button
                      type="button"
                      id="select-all-members-btn"
                      onClick={() => {
                        if (selectedEmployeeIds.length === departmentUsers.length) {
                          setSelectedEmployeeIds([]);
                        } else {
                          setSelectedEmployeeIds(departmentUsers.map(u => u.id));
                        }
                      }}
                      style={{
                        padding: '4px 10px',
                        borderRadius: 6,
                        fontSize: 11,
                        fontWeight: 600,
                        background: 'var(--bg-input)',
                        border: '1px solid var(--border)',
                        color: 'var(--accent)',
                        cursor: 'pointer',
                        transition: 'all 0.15s',
                      }}
                    >
                      {selectedEmployeeIds.length === departmentUsers.length ? 'Deselect All' : 'Select All'}
                    </button>
                    {selectedEmployeeIds.length > 0 && (
                      <span style={{ fontSize: 11, color: 'var(--accent)', fontWeight: 600 }}>
                        {selectedEmployeeIds.length} selected
                      </span>
                    )}
                  </div>
                )}
              </div>

              {usersLoading ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 4px', color: 'var(--text-muted)', fontSize: 13 }}>
                  <Loader2 size={14} style={{ animation: 'spin 0.8s linear infinite' }} />
                  Loading team members for this department...
                </div>
              ) : departmentUsers.length === 0 ? (
                <div style={{
                  padding: '12px',
                  borderRadius: 8,
                  background: 'var(--bg-input)',
                  border: '1px dashed var(--border)',
                  fontSize: 12,
                  color: 'var(--text-muted)',
                  textAlign: 'center',
                }}>
                  No team members found in this department. Task will be created unassigned.
                </div>
              ) : (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
                  gap: 8,
                  maxHeight: 180,
                  overflowY: 'auto',
                  paddingRight: 4,
                }}>
                  {departmentUsers.map(member => {
                    const isSelected = selectedEmployeeIds.includes(member.id);
                    const initials = member.name
                      .split(' ')
                      .map(n => n[0])
                      .join('')
                      .toUpperCase()
                      .slice(0, 2);

                    return (
                      <button
                        key={member.id}
                        type="button"
                        id={`assignee-toggle-${member.id}`}
                        onClick={() => {
                          setSelectedEmployeeIds(prev =>
                            isSelected ? prev.filter(id => id !== member.id) : [...prev, member.id]
                          );
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          padding: '8px 10px',
                          borderRadius: 8,
                          cursor: 'pointer',
                          background: isSelected ? 'rgba(99, 102, 241, 0.14)' : 'var(--bg-input)',
                          border: `1px solid ${isSelected ? 'var(--accent)' : 'var(--border)'}`,
                          color: isSelected ? 'var(--text-primary)' : 'var(--text-secondary)',
                          fontFamily: 'var(--font)',
                          textAlign: 'left',
                          transition: 'all 0.15s',
                          boxShadow: isSelected ? '0 0 0 2px rgba(99, 102, 241, 0.2)' : 'none',
                        }}
                      >
                        <div
                          style={{
                            width: 18,
                            height: 18,
                            borderRadius: 4,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                            background: isSelected ? 'var(--accent)' : 'rgba(255, 255, 255, 0.05)',
                            border: `1.5px solid ${isSelected ? 'var(--accent)' : 'var(--border)'}`,
                            color: '#fff',
                            transition: 'all 0.15s',
                          }}
                        >
                          {isSelected && <Check size={12} strokeWidth={3} />}
                        </div>

                        <div
                          style={{
                            width: 26,
                            height: 26,
                            borderRadius: '50%',
                            background: isSelected ? 'linear-gradient(135deg, var(--accent), #818cf8)' : 'rgba(255, 255, 255, 0.08)',
                            color: isSelected ? '#fff' : 'var(--text-primary)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 11,
                            fontWeight: 700,
                            flexShrink: 0,
                          }}
                        >
                          {initials}
                        </div>

                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{
                            fontSize: 12,
                            fontWeight: isSelected ? 600 : 500,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            color: isSelected ? 'var(--text-primary)' : 'var(--text-secondary)',
                          }}>
                            {member.name}
                          </div>
                          <div style={{
                            fontSize: 10,
                            color: 'var(--text-muted)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}>
                            {member.role === 'DEPARTMENT_HEAD' ? 'Team Lead' : 'Team Member'}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Priority & Due Date row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 28 }}>
            {/* Priority */}
            <div>
              <label style={labelStyle}>
                <ChevronDown size={13} /> Priority
              </label>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {PRIORITIES.map(p => (
                  <button
                    key={p.value}
                    type="button"
                    id={`priority-btn-${p.value.toLowerCase()}`}
                    onClick={() => set('priority', p.value)}
                    style={{
                      padding: '5px 12px', borderRadius: 99, fontSize: 12, fontWeight: 600,
                      cursor: 'pointer', fontFamily: 'var(--font)',
                      background: form.priority === p.value ? p.bg : 'var(--bg-input)',
                      color: form.priority === p.value ? p.color : 'var(--text-muted)',
                      border: `1px solid ${form.priority === p.value ? p.color + '60' : 'var(--border)'}`,
                      transition: 'all 0.15s',
                    }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Due Date */}
            <div>
              <label style={labelStyle}>
                <Calendar size={13} /> Due Date <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span>
              </label>
              <input
                id="create-task-due-date"
                type="date"
                value={form.dueDate}
                min={new Date().toISOString().split('T')[0]}
                onChange={e => set('dueDate', e.target.value)}
                style={{ ...inputStyle, colorScheme: 'dark' }}
                onFocus={e => { e.currentTarget.style.borderColor = 'var(--accent)'; }}
                onBlur={e => { e.currentTarget.style.borderColor = 'var(--border)'; }}
              />
            </div>
          </div>

          {/* Summary card */}
          {(form.title || selectedDept) && (
            <div style={{
              padding: '14px 16px', borderRadius: 10, marginBottom: 24,
              background: 'var(--bg-input)', border: '1px solid var(--border)',
              fontSize: 13,
            }}>
              <div style={{ color: 'var(--text-muted)', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
                Preview
              </div>
              <div style={{ color: 'var(--text-primary)', fontWeight: 600, marginBottom: 6 }}>
                {form.title || 'Untitled Task'}
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                {selectedDept && (
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', gap: 4,
                    padding: '2px 8px', borderRadius: 99, fontSize: 11, fontWeight: 600,
                    background: `${DEPT_COLORS[selectedDept.name] ?? '#6366f1'}18`,
                    color: DEPT_COLORS[selectedDept.name] ?? '#818cf8',
                  }}>
                    {DEPT_EMOJIS[selectedDept.name]} {selectedDept.name}
                  </span>
                )}
                {selectedEmployeeIds.length > 0 && (
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', gap: 4,
                    padding: '2px 8px', borderRadius: 99, fontSize: 11, fontWeight: 600,
                    background: 'rgba(99, 102, 241, 0.15)',
                    color: '#818cf8',
                  }}>
                    <Users size={11} />
                    {selectedEmployeeIds.length === 1
                      ? (departmentUsers.find(u => u.id === selectedEmployeeIds[0])?.name || '1 member')
                      : `${selectedEmployeeIds.length} members`}
                  </span>
                )}
                <span style={{
                  padding: '2px 8px', borderRadius: 99, fontSize: 11, fontWeight: 600,
                  background: selectedPriority.bg, color: selectedPriority.color,
                }}>
                  {selectedPriority.label}
                </span>
                {form.dueDate && (
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    Due {new Date(form.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Actions */}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button
              type="button"
              id="create-task-cancel"
              onClick={onClose}
              style={{
                padding: '10px 20px', borderRadius: 8, fontSize: 13, fontWeight: 600,
                cursor: 'pointer', fontFamily: 'var(--font)',
                background: 'var(--bg-input)', border: '1px solid var(--border)',
                color: 'var(--text-secondary)', transition: 'all 0.15s',
              }}
              onMouseOver={e => { e.currentTarget.style.background = 'var(--bg-card-hover)'; e.currentTarget.style.color = 'var(--text-primary)'; }}
              onMouseOut={e => { e.currentTarget.style.background = 'var(--bg-input)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}
            >
              Cancel
            </button>
            <button
              type="submit"
              id="create-task-submit"
              disabled={createTask.isPending || success}
              style={{
                padding: '10px 24px', borderRadius: 8, fontSize: 13, fontWeight: 600,
                cursor: createTask.isPending || success ? 'not-allowed' : 'pointer',
                fontFamily: 'var(--font)',
                background: success
                  ? 'linear-gradient(135deg, #22c55e, #16a34a)'
                  : 'linear-gradient(135deg, var(--accent), #818cf8)',
                border: 'none', color: 'white',
                display: 'flex', alignItems: 'center', gap: 8,
                opacity: createTask.isPending ? 0.8 : 1,
                transition: 'all 0.15s',
                boxShadow: '0 4px 12px rgba(99,102,241,0.35)',
              }}
            >
              {createTask.isPending
                ? <><Loader2 size={15} style={{ animation: 'spin 0.8s linear infinite' }} /> Creating...</>
                : success
                  ? <><CheckCircle2 size={15} /> Created!</>
                  : '✦ Create Task'
              }
            </button>
          </div>
        </form>
      </div>

      <style>{`
        @keyframes fadeIn  { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { opacity: 0; transform: translate(-50%, -44%); } to { opacity: 1; transform: translate(-50%, -50%); } }
      `}</style>
    </>,
    document.body
  );
}

/* ── Shared input styles ──────────────────────────────── */
const labelStyle: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: 6,
  fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)',
  marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em',
};

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '10px 14px',
  background: 'var(--bg-input)', border: '1px solid var(--border)',
  borderRadius: 8, color: 'var(--text-primary)',
  fontSize: 14, fontFamily: 'var(--font)',
  outline: 'none', transition: 'border-color 0.15s',
  boxSizing: 'border-box',
};

const errorInputStyle: React.CSSProperties = { borderColor: 'var(--red)' };

const errorTextStyle: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: 4,
  fontSize: 12, color: 'var(--red)', marginTop: 6,
};
