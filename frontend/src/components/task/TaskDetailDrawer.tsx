import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { TaskPriority, TaskStatus, TaskVideo, TaskImage, TaskDocument, TaskEmployeeDescription } from '../../types/task';
import { useTask, useUpdateTask, useUpdateTaskStatus, useDeleteTask, useAssignTaskEmployee, useAddEmployeeDescription, useUpdateEmployeeDescription, useDeleteEmployeeDescription } from '../../hooks/useTasks';
import { useDepartmentUsers } from '../../hooks/useDepartments';
import { useAuth } from '../../context/AuthContext';
import { StatusBadge } from '../common/StatusBadge';
import { PriorityBadge } from '../common/PriorityBadge';
import { TaskActivityLog } from './TaskActivityLog';
import { TaskModifications } from './TaskModifications';
import { TaskVideoSection } from '../video/TaskVideoSection';
import { VideoPlayerModal } from '../video/VideoPlayerModal';
import { TaskImageSection } from '../graphic/TaskImageSection';
import { ImageLightboxModal } from '../graphic/ImageLightboxModal';
import { TaskDocumentSection } from '../social/TaskDocumentSection';
import { ErrorBoundary } from '../common/ErrorBoundary';
import { X, Calendar, Building2, Layers, Loader2, GitBranch, History, User, Film, Play, Image as ImageIcon, FileText, Download, Plus, Edit2, Trash2 } from 'lucide-react';

const STATUS_LIST: { value: TaskStatus; label: string }[] = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'IN_REVIEW', label: 'In Review' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

