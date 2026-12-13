import React, { useState, useMemo } from 'react';
import { useTasks, useDeleteTask, useBulkDeleteTasks } from '../hooks/useTasks';
import { PriorityBadge } from '../components/common/PriorityBadge';
import { StatusBadge } from '../components/common/StatusBadge';
import { TaskDetailDrawer } from '../components/task/TaskDetailDrawer';
import { Task } from '../types/task';
import { Filter, AlertTriangle, ChevronLeft, ChevronRight, Trash2, CheckSquare, Square, GitBranch, FileSpreadsheet, Film, Image as ImageIcon, Edit2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ImportTasksModal } from '../components/task/ImportTasksModal';

const departments = [
  { dbName: 'Video Editing', color: '#f97316' },
  { dbName: 'Development', color: '#6366f1' },
  { dbName: 'SEO', color: '#22c55e' },
  { dbName: 'Content Writing', color: '#f59e0b' },
  { dbName: 'Graphics', color: '#a855f7' },
];

function getDeptColor(name?: string | null) {
  return departments.find(d => d.dbName === name)?.color ?? 'var(--text-muted)';
}

function isOverdue(task: Task): boolean {
  if (!task.dueDate) return false;
  return new Date(task.dueDate) < new Date() && task.status !== 'COMPLETED' && task.status !== 'CANCELLED';
}

const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: 'All Statuses' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'IN_REVIEW', label: 'In Review' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

const PRIORITY_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: 'All Priorities' },
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'URGENT', label: 'Urgent' },
];

const DATE_PRESETS: { value: string; label: string }[] = [
  { value: '', label: 'All Dates' },
  { value: 'TODAY', label: 'Due Today' },
  { value: 'THIS_WEEK', label: 'Due This Week' },
  { value: 'THIS_MONTH', label: 'Due This Month' },
  { value: 'UPCOMING', label: 'Upcoming' },
  { value: 'OVERDUE', label: 'Overdue' },
  { value: 'CUSTOM', label: 'Custom Date Range...' },
];

function matchesTaskDate(task: Task, preset: string, startDate: string, endDate: string): boolean {
  const targetDate = task.dueDate ? new Date(task.dueDate) : new Date(task.createdAt);
  const now = new Date();

  if (preset === 'OVERDUE') {
    return Boolean(task.dueDate && new Date(task.dueDate) < now && task.status !== 'COMPLETED' && task.status !== 'CANCELLED');
  }

  if (preset === 'TODAY') {
    if (!task.dueDate) return false;
    const dueStr = new Date(task.dueDate).toISOString().split('T')[0];
    const todayStr = now.toISOString().split('T')[0];
    return dueStr === todayStr;
  }

  if (preset === 'THIS_WEEK') {
    if (!task.dueDate) return false;
    const due = new Date(task.dueDate);
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0,0,0,0);
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 7);
    return due >= startOfWeek && due < endOfWeek;
  }

  if (preset === 'THIS_MONTH') {
    if (!task.dueDate) return false;
    const due = new Date(task.dueDate);
    return due.getMonth() === now.getMonth() && due.getFullYear() === now.getFullYear();
  }

  if (preset === 'UPCOMING') {
    if (!task.dueDate) return false;
    return new Date(task.dueDate) >= now;
  }

  if (preset === 'CUSTOM' || startDate || endDate) {
    if (startDate) {
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      if (targetDate < start) return false;
    }
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      if (targetDate > end) return false;
    }
    return true;
  }

  return true;
}

const PAGE_SIZE = 10;

