import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTasks, useUpdateTaskStatus } from '../../hooks/useTasks';
import { Task, TaskStatus } from '../../types/task';
import { TaskDetailDrawer } from '../../components/task/TaskDetailDrawer';
import { AiInsightsPanel } from '../../components/ai/AiInsightsPanel';
import { 
  CheckCircle2, Clock, AlertTriangle, PlayCircle, Eye, 
  Calendar, CheckSquare, ChevronRight, ChevronLeft, UserCheck, Layers, XCircle, GitBranch, Film, Image as ImageIcon, FileText 
} from 'lucide-react';

interface KanbanColumn {
  id: string;
  title: string;
  statuses: TaskStatus[];
  color: string;
  icon: React.ReactNode;
}

const KANBAN_COLUMNS: KanbanColumn[] = [
  {
    id: 'todo',
    title: 'Pending',
    statuses: ['PENDING', 'BACKLOG'],
    color: '#3b82f6',
    icon: <Clock size={16} color="#3b82f6" />
  },
  {
    id: 'in_progress',
    title: 'In Progress',
    statuses: ['IN_PROGRESS'],
    color: '#8b5cf6',
    icon: <PlayCircle size={16} color="#8b5cf6" />
  },
  {
    id: 'in_review',
    title: 'In Review',
    statuses: ['IN_REVIEW', 'BLOCKED'],
    color: '#f59e0b',
    icon: <Eye size={16} color="#f59e0b" />
  },
  {
    id: 'completed',
    title: 'Completed',
    statuses: ['COMPLETED'],
    color: '#10b981',
    icon: <CheckCircle2 size={16} color="#10b981" />
  },
  {
    id: 'dropped',
    title: 'Dropped',
    statuses: ['CANCELLED'],
    color: '#ef4444',
    icon: <XCircle size={16} color="#ef4444" />
  }
];