export function TaskDetailDrawer({
  taskId,
  onClose,
  initialEdit = false,
}: {
  taskId: string | null;
  onClose: () => void;
  initialEdit?: boolean;
}) {
  const { data: task, isLoading, isError } = useTask(taskId);
  const updateTask = useUpdateTask();
  const updateStatus = useUpdateTaskStatus();
  const deleteTask = useDeleteTask();
  const assignEmployee = useAssignTaskEmployee();
  const addEmployeeDesc = useAddEmployeeDescription();
  const updateEmployeeDesc = useUpdateEmployeeDescription();
  const deleteEmployeeDesc = useDeleteEmployeeDescription();
  const { user } = useAuth();
  const canAssign = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN' || user?.role === 'DEPARTMENT_HEAD';

  const [isEditingTask, setIsEditingTask] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editPriority, setEditPriority] = useState<TaskPriority>('MEDIUM');
  const [editStatus, setEditStatus] = useState<TaskStatus>('PENDING');
  const [editDueDate, setEditDueDate] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  const [isAddingDesc, setIsAddingDesc] = useState(false);
  const [editingDescId, setEditingDescId] = useState<string | null>(null);
  const [descInput, setDescInput] = useState('');

  useEffect(() => {
    setIsEditingTask(false);
    setEditError(null);
    setIsAddingDesc(false);
    setEditingDescId(null);
    setDescInput('');
  }, [taskId]);

  useEffect(() => {
    if (task && initialEdit && canAssign) {
      setEditTitle(task.title);
      setEditDescription(task.description || '');
      setEditPriority(task.priority);
      setEditStatus(task.status);
      setEditDueDate(task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : '');
      setEditError(null);
      setIsEditingTask(true);
    }
  }, [task?.id, initialEdit, canAssign]);

  const startEditingTask = () => {
    if (!task) return;
    setEditTitle(task.title);
    setEditDescription(task.description || '');
    setEditPriority(task.priority);
    setEditStatus(task.status);
    setEditDueDate(task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : '');
    setEditError(null);
    setIsEditingTask(true);
  };

  const handleSaveTaskEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!task) return;
    if (!editTitle.trim()) {
      setEditError('Title is required');
      return;
    }
    setEditError(null);
    try {
      await updateTask.mutateAsync({
        id: task.id,
        payload: {
          title: editTitle.trim(),
          description: editDescription.trim() || null,
          priority: editPriority,
          status: editStatus,
          dueDate: editDueDate ? new Date(editDueDate).toISOString() : null,
        },
      });
      setIsEditingTask(false);
    } catch (err: any) {
      setEditError(err?.response?.data?.message || 'Failed to update task');
    }
  };

  const handleDeleteCurrentTask = async () => {
    if (!task) return;
    if (!window.confirm(`Are you sure you want to delete "${task.title}"? This action cannot be undone.`)) return;
    await deleteTask.mutateAsync(task.id);
    onClose();
  };

  const deptName = task?.assignedDepartment?.name?.toLowerCase() || '';
  const isVideoDept = Boolean(deptName.includes('video'));
  const isGraphicDept = Boolean(deptName.includes('graphic'));
  const isDocDept = Boolean(
    deptName.includes('social') ||
    deptName.includes('socail') ||
    deptName.includes('seo') ||
    deptName.includes('develop') ||
    deptName.includes('content')
  );

  const [activeTab, setActiveTab] = useState<'videos' | 'images' | 'documents' | 'modifications' | 'activity'>('modifications');
  const [quickPlayVideo, setQuickPlayVideo] = useState<TaskVideo | null>(null);
  const [quickPreviewImage, setQuickPreviewImage] = useState<TaskImage | null>(null);

  useEffect(() => {
    if (task) {
      if (isVideoDept) {
        setActiveTab('videos');
      } else if (isGraphicDept) {
        setActiveTab('images');
      } else if (isDocDept) {
        setActiveTab('documents');
      } else {
        setActiveTab('modifications');
      }
    }
  }, [task?.id, isVideoDept, isGraphicDept, isDocDept]);

  const departmentId = task?.assignedDepartment?.id;
  const { data: users, isLoading: usersLoading } = useDepartmentUsers(departmentId);

  if (!taskId) return null;

  const isOverdue = task?.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'COMPLETED' && task.status !== 'CANCELLED';
  const videosCount = task?.videos?.length || 0;
  const imagesCount = task?.images?.length || 0;
  const documentsCount = task?.documents?.length || 0;
  const modsCount = task?.modifications?.length || 0;
  const activitiesCount = task?.activities?.length || 0;

  return createPortal(
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed', inset: 0,
          background: 'rgba(0, 0, 0, 0.70)',
          backdropFilter: 'blur(6px)',
          zIndex: 10000,
          animation: 'fadeIn 0.2s ease',
        }}
      />

      {/* Centered Popup Screen Modal */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Task Details"
        style={{
          position: 'fixed',
          top: '50%', left: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: 10001,
          width: '92%',
          maxWidth: 740,
          maxHeight: '90vh',
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderRadius: 16,
          boxShadow: '0 24px 80px rgba(0, 0, 0, 0.65)',
          animation: 'slideUp 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          fontFamily: 'var(--font)',
          boxSizing: 'border-box'
        }}
      >
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '18px 24px', borderBottom: '1px solid var(--border)',
          background: 'rgba(255, 255, 255, 0.02)', flexShrink: 0
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 32, height: 32, borderRadius: 8,
              background: 'rgba(99, 102, 241, 0.15)', border: '1px solid rgba(99, 102, 241, 0.3)',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <Layers size={16} color="var(--accent)" />
            </div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: -0.3 }}>
                Task Details
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 1 }}>
                View and manage task progress & revisions
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {canAssign && task && (
              <>
                <button
                  type="button"
                  onClick={() => (isEditingTask ? setIsEditingTask(false) : startEditingTask())}
                  className="neu-btn"
                  style={{ padding: '6px 10px', fontSize: 12 }}
                  title="Edit task"
                >
                  <Edit2 size={14} />
                  {isEditingTask ? 'Cancel' : 'Edit'}
                </button>
                <button
                  type="button"
                  onClick={handleDeleteCurrentTask}
                  disabled={deleteTask.isPending}
                  className="neu-btn"
                  style={{ padding: '6px 10px', fontSize: 12, color: 'var(--red)' }}
                  title="Delete task"
                >
                  <Trash2 size={14} />
                  Delete
                </button>
              </>
            )}
            <button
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
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
          {isLoading ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 60, color: 'var(--text-muted)', gap: 10 }}>
              <Loader2 size={20} style={{ animation: 'spin 0.8s linear infinite' }} /> Loading task details...
            </div>
          ) : isError || !task ? (
            <div style={{ padding: 24, textAlign: 'center', color: '#ef4444' }}>
              Unable to load task details.
            </div>
          ) : (
            <>
              {/* Task Title or Inline Edit Form */}
              {isEditingTask ? (
                <form
                  onSubmit={handleSaveTaskEdit}
                  className="neu-inset"
                  style={{ padding: 16, marginBottom: 18, display: 'flex', flexDirection: 'column', gap: 12 }}
                >
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                    Edit Task
                  </div>
                  {editError && <div className="neu-alert-error">{editError}</div>}
                  <div>
                    <label style={labelStyle}>Title</label>
                    <input
                      type="text"
                      value={editTitle}
                      onChange={e => setEditTitle(e.target.value)}
                      className="neu-input"
                      style={{ width: '100%', padding: '9px 12px', fontSize: 13.5, marginTop: 4 }}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Description</label>
                    <textarea
                      rows={3}
                      value={editDescription}
                      onChange={e => setEditDescription(e.target.value)}
                      className="neu-input"
                      style={{ width: '100%', padding: '9px 12px', fontSize: 13, marginTop: 4, resize: 'vertical' }}
                    />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}>
                    <div>
                      <label style={labelStyle}>Priority</label>
                      <select
                        value={editPriority}
                        onChange={e => setEditPriority(e.target.value as TaskPriority)}
                        className="neu-select"
                        style={{ width: '100%', padding: '8px 10px', fontSize: 12.5, marginTop: 4 }}
                      >
                        <option value="LOW">Low</option>
                        <option value="MEDIUM">Medium</option>
                        <option value="HIGH">High</option>
                        <option value="URGENT">Urgent</option>
                      </select>
                    </div>
                    <div>
                      <label style={labelStyle}>Status</label>
                      <select
                        value={editStatus}
                        onChange={e => setEditStatus(e.target.value as TaskStatus)}
                        className="neu-select"
                        style={{ width: '100%', padding: '8px 10px', fontSize: 12.5, marginTop: 4 }}
                      >
                        {STATUS_LIST.map(s => (
                          <option key={s.value} value={s.value}>{s.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label style={labelStyle}>Due Date</label>
                      <input
                        type="date"
                        value={editDueDate}
                        onChange={e => setEditDueDate(e.target.value)}
                        className="neu-input"
                        style={{ width: '100%', padding: '8px 10px', fontSize: 12.5, marginTop: 4 }}
                      />
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
                    <button
                      type="button"
                      onClick={() => setIsEditingTask(false)}
                      className="neu-btn"
                      style={{ fontSize: 12.5 }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={updateTask.isPending}
                      className="neu-btn-primary"
                      style={{ fontSize: 12.5 }}
                    >
                      {updateTask.isPending ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </form>
              ) : (
                <h2 style={{
                  fontSize: 20, fontWeight: 800, color: 'var(--text-primary)',
                  lineHeight: 1.35, marginBottom: 16, letterSpacing: -0.3
                }}>
                  {task.title}
                </h2>
              )}

              {/* Spacious 4-Column Properties Grid */}
              <div style={{
                display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 14,
                padding: 16, background: 'var(--bg-input)', border: '1px solid var(--border)',
                borderRadius: 12, marginBottom: 20
              }}>
                {/* Status */}
                <div>
                  <div style={labelStyle}>Status</div>
                  <div style={{ marginTop: 6 }}>
                    {canAssign ? (
                      <StatusBadge status={task.status} />
                    ) : (
                      <select
                        value={task.status}
                        disabled={updateStatus.isPending}
                        onChange={(e) => updateStatus.mutate({ id: task.id, status: e.target.value as TaskStatus })}
                        style={selectStyle}
                      >
                        {STATUS_LIST.map(s => (
                          <option key={s.value} value={s.value} style={{ background: 'var(--bg-card)', color: 'var(--text-primary)' }}>{s.label}</option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>

                {/* Priority */}
                <div>
                  <div style={labelStyle}>Priority</div>
                  <div style={{ marginTop: 6 }}>
                    <PriorityBadge priority={task.priority} />
                  </div>
                </div>

                {/* Department */}
                <div>
                  <div style={labelStyle}>Department</div>
                  <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-primary)', fontSize: 13, fontWeight: 600 }}>
                    <Building2 size={14} color="var(--accent)" />
                    {task.assignedDepartment?.name || 'Unassigned'}
                  </div>
                </div>

                {/* Employee / Assignees */}
                <div>
                  <div style={labelStyle}>Assignees</div>
                  <div style={{ marginTop: 6 }}>
                    {(() => {
                      const currentAssignees = (task.assignedEmployees && task.assignedEmployees.length > 0)
                        ? task.assignedEmployees
                        : (task.assignedEmployee ? [task.assignedEmployee] : []);

                      return (
                        <div>
                          {currentAssignees.length > 0 ? (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: canAssign ? 8 : 0 }}>
                              {currentAssignees.map(u => (
                                <span key={u.id} style={{
                                  display: 'inline-flex', alignItems: 'center', gap: 6,
                                  padding: '4px 8px', borderRadius: 6, fontSize: 12, fontWeight: 500,
                                  background: 'rgba(99, 102, 241, 0.12)', border: '1px solid rgba(99, 102, 241, 0.3)',
                                  color: 'var(--text-primary)'
                                }}>
                                  <User size={11} color="var(--accent)" />
                                  {u.name}
                                  {canAssign && (
                                    <button
                                      type="button"
                                      disabled={assignEmployee.isPending}
                                      onClick={() => {
                                        const nextIds = currentAssignees.filter(a => a.id !== u.id).map(a => a.id);
                                        assignEmployee.mutate({ id: task.id, employeeIds: nextIds, employeeId: nextIds[0] || null });
                                      }}
                                      style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 0, color: 'var(--text-muted)', display: 'flex' }}
                                      title={`Remove ${u.name}`}
                                    >
                                      <X size={12} />
                                    </button>
                                  )}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: canAssign ? 8 : 0 }}>
                              Unassigned
                            </div>
                          )}

                          {canAssign && (
                            <select
                              value=""
                              disabled={assignEmployee.isPending || usersLoading || !departmentId}
                              onChange={(e) => {
                                if (!e.target.value) return;
                                const addedId = e.target.value;
                                const currentIds = currentAssignees.map(a => a.id);
                                if (!currentIds.includes(addedId)) {
                                  const nextIds = [...currentIds, addedId];
                                  assignEmployee.mutate({ id: task.id, employeeIds: nextIds, employeeId: nextIds[0] });
                                }
                              }}
                              style={{ ...selectStyle, fontSize: 12, padding: '6px 10px' }}
                            >
                              <option value="" style={{ background: 'var(--bg-card)', color: 'var(--text-primary)' }}>+ Assign team member...</option>
                              {users?.filter(u => !currentAssignees.some(a => a.id === u.id)).map(u => (
                                <option key={u.id} value={u.id} style={{ background: 'var(--bg-card)', color: 'var(--text-primary)' }}>
                                  {u.name} ({u.role === 'DEPARTMENT_HEAD' ? 'Team Lead' : 'Member'})
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* Due Date */}
                <div style={{ gridColumn: 'span 2' }}>
                  <div style={labelStyle}>Due Date</div>
                  <div style={{
                    marginTop: 6, display: 'flex', alignItems: 'center', gap: 6,
                    fontSize: 13, fontWeight: isOverdue ? 700 : 500,
                    color: isOverdue ? '#ef4444' : 'var(--text-secondary)'
                  }}>
                    <Calendar size={14} />
                    {task.dueDate ? new Date(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'No due date'}
                    {isOverdue && <span style={{ fontSize: 11, background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444', padding: '2px 8px', borderRadius: 4, fontWeight: 700 }}>Overdue</span>}
                  </div>
                </div>
              </div>

              {/* Description Context */}
              <div style={{ marginBottom: 16 }}>
                <div style={labelStyle}>Task Description</div>
                <div style={{
                  padding: '12px 14px', borderRadius: 10, background: 'var(--bg-input)',
                  border: '1px solid var(--border)', fontSize: 13, color: 'var(--text-secondary)',
                  lineHeight: 1.5, minHeight: 48, whiteSpace: 'pre-wrap'
                }}>
                  {task.description || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>No initial description provided.</span>}
                </div>
              </div>

              {/* Employee Task Description Section (Visible to Admin, Team Lead, and Employees) */}
              {(() => {
                const isEmployee = user?.role === 'EMPLOYEE';
                const isAssigned = (task.assignedEmployees && task.assignedEmployees.some(e => e.id === user?.id)) || task.assignedEmployee?.id === user?.id;
                const isSameDept = Boolean(user?.departmentId && task.assignedDepartment?.id && user.departmentId === task.assignedDepartment.id);
                const canAddDescription = isEmployee ? (isAssigned || isSameDept) : true;

                return (
                  <div style={{
                    marginBottom: 22,
                    padding: '16px',
                    borderRadius: 12,
                    background: 'rgba(99, 102, 241, 0.04)',
                    border: '1px solid rgba(99, 102, 241, 0.22)',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{
                          width: 26, height: 26, borderRadius: 6,
                          background: 'rgba(99, 102, 241, 0.15)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          color: 'var(--accent)',
                        }}>
                          <FileText size={15} />
                        </div>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                            Employee Task Description
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                            {task.employeeDescriptions && task.employeeDescriptions.length > 0
                              ? `${task.employeeDescriptions.length} update${task.employeeDescriptions.length > 1 ? 's' : ''} added • Visible to Admin & Team Lead`
                              : 'Employees can add task descriptions & notes here'}
                          </div>
                        </div>
                      </div>

                      {canAddDescription && !isAddingDesc && (
                        <button
                          type="button"
                          id="add-employee-desc-btn"
                          onClick={() => {
                            setIsAddingDesc(true);
                            setEditingDescId(null);
                            setDescInput('');
                          }}
                          style={{
                            display: 'flex', alignItems: 'center', gap: 6,
                            padding: '6px 12px', borderRadius: 8, fontSize: 12, fontWeight: 600,
                            background: 'linear-gradient(135deg, var(--accent), #818cf8)',
                            border: 'none', color: '#fff', cursor: 'pointer',
                            boxShadow: '0 2px 8px rgba(99,102,241,0.25)',
                            transition: 'all 0.15s',
                          }}
                        >
                          <Plus size={13} strokeWidth={2.5} />
                          {task.employeeDescriptions && task.employeeDescriptions.length > 0 ? 'Add Note / Description' : 'Add Description'}
                        </button>
                      )}
                    </div>

                    {/* Inline Add / Edit Form */}
                    {isAddingDesc && (
                      <div style={{
                        padding: '14px', borderRadius: 10, marginBottom: 14,
                        background: 'var(--bg-input)', border: '1px solid var(--accent)',
                        animation: 'fadeIn 0.2s ease',
                      }}>
                        <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                          {editingDescId ? <Edit2 size={13} /> : <Plus size={13} />}
                          {editingDescId ? 'Edit Employee Description' : 'Add Employee Description & Notes'}
                        </div>
                        <textarea
                          autoFocus
                          rows={3}
                          value={descInput}
                          onChange={(e) => setDescInput(e.target.value)}
                          placeholder="Add task requirements breakdown, technical approach, progress notes, or deliverable descriptions for Admin and Team Lead..."
                          style={{
                            width: '100%', padding: '10px 12px',
                            background: 'var(--bg-card)', border: '1px solid var(--border)',
                            borderRadius: 8, color: 'var(--text-primary)',
                            fontSize: 13, fontFamily: 'var(--font)',
                            resize: 'vertical', minHeight: 70, outline: 'none',
                            boxSizing: 'border-box', lineHeight: 1.5,
                          }}
                        />
                        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 10 }}>
                          <button
                            type="button"
                            onClick={() => {
                              setIsAddingDesc(false);
                              setEditingDescId(null);
                              setDescInput('');
                            }}
                            style={{
                              padding: '6px 14px', borderRadius: 6, fontSize: 12, fontWeight: 600,
                              background: 'transparent', border: '1px solid var(--border)',
                              color: 'var(--text-secondary)', cursor: 'pointer',
                            }}
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            id="save-employee-desc-btn"
                            disabled={!descInput.trim() || addEmployeeDesc.isPending || updateEmployeeDesc.isPending}
                            onClick={async () => {
                              if (!descInput.trim() || !task) return;
                              try {
                                if (editingDescId) {
                                  await updateEmployeeDesc.mutateAsync({ taskId: task.id, descId: editingDescId, content: descInput.trim() });
                                  setEditingDescId(null);
                                } else {
                                  await addEmployeeDesc.mutateAsync({ taskId: task.id, content: descInput.trim() });
                                  setIsAddingDesc(false);
                                }
                                setDescInput('');
                              } catch (err) {
                                console.error('Failed to save employee description:', err);
                              }
                            }}
                            style={{
                              padding: '6px 16px', borderRadius: 6, fontSize: 12, fontWeight: 600,
                              background: 'linear-gradient(135deg, var(--accent), #818cf8)',
                              border: 'none', color: '#fff', cursor: 'pointer',
                              display: 'flex', alignItems: 'center', gap: 6,
                              opacity: !descInput.trim() ? 0.6 : 1,
                            }}
                          >
                            {(addEmployeeDesc.isPending || updateEmployeeDesc.isPending) ? (
                              <><Loader2 size={13} style={{ animation: 'spin 0.8s linear infinite' }} /> Saving...</>
                            ) : (
                              'Save Description'
                            )}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* List of Employee Descriptions */}
                    {task.employeeDescriptions && task.employeeDescriptions.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {task.employeeDescriptions.map(desc => {
                          const isAuthor = desc.userId === user?.id;
                          const canManage = isAuthor || user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN' || user?.role === 'DEPARTMENT_HEAD';
                          const initials = desc.user?.name
                            ? desc.user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
                            : 'EM';

                          return (
                            <div
                              key={desc.id}
                              style={{
                                padding: '12px 14px',
                                borderRadius: 10,
                                background: 'var(--bg-card)',
                                border: '1px solid var(--border)',
                                transition: 'all 0.15s',
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                  <div style={{
                                    width: 24, height: 24, borderRadius: '50%',
                                    background: 'linear-gradient(135deg, var(--accent), #818cf8)',
                                    color: '#fff', fontSize: 10, fontWeight: 700,
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                  }}>
                                    {initials}
                                  </div>
                                  <div>
                                    <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', marginRight: 6 }}>
                                      {desc.user?.name || 'Employee'}
                                    </span>
                                    <span style={{
                                      fontSize: 10, padding: '1px 6px', borderRadius: 4,
                                      background: 'rgba(99, 102, 241, 0.15)', color: 'var(--accent)',
                                      fontWeight: 600,
                                    }}>
                                      {desc.user?.role === 'DEPARTMENT_HEAD' ? 'Team Lead' : 'Employee'}
                                    </span>
                                  </div>
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                                    {new Date(desc.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                  </span>
                                  {canManage && (
                                    <div style={{ display: 'flex', gap: 4 }}>
                                      <button
                                        type="button"
                                        title="Edit description"
                                        onClick={() => {
                                          setEditingDescId(desc.id);
                                          setDescInput(desc.content);
                                          setIsAddingDesc(true);
                                        }}
                                        style={{
                                          background: 'transparent', border: 'none', cursor: 'pointer',
                                          color: 'var(--text-muted)', padding: '2px 4px', borderRadius: 4,
                                          display: 'flex', alignItems: 'center',
                                        }}
                                      >
                                        <Edit2 size={12} />
                                      </button>
                                      <button
                                        type="button"
                                        title="Delete description"
                                        onClick={async () => {
                                          if (window.confirm('Are you sure you want to delete this description?')) {
                                            await deleteEmployeeDesc.mutateAsync({ taskId: task.id, descId: desc.id });
                                          }
                                        }}
                                        style={{
                                          background: 'transparent', border: 'none', cursor: 'pointer',
                                          color: 'var(--red)', padding: '2px 4px', borderRadius: 4,
                                          display: 'flex', alignItems: 'center',
                                        }}
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>

                              <div style={{
                                fontSize: 13,
                                color: 'var(--text-secondary)',
                                lineHeight: 1.6,
                                whiteSpace: 'pre-wrap',
                              }}>
                                {desc.content}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      !isAddingDesc && (
                        <div style={{
                          padding: '14px',
                          borderRadius: 8,
                          background: 'var(--bg-input)',
                          border: '1px dashed var(--border)',
                          fontSize: 12,
                          color: 'var(--text-muted)',
                          textAlign: 'center',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: 6,
                        }}>
                          <span>No employee description added yet for this task.</span>
                          {canAddDescription && (
                            <button
                              type="button"
                              onClick={() => {
                                setIsAddingDesc(true);
                                setEditingDescId(null);
                                setDescInput('');
                              }}
                              style={{
                                background: 'transparent', border: 'none', color: 'var(--accent)',
                                fontSize: 12, fontWeight: 600, cursor: 'pointer', textDecoration: 'underline',
                              }}
                            >
                              + Add Employee Description now
                            </button>
                          )}
                        </div>
                      )
                    )}
                  </div>
                );
              })()}

              {/* Quick Video Player Modal */}
              <VideoPlayerModal
                video={quickPlayVideo}
                taskTitle={task.title}
                onClose={() => setQuickPlayVideo(null)}
              />

              {/* Quick Image Lightbox Modal */}
              <ImageLightboxModal
                image={quickPreviewImage}
                taskTitle={task.title}
                onClose={() => setQuickPreviewImage(null)}
              />

              {/* Prominent Quick Run Video Banner if task has uploaded deliverables (Video Editing only) */}
              {isVideoDept && Boolean(task.videos && task.videos.length > 0 && task.videos[0]) && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 18px',
                    background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.15), rgba(168, 85, 247, 0.15))',
                    border: '1px solid rgba(99, 102, 241, 0.35)',
                    borderRadius: 12,
                    marginBottom: 20,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 8,
                        background: '#6366f1',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 2px 8px rgba(99, 102, 241, 0.4)',
                      }}
                    >
                      <Film size={18} color="#ffffff" />
                    </div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#ffffff' }}>
                        Video Deliverable Uploaded ({videosCount})
                      </div>
                      <div style={{ fontSize: 11, color: '#cbd5e1' }}>
                        Latest: <strong style={{ color: '#ffffff' }}>{task.videos![0]?.title || task.videos![0]?.fileName}</strong> by {task.videos![0]?.uploadedBy?.name || 'Employee'}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setQuickPlayVideo(task.videos![0])}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '7px 16px',
                      borderRadius: 8,
                      background: 'linear-gradient(135deg, #22c55e, #16a34a)',
                      border: 'none',
                      color: '#ffffff',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                      boxShadow: '0 2px 10px rgba(34, 197, 94, 0.35)',
                      transition: 'transform 0.15s ease',
                    }}
                    onMouseOver={e => (e.currentTarget.style.transform = 'scale(1.03)')}
                    onMouseOut={e => (e.currentTarget.style.transform = 'scale(1.0)')}
                  >
                    <Play size={14} fill="#ffffff" /> Run Video
                  </button>
                </div>
              )}

              {/* Prominent Quick View Pictures Banner if task has uploaded deliverables (Graphic Designing only) */}
              {isGraphicDept && Boolean(task.images && task.images.length > 0 && task.images[0]) && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 18px',
                    background: 'linear-gradient(135deg, rgba(236, 72, 153, 0.15), rgba(139, 92, 246, 0.15))',
                    border: '1px solid rgba(236, 72, 153, 0.35)',
                    borderRadius: 12,
                    marginBottom: 20,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 8,
                        background: 'linear-gradient(135deg, #ec4899, #8b5cf6)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 2px 8px rgba(236, 72, 153, 0.4)',
                      }}
                    >
                      <ImageIcon size={18} color="#ffffff" />
                    </div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#ffffff' }}>
                        Graphic Work Uploaded ({imagesCount})
                      </div>
                      <div style={{ fontSize: 11, color: '#cbd5e1' }}>
                        Latest: <strong style={{ color: '#ffffff' }}>{task.images![0]?.title || task.images![0]?.fileName}</strong> by {task.images![0]?.uploadedBy?.name || 'Designer'}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setQuickPreviewImage(task.images![0])}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '7px 16px',
                      borderRadius: 8,
                      background: 'linear-gradient(135deg, #ec4899, #8b5cf6)',
                      border: 'none',
                      color: '#ffffff',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                      boxShadow: '0 2px 10px rgba(236, 72, 153, 0.35)',
                      transition: 'transform 0.15s ease',
                    }}
                    onMouseOver={e => (e.currentTarget.style.transform = 'scale(1.03)')}
                    onMouseOut={e => (e.currentTarget.style.transform = 'scale(1.0)')}
                  >
                    <ImageIcon size={14} /> View Pictures
                  </button>
                </div>
              )}

              {/* Prominent Quick View Documents Banner if task has uploaded deliverables (Social Media, SEO, Development) */}
              {isDocDept && Boolean(task.documents && task.documents.length > 0 && task.documents[0]) && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 18px',
                    background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.15), rgba(37, 99, 235, 0.15))',
                    border: '1px solid rgba(6, 182, 212, 0.35)',
                    borderRadius: 12,
                    marginBottom: 20,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 8,
                        background: 'linear-gradient(135deg, #06b6d4, #2563eb)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 2px 8px rgba(6, 182, 212, 0.4)',
                      }}
                    >
                      <FileText size={18} color="#ffffff" />
                    </div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#ffffff' }}>
                        {task.assignedDepartment?.name ? `${task.assignedDepartment.name} Deliverables` : 'Document Deliverables'} Uploaded ({documentsCount})
                      </div>
                      <div style={{ fontSize: 11, color: '#cbd5e1' }}>
                        Latest: <strong style={{ color: '#ffffff' }}>{task.documents![0]?.title || task.documents![0]?.fileName}</strong> by {task.documents![0]?.uploadedBy?.name || 'Employee'}
                      </div>
                    </div>
                  </div>

                  {task.documents![0]?.fileUrl && (
                    <a
                      href={task.documents![0].fileUrl}
                      download={task.documents![0].fileName || 'document'}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '7px 16px',
                        borderRadius: 8,
                        background: 'linear-gradient(135deg, #06b6d4, #2563eb)',
                        border: 'none',
                        color: '#ffffff',
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                        textDecoration: 'none',
                        boxShadow: '0 2px 10px rgba(6, 182, 212, 0.35)',
                        transition: 'transform 0.15s ease',
                      }}
                      onMouseOver={e => (e.currentTarget.style.transform = 'scale(1.03)')}
                      onMouseOut={e => (e.currentTarget.style.transform = 'scale(1.0)')}
                    >
                      <Download size={14} /> Download Document
                    </a>
                  )}
                </div>
              )}

              {/* Tab Navigation */}
              <div style={{
                display: 'flex', gap: 8, borderBottom: '1px solid var(--border)',
                marginBottom: 16, paddingBottom: 2, overflowX: 'auto'
              }}>
                {isVideoDept && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('videos')}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 6,
                      padding: '8px 16px', borderRadius: '8px 8px 0 0',
                      fontSize: 13, fontWeight: 700, cursor: 'pointer',
                      fontFamily: 'var(--font)',
                      background: activeTab === 'videos' ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                      color: activeTab === 'videos' ? 'var(--accent)' : 'var(--text-muted)',
                      border: 'none',
                      borderBottom: `2px solid ${activeTab === 'videos' ? 'var(--accent)' : 'transparent'}`,
                      transition: 'all 0.15s'
                    }}
                  >
                    <Film size={15} />
                    Video Deliverables ({videosCount})
                  </button>
                )}

                {isGraphicDept && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('images')}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 6,
                      padding: '8px 16px', borderRadius: '8px 8px 0 0',
                      fontSize: 13, fontWeight: 700, cursor: 'pointer',
                      fontFamily: 'var(--font)',
                      background: activeTab === 'images' ? 'rgba(236, 72, 153, 0.15)' : 'transparent',
                      color: activeTab === 'images' ? '#f472b6' : 'var(--text-muted)',
                      border: 'none',
                      borderBottom: `2px solid ${activeTab === 'images' ? '#ec4899' : 'transparent'}`,
                      transition: 'all 0.15s'
                    }}
                  >
                    <ImageIcon size={15} />
                    Graphic Deliverables ({imagesCount})
                  </button>
                )}

                {isDocDept && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('documents')}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 6,
                      padding: '8px 16px', borderRadius: '8px 8px 0 0',
                      fontSize: 13, fontWeight: 700, cursor: 'pointer',
                      fontFamily: 'var(--font)',
                      background: activeTab === 'documents' ? 'rgba(6, 182, 212, 0.15)' : 'transparent',
                      color: activeTab === 'documents' ? '#06b6d4' : 'var(--text-muted)',
                      border: 'none',
                      borderBottom: `2px solid ${activeTab === 'documents' ? '#06b6d4' : 'transparent'}`,
                      transition: 'all 0.15s'
                    }}
                  >
                    <FileText size={15} />
                    Deliverables ({documentsCount})
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setActiveTab('modifications')}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 6,
                    padding: '8px 16px', borderRadius: '8px 8px 0 0',
                    fontSize: 13, fontWeight: 700, cursor: 'pointer',
                    fontFamily: 'var(--font)',
                    background: activeTab === 'modifications' ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                    color: activeTab === 'modifications' ? 'var(--accent)' : 'var(--text-muted)',
                    border: 'none',
                    borderBottom: `2px solid ${activeTab === 'modifications' ? 'var(--accent)' : 'transparent'}`,
                    transition: 'all 0.15s'
                  }}
                >
                  <GitBranch size={15} />
                  Modifications ({modsCount})
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('activity')}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 6,
                    padding: '8px 16px', borderRadius: '8px 8px 0 0',
                    fontSize: 13, fontWeight: 700, cursor: 'pointer',
                    fontFamily: 'var(--font)',
                    background: activeTab === 'activity' ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                    color: activeTab === 'activity' ? 'var(--accent)' : 'var(--text-muted)',
                    border: 'none',
                    borderBottom: `2px solid ${activeTab === 'activity' ? 'var(--accent)' : 'transparent'}`,
                    transition: 'all 0.15s'
                  }}
                >
                  <History size={15} />
                  Activity Log ({activitiesCount})
                </button>
              </div>

              {/* Tab Content */}
              <ErrorBoundary componentName="Deliverables / Modifications Tab">
                {activeTab === 'videos' && isVideoDept ? (
                  <TaskVideoSection task={task} />
                ) : activeTab === 'images' && isGraphicDept ? (
                  <TaskImageSection task={task} />
                ) : activeTab === 'documents' && isDocDept ? (
                  <TaskDocumentSection task={task} />
                ) : activeTab === 'modifications' ? (
                  <TaskModifications taskId={task.id} modifications={task.modifications} />
                ) : (
                  <TaskActivityLog activities={task.activities} />
                )}
              </ErrorBoundary>
            </>
          )}
        </div>
      </div>

      <style>{`
        @keyframes fadeIn  { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { opacity: 0; transform: translate(-50%, -46%); } to { opacity: 1; transform: translate(-50%, -50%); } }
      `}</style>
    </>,
    document.body
  );
}

const labelStyle: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 700,
  color: 'var(--text-muted)',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  marginBottom: 2,
};

const selectStyle: React.CSSProperties = {
  width: '100%',
  padding: '6px 10px',
  background: 'var(--bg-input)',
  border: '1px solid var(--border)',
  borderRadius: 8,
  boxShadow: 'var(--neu-inset-sm)',
  color: 'var(--text-primary)',
  fontSize: 13,
  fontWeight: 600,
  fontFamily: 'var(--font)',
  outline: 'none',
  cursor: 'pointer',
  colorScheme: 'inherit',
};