export function TaskShowPage() {
  const { user } = useAuth();
  const canManage = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN' || user?.role === 'DEPARTMENT_HEAD';

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [editOnOpen, setEditOnOpen] = useState(false);
  const [selectedTaskIds, setSelectedTaskIds] = useState<Set<string>>(new Set());
  const [filterDept, setFilterDept] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [filterDatePreset, setFilterDatePreset] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);
  const [importModalOpen, setImportModalOpen] = useState(false);

  // Fetch all tasks for client-side filtering and viewing
  const { data, isLoading, isError } = useTasks();
  const deleteTask = useDeleteTask();
  const bulkDeleteTasks = useBulkDeleteTasks();
  const allTasks: Task[] = data?.data ?? [];

  const ledDeptIds = useMemo(() => user?.headedDepartments?.map(d => d.id) || [], [user]);
  const ledDeptNames = useMemo(() => user?.headedDepartments?.map(d => d.name) || [], [user]);

  const availableDeptOptions = useMemo(() => {
    if (user?.role === 'DEPARTMENT_HEAD') {
      return departments.filter(d => ledDeptNames.includes(d.dbName));
    }
    return departments;
  }, [user, ledDeptNames]);

  const userScopedTasks = useMemo(() => {
    if (user?.role === 'DEPARTMENT_HEAD') {
      return allTasks.filter(t => t.assignedDepartment?.id && ledDeptIds.includes(t.assignedDepartment.id));
    }
    return allTasks;
  }, [allTasks, user, ledDeptIds]);

  const filtered = useMemo(() => {
    return userScopedTasks.filter(t => {
      if (filterDept && t.assignedDepartment?.name !== filterDept) return false;
      if (filterStatus && t.status !== filterStatus) return false;
      if (filterPriority && t.priority !== filterPriority) return false;
      if (!matchesTaskDate(t, filterDatePreset, startDate, endDate)) return false;
      return true;
    });
  }, [userScopedTasks, filterDept, filterStatus, filterPriority, filterDatePreset, startDate, endDate]);

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Check if all items in current view/filtered set are selected
  const allSelectedInFiltered = filtered.length > 0 && filtered.every(t => selectedTaskIds.has(t.id));
  const someSelectedInFiltered = filtered.some(t => selectedTaskIds.has(t.id));

  const handleToggleSelectAll = () => {
    if (allSelectedInFiltered) {
      // Unselect all in current filtered list
      const next = new Set(selectedTaskIds);
      filtered.forEach(t => next.delete(t.id));
      setSelectedTaskIds(next);
    } else {
      // Select all in current filtered list
      const next = new Set(selectedTaskIds);
      filtered.forEach(t => next.add(t.id));
      setSelectedTaskIds(next);
    }
  };

  const handleToggleTaskSelect = (taskId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = new Set(selectedTaskIds);
    if (next.has(taskId)) {
      next.delete(taskId);
    } else {
      next.add(taskId);
    }
    setSelectedTaskIds(next);
  };

  const handleSingleDelete = (task: Task, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm(`Are you sure you want to delete task "${task.title}"?`)) {
      deleteTask.mutate(task.id, {
        onSuccess: () => {
          setSelectedTaskIds(prev => {
            const next = new Set(prev);
            next.delete(task.id);
            return next;
          });
        },
        onError: (err: any) => {
          alert(err?.response?.data?.message || 'Failed to delete task.');
        }
      });
    }
  };

  const handleBulkDelete = () => {
    const ids = Array.from(selectedTaskIds);
    if (ids.length === 0) return;
    if (window.confirm(`Are you sure you want to delete ${ids.length} selected tasks?`)) {
      bulkDeleteTasks.mutate(ids, {
        onSuccess: () => {
          setSelectedTaskIds(new Set());
        },
        onError: (err: any) => {
          alert(err?.response?.data?.message || 'Failed to delete tasks.');
        }
      });
    }
  };

  const selectStyle: React.CSSProperties = {
    background: 'var(--bg-input)', border: '1px solid var(--border)',
    color: 'var(--text-primary)', borderRadius: 8, padding: '7px 12px',
    fontSize: 13, fontFamily: 'var(--font)', outline: 'none', cursor: 'pointer',
  };

  return (
    <div style={{ padding: '0 0 40px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 4 }}>All Tasks</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Track every task across the organization</p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {canManage && (
            <button
              onClick={() => setImportModalOpen(true)}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                background: 'rgba(34, 197, 94, 0.15)', border: '1px solid rgba(34, 197, 94, 0.3)',
                color: '#4ade80', borderRadius: 8, padding: '6px 14px', fontSize: 13,
                fontWeight: 700, cursor: 'pointer', transition: 'all 0.15s'
              }}
            >
              <FileSpreadsheet size={15} /> Import Excel
            </button>
          )}

          {canManage && selectedTaskIds.size > 0 && (
            <button
              onClick={handleBulkDelete}
              disabled={bulkDeleteTasks.isPending}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.3)',
                color: '#ef4444', borderRadius: 8, padding: '6px 14px', fontSize: 13,
                fontWeight: 700, cursor: 'pointer', boxShadow: '0 2px 10px rgba(239,68,68,0.2)',
                transition: 'all 0.15s'
              }}
            >
              <Trash2 size={15} /> Delete Selected ({selectedTaskIds.size})
            </button>
          )}

          <span style={{
            background: 'var(--bg-input)', border: '1px solid var(--border)',
            padding: '4px 14px', borderRadius: 99, fontSize: 12, fontWeight: 600,
            color: 'var(--text-secondary)'
          }}>
            {filtered.length} {filtered.length === 1 ? 'task' : 'tasks'}
          </span>
        </div>
      </div>

      {/* Filter Bar */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20,
        padding: '14px 20px', background: 'var(--bg-card)',
        border: '1px solid var(--border)', borderRadius: 12, flexWrap: 'wrap'
      }}>
        <Filter size={15} color="var(--text-muted)" />
        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginRight: 4 }}>Filter:</span>

        <select style={selectStyle} value={filterDept} onChange={e => { setFilterDept(e.target.value); setPage(1); }}>
          <option value="">All Departments</option>
          {availableDeptOptions.map(d => <option key={d.dbName} value={d.dbName}>{d.dbName}</option>)}
        </select>

        <select style={selectStyle} value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }}>
          {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>

        <select style={selectStyle} value={filterPriority} onChange={e => { setFilterPriority(e.target.value); setPage(1); }}>
          {PRIORITY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>

        {/* Date Filter Dropdown */}
        <select
          style={selectStyle}
          value={filterDatePreset}
          onChange={e => {
            setFilterDatePreset(e.target.value);
            if (e.target.value !== 'CUSTOM') {
              setStartDate('');
              setEndDate('');
            }
            setPage(1);
          }}
        >
          {DATE_PRESETS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>

        {/* From - To Custom Date Pickers */}
        {(filterDatePreset === 'CUSTOM' || startDate || endDate) && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>From:</span>
            <input
              type="date"
              value={startDate}
              onChange={e => { setStartDate(e.target.value); setPage(1); }}
              style={{ ...selectStyle, colorScheme: 'dark', padding: '5px 10px' }}
            />
            <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>To:</span>
            <input
              type="date"
              value={endDate}
              onChange={e => { setEndDate(e.target.value); setPage(1); }}
              style={{ ...selectStyle, colorScheme: 'dark', padding: '5px 10px' }}
            />
          </div>
        )}

        {(filterDept || filterStatus || filterPriority || filterDatePreset || startDate || endDate) && (
          <button
            onClick={() => {
              setFilterDept('');
              setFilterStatus('');
              setFilterPriority('');
              setFilterDatePreset('');
              setStartDate('');
              setEndDate('');
              setPage(1);
            }}
            style={{
              background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
              color: '#ef4444', borderRadius: 6, padding: '5px 12px', fontSize: 12,
              fontWeight: 600, cursor: 'pointer', marginLeft: 'auto'
            }}
          >
            Clear Filters
          </button>
        )}
      </div>

      {/* Table */}
      <div className="table-responsive" style={{
        background: 'var(--bg-card)', border: '1px solid var(--border)',
        borderRadius: 16, overflow: 'hidden'
      }}>
        {isLoading ? (
          <div style={{ padding: 60, textAlign: 'center', color: 'var(--text-muted)' }}>Loading tasks...</div>
        ) : isError ? (
          <div style={{ padding: 32, display: 'flex', alignItems: 'center', gap: 10, color: '#ef4444' }}>
            <AlertTriangle size={18} /> Unable to load tasks.
          </div>
        ) : paginated.length === 0 ? (
          <div style={{ padding: '60px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
            No tasks match the selected filters.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'var(--bg-input)', borderBottom: '1px solid var(--border)' }}>
                {canManage && (
                  <th style={{ padding: '14px 16px', width: 44, textAlign: 'center' }}>
                    <input
                      type="checkbox"
                      checked={allSelectedInFiltered}
                      onChange={handleToggleSelectAll}
                      style={{ cursor: 'pointer', width: 16, height: 16, accentColor: 'var(--accent)' }}
                      title="Select all tasks"
                    />
                  </th>
                )}
                {['Task', 'Status', 'Priority', 'Department', 'Assigned To', 'Due Date'].map(col => (
                  <th key={col} style={{
                    padding: '14px 20px', textAlign: 'left',
                    fontSize: 11, fontWeight: 700, color: 'var(--text-muted)',
                    textTransform: 'uppercase', letterSpacing: '0.05em'
                  }}>{col}</th>
                ))}
                {canManage && (
                  <th style={{ padding: '14px 20px', textAlign: 'right', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Actions
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {paginated.map(task => {
                const deptColor = getDeptColor(task.assignedDepartment?.name);
                const overdue = isOverdue(task);
                const isSelected = selectedTaskIds.has(task.id);

                return (
                  <tr
                    key={task.id}
                    style={{
                      borderBottom: '1px solid var(--border)', cursor: 'pointer', transition: 'background 0.12s',
                      background: isSelected ? 'var(--accent-light)' : 'transparent'
                    }}
                    onMouseOver={e => { if (!isSelected) e.currentTarget.style.background = 'var(--bg-card-hover)'; }}
                    onMouseOut={e => { if (!isSelected) e.currentTarget.style.background = 'transparent'; }}
                    onClick={() => { setEditOnOpen(false); setSelectedTaskId(task.id); }}
                  >
                    {/* Checkbox */}
                    {canManage && (
                      <td style={{ padding: '14px 16px', textAlign: 'center' }} onClick={e => handleToggleTaskSelect(task.id, e)}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => { }}
                          style={{ cursor: 'pointer', width: 16, height: 16, accentColor: 'var(--accent)' }}
                        />
                      </td>
                    )}

                    {/* Task */}
                    <td style={{ padding: '14px 20px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 8, height: 8, borderRadius: '50%', background: deptColor, flexShrink: 0 }} />
                        <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>{task.title}</span>
                        {task.modifications && task.modifications.length > 0 && (
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: 3,
                            fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 4,
                            background: 'rgba(99, 102, 241, 0.15)', color: 'var(--accent)',
                            border: '1px solid rgba(99, 102, 241, 0.3)'
                          }}>
                            <GitBranch size={10} /> Mod #{task.modifications.length}
                          </span>
                        )}
                        {task.assignedDepartment?.name?.toLowerCase().includes('video') && task.videos && task.videos.length > 0 && (
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: 3,
                            fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 4,
                            background: 'rgba(34, 197, 94, 0.15)', color: '#22c55e',
                            border: '1px solid rgba(34, 197, 94, 0.3)'
                          }} title={`${task.videos.length} video deliverable(s)`}>
                            <Film size={10} /> {task.videos.length} Video{task.videos.length > 1 ? 's' : ''}
                          </span>
                        )}
                        {task.assignedDepartment?.name?.toLowerCase().includes('graphic') && task.images && task.images.length > 0 && (
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: 3,
                            fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 4,
                            background: 'rgba(236, 72, 153, 0.15)', color: '#f472b6',
                            border: '1px solid rgba(236, 72, 153, 0.3)'
                          }} title={`${task.images.length} graphic deliverable(s)`}>
                            <ImageIcon size={10} /> {task.images.length} Image{task.images.length > 1 ? 's' : ''}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Status */}
                    <td style={{ padding: '14px 20px' }}>
                      <StatusBadge status={task.status} />
                    </td>

                    {/* Priority */}
                    <td style={{ padding: '14px 20px' }}>
                      <PriorityBadge priority={task.priority} />
                    </td>

                    {/* Department */}
                    <td style={{ padding: '14px 20px' }}>
                      {task.assignedDepartment?.name ? (
                        <span style={{
                          fontSize: 12, fontWeight: 600, padding: '3px 10px', borderRadius: 99,
                          background: `${deptColor}20`, color: deptColor, border: `1px solid ${deptColor}40`
                        }}>
                          {task.assignedDepartment.name}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>—</span>
                      )}
                    </td>

                    {/* Assigned To (read-only) */}
                    <td style={{ padding: '14px 20px' }}>
                      {(() => {
                        const assignees = (task.assignedEmployees && task.assignedEmployees.length > 0)
                          ? task.assignedEmployees
                          : (task.assignedEmployee ? [task.assignedEmployee] : []);
                        if (assignees.length === 0) {
                          return <span style={{ color: 'var(--text-muted)' }}>—</span>;
                        }
                        return (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center' }}>
                            {assignees.map(emp => (
                              <span
                                key={emp.id}
                                style={{
                                  display: 'inline-flex', alignItems: 'center', gap: 4,
                                  padding: '2px 8px', borderRadius: 6, fontSize: 12, fontWeight: 500,
                                  background: 'var(--bg-input)', border: '1px solid var(--border)',
                                  color: 'var(--text-primary)'
                                }}
                              >
                                {emp.name}
                              </span>
                            ))}
                          </div>
                        );
                      })()}
                    </td>

                    {/* Due Date */}
                    <td style={{ padding: '14px 20px' }}>
                      <span style={{
                        fontSize: 13, fontWeight: overdue ? 600 : 400,
                        color: overdue ? '#ef4444' : 'var(--text-secondary)'
                      }}>
                        {task.dueDate
                          ? new Date(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                          : '—'}
                        {overdue && <span style={{ marginLeft: 6, fontSize: 11, color: '#ef4444' }}>Overdue</span>}
                      </span>
                    </td>

                    {/* Actions: Edit & Delete */}
                    {canManage && (
                      <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <button
                            title="Edit Task"
                            onClick={e => {
                              e.stopPropagation();
                              setEditOnOpen(true);
                              setSelectedTaskId(task.id);
                            }}
                            className="neu-btn"
                            style={{ padding: '6px 10px', fontSize: 12 }}
                          >
                            <Edit2 size={13} /> Edit
                          </button>
                          <button
                            title="Delete Task"
                            disabled={deleteTask.isPending}
                            onClick={e => handleSingleDelete(task, e)}
                            style={{
                              background: 'var(--red-light)', border: '1px solid var(--red)',
                              color: 'var(--red)', borderRadius: 8, padding: '6px 10px', cursor: 'pointer',
                              display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 600,
                              transition: 'all 0.15s'
                            }}
                          >
                            <Trash2 size={14} /> Delete
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 20 }}>
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            style={{
              background: 'var(--bg-input)', border: '1px solid var(--border)',
              color: page === 1 ? 'var(--text-muted)' : 'var(--text-primary)',
              borderRadius: 8, padding: '6px 10px', cursor: page === 1 ? 'default' : 'pointer'
            }}
          >
            <ChevronLeft size={16} />
          </button>
          <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            style={{
              background: 'var(--bg-input)', border: '1px solid var(--border)',
              color: page === totalPages ? 'var(--text-muted)' : 'var(--text-primary)',
              borderRadius: 8, padding: '6px 10px', cursor: page === totalPages ? 'default' : 'pointer'
            }}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}

      <TaskDetailDrawer
        taskId={selectedTaskId}
        initialEdit={editOnOpen}
        onClose={() => { setSelectedTaskId(null); setEditOnOpen(false); }}
      />
      <ImportTasksModal isOpen={importModalOpen} onClose={() => setImportModalOpen(false)} />
    </div>
  );
}