export function EmployeeKanbanDashboard() {
  const { user } = useAuth();
  const { data: tasksData, isLoading } = useTasks();
  const updateStatus = useUpdateTaskStatus();
  
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  const allTasks: Task[] = tasksData?.data ?? [];
  
  // Strict filtering: Only tasks assigned to THIS specific employee
  const myTasks = user
    ? allTasks.filter(t => t.assignedEmployee?.id === user.id || t.assignedEmployees?.some(e => e.id === user.id))
    : allTasks.filter(t => Boolean(t.assignedEmployee) || (t.assignedEmployees && t.assignedEmployees.length > 0));

  // Compute metrics
  const totalAssigned = myTasks.length;
  const inProgressCount = myTasks.filter(t => t.status === 'IN_PROGRESS').length;
  const inReviewCount = myTasks.filter(t => t.status === 'IN_REVIEW' || t.status === 'BLOCKED').length;
  const completedCount = myTasks.filter(t => t.status === 'COMPLETED').length;
  const droppedCount = myTasks.filter(t => t.status === 'CANCELLED').length;

  const handleStatusChange = (taskId: string, newStatus: TaskStatus, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    updateStatus.mutate({ id: taskId, status: newStatus });
  };

  return (
    <div style={{ padding: '0 0 40px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: -0.5 }}>
              My Workspace
            </h1>
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.3)',
              color: 'var(--accent)', padding: '4px 12px', borderRadius: 99,
              fontSize: 12, fontWeight: 600
            }}>
              <UserCheck size={14} /> {user?.name || 'Employee View'} ({user?.department?.name || 'General'})
            </span>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 4 }}>
            Track and update your assigned tasks across the Kanban workflow.
          </p>
        </div>
      </div>

      {/* Metrics Banner */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 32
      }}>
        {[
          { label: 'Assigned to Me', count: totalAssigned, color: '#6366f1', icon: <Layers size={18} color="#6366f1" /> },
          { label: 'In Progress', count: inProgressCount, color: '#8b5cf6', icon: <PlayCircle size={18} color="#8b5cf6" /> },
          { label: 'In Review', count: inReviewCount, color: '#f59e0b', icon: <Eye size={18} color="#f59e0b" /> },
          { label: 'Completed', count: completedCount, color: '#10b981', icon: <CheckCircle2 size={18} color="#10b981" /> },
          { label: 'Dropped', count: droppedCount, color: '#ef4444', icon: <XCircle size={18} color="#ef4444" /> },
        ].map((m, idx) => (
          <div key={idx} style={{
            background: 'var(--bg-card)', border: '1px solid var(--border)',
            borderRadius: 14, padding: '18px 20px', display: 'flex',
            alignItems: 'center', justifyContent: 'space-between'
          }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {m.label}
              </div>
              <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4, color: 'var(--text-primary)' }}>
                {m.count}
              </div>
            </div>
            <div style={{
              width: 42, height: 42, borderRadius: 12, background: `${m.color}15`,
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              {m.icon}
            </div>
          </div>
        ))}
      </div>

      {/* AI Priority Advisor & Progress Summary */}
      <AiInsightsPanel />

      {/* Kanban Board */}
      {isLoading ? (
        <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-muted)' }}>
          Loading your task board...
        </div>
      ) : (
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 16,
          alignItems: 'start'
        }}>
          {KANBAN_COLUMNS.map((col) => {
            const colTasks = myTasks.filter(t => col.statuses.includes(t.status));

            return (
              <div key={col.id} style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                borderRadius: 16,
                padding: 16,
                minHeight: 520,
                display: 'flex',
                flexDirection: 'column'
              }}>
                {/* Column Header */}
                <div style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  paddingBottom: 14, marginBottom: 14, borderBottom: '1px solid var(--border)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {col.icon}
                    <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)' }}>
                      {col.title}
                    </span>
                  </div>
                  <span style={{
                    background: `${col.color}20`, color: col.color,
                    padding: '2px 8px', borderRadius: 99, fontSize: 12, fontWeight: 700
                  }}>
                    {colTasks.length}
                  </span>
                </div>

                {/* Cards Container */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {colTasks.length === 0 ? (
                    <div style={{
                      padding: '40px 12px', textAlign: 'center',
                      color: 'var(--text-muted)', fontSize: 13,
                      border: '1px dashed var(--border)', borderRadius: 12
                    }}>
                      No tasks in {col.title.toLowerCase()}
                    </div>
                  ) : (
                    colTasks.map((task) => {
                      const completedSubtasks = task.subtasks?.filter(s => s.isCompleted).length || 0;
                      const totalSubtasks = task.subtasks?.length || 0;
                      const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'COMPLETED';

                      return (
                        <div
                          key={task.id}
                          onClick={() => setSelectedTaskId(task.id)}
                          style={{
                            background: 'var(--bg-input)',
                            border: '1px solid var(--border)',
                            borderRadius: 12,
                            padding: 16,
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                            boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
                            position: 'relative'
                          }}
                          onMouseOver={e => {
                            e.currentTarget.style.borderColor = col.color;
                            e.currentTarget.style.transform = 'translateY(-2px)';
                            e.currentTarget.style.boxShadow = `0 6px 16px ${col.color}25`;
                          }}
                          onMouseOut={e => {
                            e.currentTarget.style.borderColor = 'var(--border)';
                            e.currentTarget.style.transform = 'translateY(0)';
                            e.currentTarget.style.boxShadow = '0 2px 6px rgba(0,0,0,0.2)';
                          }}
                        >
                          {/* Priority & Modification badge */}
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <span className={`badge badge-priority-${task.priority.toLowerCase()}`}>
                                {task.priority}
                              </span>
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
                                }} title={`${task.videos.length} video deliverable(s) uploaded`}>
                                  <Film size={10} /> {task.videos.length} Video{task.videos.length > 1 ? 's' : ''}
                                </span>
                              )}
                              {task.assignedDepartment?.name?.toLowerCase().includes('graphic') && task.images && task.images.length > 0 && (
                                <span style={{
                                  display: 'inline-flex', alignItems: 'center', gap: 3,
                                  fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 4,
                                  background: 'rgba(236, 72, 153, 0.15)', color: '#f472b6',
                                  border: '1px solid rgba(236, 72, 153, 0.3)'
                                }} title={`${task.images.length} graphic deliverable(s) uploaded`}>
                                  <ImageIcon size={10} /> {task.images.length} Image{task.images.length > 1 ? 's' : ''}
                                </span>
                              )}
                            </div>
                            {task.assignedDepartment && (
                              <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 500 }}>
                                {task.assignedDepartment.name}
                              </span>
                            )}
                          </div>

                          {/* Title */}
                          <div style={{
                            fontSize: 14, fontWeight: 600, color: 'var(--text-primary)',
                            lineHeight: 1.4, marginBottom: 8
                          }}>
                            {task.title}
                          </div>

                          {/* Description snippet */}
                          {(task.description || (task.employeeDescriptions && task.employeeDescriptions.length > 0)) && (
                            <div style={{
                              fontSize: 12, color: 'var(--text-secondary)',
                              lineHeight: 1.4, marginBottom: 12,
                              display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                              overflow: 'hidden'
                            }}>
                              {task.description || task.employeeDescriptions?.[0]?.content}
                            </div>
                          )}

                          {/* Footer metadata */}
                          <div style={{
                            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                            paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.05)',
                            fontSize: 11, color: 'var(--text-muted)'
                          }}>
                            {/* Subtasks pill & Employee descriptions pill */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              {totalSubtasks > 0 && (
                                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                  <CheckSquare size={12} color="var(--accent)" />
                                  {completedSubtasks}/{totalSubtasks}
                                </span>
                              )}
                              {task.employeeDescriptions && task.employeeDescriptions.length > 0 && (
                                <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--accent)' }} title="Employee descriptions added">
                                  <FileText size={12} /> {task.employeeDescriptions.length}
                                </span>
                              )}
                            </div>

                            {/* Due date */}
                            {task.dueDate && (
                              <span style={{
                                display: 'flex', alignItems: 'center', gap: 4,
                                color: isOverdue ? '#ef4444' : 'var(--text-muted)',
                                fontWeight: isOverdue ? 600 : 400
                              }}>
                                <Calendar size={12} />
                                {new Date(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                              </span>
                            )}
                          </div>

                          {/* Direct Quick Action Bar */}
                          <div style={{
                            marginTop: 12, paddingTop: 10, borderTop: '1px dashed var(--border)',
                            display: 'flex', alignItems: 'center', justifyContent: 'space-between'
                          }}>
                            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 500 }}>
                              Change Status:
                            </span>
                            <div style={{ display: 'flex', gap: 4 }}>
                              {col.id !== 'todo' && (
                                <button
                                  type="button"
                                  title="Move to Pending"
                                  onClick={(e) => handleStatusChange(task.id, 'PENDING', e)}
                                  style={actionBtnStyle}
                                >
                                  <ChevronLeft size={13} />
                                </button>
                              )}
                              {col.id !== 'in_progress' && (
                                <button
                                  type="button"
                                  title="Move to In Progress"
                                  onClick={(e) => handleStatusChange(task.id, 'IN_PROGRESS', e)}
                                  style={{ ...actionBtnStyle, color: '#8b5cf6' }}
                                >
                                  ⚡
                                </button>
                              )}
                              {col.id !== 'in_review' && (
                                <button
                                  type="button"
                                  title="Move to Review"
                                  onClick={(e) => handleStatusChange(task.id, 'IN_REVIEW', e)}
                                  style={{ ...actionBtnStyle, color: '#f59e0b' }}
                                >
                                  🔍
                                </button>
                              )}
                              {col.id !== 'completed' && (
                                <button
                                  type="button"
                                  title="Mark Completed"
                                  onClick={(e) => handleStatusChange(task.id, 'COMPLETED', e)}
                                  style={{ ...actionBtnStyle, color: '#10b981' }}
                                >
                                  <CheckCircle2 size={13} />
                                </button>
                              )}
                              {col.id !== 'dropped' && (
                                <button
                                  type="button"
                                  title="Drop Task"
                                  onClick={(e) => handleStatusChange(task.id, 'CANCELLED', e)}
                                  style={{ ...actionBtnStyle, color: '#ef4444' }}
                                >
                                  <XCircle size={13} />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Task detail drawer */}
      <TaskDetailDrawer
        taskId={selectedTaskId}
        onClose={() => setSelectedTaskId(null)}
      />
    </div>
  );
}

const actionBtnStyle: React.CSSProperties = {
  background: 'var(--bg-card)',
  border: '1px solid var(--border)',
  color: 'var(--text-secondary)',
  borderRadius: 6,
  padding: '3px 6px',
  fontSize: 11,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  transition: 'all 0.15s'
};
