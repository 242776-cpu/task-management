import { useAuth } from '../../context/AuthContext';
import { useTasks } from '../../hooks/useTasks';
import { useUsers } from '../../hooks/useUsers';
import { Task } from '../../types/task';
import { TaskDetailDrawer } from '../../components/task/TaskDetailDrawer';
import { CreateTaskModal } from '../../components/task/CreateTaskModal';
import { AlertCircle, User as UserIcon, Briefcase, Activity, CheckCircle2, Clock, Plus, ListChecks, AlertTriangle, Eye, XCircle, FileSpreadsheet, ShieldAlert, Film, Image as ImageIcon } from 'lucide-react';
import { useState } from 'react';
import { CreateDepartmentModal } from '../../components/department/CreateDepartmentModal';
import { AnalyticsSection } from '../../components/dashboard/AnalyticsSection';
import { AiInsightsPanel } from '../../components/ai/AiInsightsPanel';
import { ImportTasksModal } from '../../components/task/ImportTasksModal';

interface StatCardProps {
  value: number;
  label: string;
  icon: React.ReactNode;
  iconBg: string;
  gradientStart: string;
  gradientEnd: string;
}

function StatCard({ value, label, icon, iconBg, gradientStart, gradientEnd }: StatCardProps) {
  return (
    <div
      className="stat-card"
      style={{ '--accent-gradient': `linear-gradient(90deg, ${gradientStart}, ${gradientEnd})` } as React.CSSProperties}
    >
      <div className="stat-card-top">
        <div className="stat-icon" style={{ background: iconBg }}>{icon}</div>
      </div>
      <div>
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
      </div>
    </div>
  );
}

export function TeamLeadDashboard() {
  const { activeUser } = useAuth();
  const ledDepartments = activeUser?.headedDepartments || [];
  const ledDeptIds = ledDepartments.map(d => d.id);
  const ledDeptNames = ledDepartments.map(d => d.name);

  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [createTaskModalOpen, setCreateTaskModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);

  const { data: usersData, isLoading: usersLoading } = useUsers();
  const { data: tasksData, isLoading: tasksLoading } = useTasks();

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  const rawTasks: Task[] = tasksData?.data ?? [];

  // SCOPED FILTERING: Only show tasks belonging to departments assigned to this Team Lead
  const allTasks = ledDeptIds.length > 0
    ? rawTasks.filter(t => t.assignedDepartment?.id && ledDeptIds.includes(t.assignedDepartment.id))
    : [];

  // Unassigned queue - scoped to assigned led departments
  const unassignedTasks = allTasks.filter(t =>
    t.assignedDepartment?.id &&
    (!t.assignedEmployees || t.assignedEmployees.length === 0) &&
    !t.assignedEmployee?.id &&
    t.status !== 'COMPLETED' &&
    t.status !== 'CANCELLED'
  );

  // Upcoming deadlines: tasks with dueDate, not completed/cancelled, sorted by nearest first
  const upcomingTasks = [...allTasks]
    .filter(t => t.dueDate && t.status !== 'COMPLETED' && t.status !== 'CANCELLED')
    .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime());

  // Filter users to only show Employees belonging to the departments led by this Team Lead
  const employeeUsers = (usersData?.filter(u => u.role === 'EMPLOYEE') || []).filter(u =>
    Boolean(u.departmentId && ledDeptIds.includes(u.departmentId))
  );

  // Compute stats metrics for Team Lead Portal
  const total = allTasks.length;
  const completed = allTasks.filter(t => t.status === 'COMPLETED').length;
  const inProgress = allTasks.filter(t => t.status === 'IN_PROGRESS').length;
  const pending = allTasks.filter(t => t.status === 'PENDING' || t.status === 'BACKLOG').length;
  const inReview = allTasks.filter(t => t.status === 'IN_REVIEW' || t.status === 'BLOCKED').length;
  const overdue = allTasks.filter(t => t.dueDate && new Date(t.dueDate) < new Date() && t.status !== 'COMPLETED' && t.status !== 'CANCELLED').length;
  const dropped = allTasks.filter(t => t.status === 'CANCELLED').length;

  // Workload mapping - ONLY EMPLOYEES IN LED DEPARTMENTS
  const workload = new Map<string, number>();
  employeeUsers.forEach(u => workload.set(u.id, 0));
  allTasks.forEach(t => {
    if (t.status !== 'COMPLETED' && t.status !== 'CANCELLED') {
      const assignees = (t.assignedEmployees && t.assignedEmployees.length > 0)
        ? t.assignedEmployees
        : (t.assignedEmployee ? [t.assignedEmployee] : []);
      assignees.forEach(emp => {
        if (workload.has(emp.id)) {
          workload.set(emp.id, workload.get(emp.id)! + 1);
        }
      });
    }
  });

  return (
    <div style={{ padding: '0 0 40px' }}>
      {/* Banner if no departments assigned */}
      {ledDeptIds.length === 0 && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 12, padding: '16px 20px',
          borderRadius: 14, marginBottom: 28, background: 'rgba(245, 158, 11, 0.12)',
          border: '1px solid rgba(245, 158, 11, 0.3)', color: '#f59e0b'
        }}>
          <ShieldAlert size={24} style={{ flexShrink: 0 }} />
          <div>
            <div style={{ fontWeight: 700, fontSize: 15 }}>No Departments Assigned</div>
            <div style={{ fontSize: 13, opacity: 0.9, marginTop: 2 }}>
              You currently have no departments assigned to your Team Lead profile. Please ask an Admin to assign department(s) to you in Team Members settings.
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 32 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 8 }}>Team Lead Portal</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Managing Departments:</span>
            {ledDeptNames.length > 0 ? (
              ledDeptNames.map(name => (
                <span key={name} style={{
                  fontSize: 12, fontWeight: 700, padding: '3px 10px', borderRadius: 99,
                  background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b',
                  border: '1px solid rgba(245, 158, 11, 0.3)'
                }}>
                  {name}
                </span>
              ))
            ) : (
              <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>None assigned</span>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={() => setImportModalOpen(true)}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: 'rgba(34, 197, 94, 0.15)', border: '1px solid rgba(34, 197, 94, 0.3)', color: '#4ade80',
              padding: '10px 18px', borderRadius: 10, fontSize: 13,
              fontWeight: 700, cursor: 'pointer'
            }}
          >
            <FileSpreadsheet size={16} /> Import Excel
          </button>
          <button
            onClick={() => setCreateTaskModalOpen(true)}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: 'linear-gradient(135deg, var(--accent), #818cf8)', border: 'none', color: 'white',
              padding: '10px 18px', borderRadius: 10, fontSize: 13,
              fontWeight: 700, cursor: 'pointer', boxShadow: '0 4px 14px rgba(99,102,241,0.35)'
            }}
          >
            <Plus size={16} /> Create New Task
          </button>
          <button
            onClick={() => setDeptModalOpen(true)}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-primary)',
              padding: '10px 18px', borderRadius: 10, fontSize: 13,
              fontWeight: 700, cursor: 'pointer'
            }}
          >
            <Plus size={16} /> Add Department
          </button>
        </div>
      </div>

      {/* ── Stats row */}
      <div className="stats-grid" style={{ marginBottom: 32 }}>
        <StatCard
          value={total}
          label="Total Tasks"
          icon={<ListChecks size={20} color="#818cf8" />}
          iconBg="rgba(99,102,241,0.15)"
          gradientStart="#6366f1"
          gradientEnd="#a855f7"
        />
        <StatCard
          value={completed}
          label="Completed"
          icon={<CheckCircle2 size={20} color="#22c55e" />}
          iconBg="rgba(34,197,94,0.15)"
          gradientStart="#22c55e"
          gradientEnd="#16a34a"
        />
        <StatCard
          value={inProgress}
          label="In Progress"
          icon={<Activity size={20} color="#3b82f6" />}
          iconBg="rgba(59,130,246,0.15)"
          gradientStart="#3b82f6"
          gradientEnd="#6366f1"
        />
        <StatCard
          value={pending}
          label="Pending Work"
          icon={<Clock size={20} color="#8b5cf6" />}
          iconBg="rgba(139,92,246,0.15)"
          gradientStart="#8b5cf6"
          gradientEnd="#a855f7"
        />
        <StatCard
          value={inReview}
          label="In Review"
          icon={<Eye size={20} color="#f59e0b" />}
          iconBg="rgba(245,158,11,0.15)"
          gradientStart="#f59e0b"
          gradientEnd="#fbbf24"
        />
        <StatCard
          value={overdue}
          label="Overdue"
          icon={<AlertTriangle size={20} color="#ef4444" />}
          iconBg="rgba(239,68,68,0.15)"
          gradientStart="#ef4444"
          gradientEnd="#f97316"
        />
        <StatCard
          value={dropped}
          label="Dropped"
          icon={<XCircle size={20} color="#f43f5e" />}
          iconBg="rgba(244,63,94,0.15)"
          gradientStart="#f43f5e"
          gradientEnd="#e11d48"
        />
      </div>

      {/* ── Analytics & Performance Reports */}
      <AnalyticsSection tasks={allTasks} title="Department Performance Analytics" />
      <AiInsightsPanel />

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 32 }}>
        {/* Left Column: Unassigned Queue */}
        <div style={{ flex: '1 1 500px', minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertCircle size={18} color="var(--accent)" />
              Unassigned Queue
            </h2>
            <span style={{ background: 'var(--bg-input)', padding: '4px 12px', borderRadius: 99, fontSize: 12, fontWeight: 600 }}>
              {unassignedTasks.length} tasks
            </span>
          </div>

          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, overflow: 'hidden' }}>
            {tasksLoading ? (
              <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>Loading tasks...</div>
            ) : unassignedTasks.length === 0 ? (
              <div style={{ padding: 60, textAlign: 'center' }}>
                <CheckCircle2 size={48} color="var(--text-muted)" style={{ marginBottom: 16, opacity: 0.5 }} />
                <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-secondary)' }}>All caught up!</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>There are no unassigned tasks in your queue.</p>
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border)' }}>
                    <th style={{ padding: '14px 20px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Task</th>
                    <th style={{ padding: '14px 20px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Department</th>
                    <th style={{ padding: '14px 20px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Priority</th>
                    <th style={{ padding: '14px 20px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {unassignedTasks.map(task => (
                    <tr key={task.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '16px 20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{task.title}</span>
                          {task.assignedDepartment?.name?.toLowerCase().includes('video') && task.videos && task.videos.length > 0 && (
                            <span style={{
                              display: 'inline-flex', alignItems: 'center', gap: 3,
                              fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 4,
                              background: 'rgba(34, 197, 94, 0.15)', color: '#22c55e',
                              border: '1px solid rgba(34, 197, 94, 0.3)'
                            }}>
                              <Film size={10} /> {task.videos.length} Video{task.videos.length > 1 ? 's' : ''}
                            </span>
                          )}
                          {task.assignedDepartment?.name?.toLowerCase().includes('graphic') && task.images && task.images.length > 0 && (
                            <span style={{
                              display: 'inline-flex', alignItems: 'center', gap: 3,
                              fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 4,
                              background: 'rgba(236, 72, 153, 0.15)', color: '#f472b6',
                              border: '1px solid rgba(236, 72, 153, 0.3)'
                            }}>
                              <ImageIcon size={10} /> {task.images.length} Image{task.images.length > 1 ? 's' : ''}
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                          Created {new Date(task.createdAt).toLocaleDateString()}
                        </div>
                      </td>
                      <td style={{ padding: '16px 20px' }}>
                        <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{task.assignedDepartment?.name}</span>
                      </td>
                      <td style={{ padding: '16px 20px' }}>
                        <span className={`badge badge-priority-${task.priority.toLowerCase()}`}>{task.priority}</span>
                      </td>
                      <td style={{ padding: '16px 20px' }}>
                        <button
                          onClick={() => setSelectedTaskId(task.id)}
                          style={{
                            background: 'var(--accent)', color: 'white', border: 'none',
                            padding: '6px 14px', borderRadius: 8, fontSize: 12, fontWeight: 600,
                            cursor: 'pointer', transition: 'opacity 0.2s'
                          }}
                          onMouseOver={e => e.currentTarget.style.opacity = '0.8'}
                          onMouseOut={e => e.currentTarget.style.opacity = '1'}
                        >
                          Assign
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div style={{ marginTop: 40 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
              <Clock size={18} color="#f59e0b" />
              Upcoming Deadlines
            </h2>
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, overflow: 'hidden' }}>
              {upcomingTasks.length === 0 ? (
                <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>No upcoming deadlines.</div>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border)' }}>
                      <th style={{ padding: '12px 20px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Task</th>
                      <th style={{ padding: '12px 20px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Assignee</th>
                      <th style={{ padding: '12px 20px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Priority</th>
                      <th style={{ padding: '12px 20px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Due Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {upcomingTasks.slice(0, 8).map(task => {
                      const isOverdueTask = task.dueDate && new Date(task.dueDate) < new Date();
                      return (
                        <tr
                          key={task.id}
                          style={{ borderBottom: '1px solid var(--border)', cursor: 'pointer' }}
                          onClick={() => setSelectedTaskId(task.id)}
                          onMouseOver={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.025)')}
                          onMouseOut={e => (e.currentTarget.style.background = '')}
                        >
                          <td style={{ padding: '14px 20px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{task.title}</span>
                              {task.assignedDepartment?.name?.toLowerCase().includes('video') && task.videos && task.videos.length > 0 && (
                                <span style={{
                                  display: 'inline-flex', alignItems: 'center', gap: 3,
                                  fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 4,
                                  background: 'rgba(34, 197, 94, 0.15)', color: '#22c55e',
                                  border: '1px solid rgba(34, 197, 94, 0.3)'
                                }}>
                                  <Film size={10} /> {task.videos.length} Video{task.videos.length > 1 ? 's' : ''}
                                </span>
                              )}
                              {task.assignedDepartment?.name?.toLowerCase().includes('graphic') && task.images && task.images.length > 0 && (
                                <span style={{
                                  display: 'inline-flex', alignItems: 'center', gap: 3,
                                  fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 4,
                                  background: 'rgba(236, 72, 153, 0.15)', color: '#f472b6',
                                  border: '1px solid rgba(236, 72, 153, 0.3)'
                                }}>
                                  <ImageIcon size={10} /> {task.images.length} Image{task.images.length > 1 ? 's' : ''}
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{task.assignedDepartment?.name}</div>
                          </td>
                          <td style={{ padding: '14px 20px', fontSize: 13, color: 'var(--text-secondary)' }}>
                            {(() => {
                              const assignees = (task.assignedEmployees && task.assignedEmployees.length > 0)
                                ? task.assignedEmployees
                                : (task.assignedEmployee ? [task.assignedEmployee] : []);
                              if (assignees.length === 0) {
                                return <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>;
                              }
                              return (
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center' }}>
                                  {assignees.map(emp => (
                                    <span
                                      key={emp.id}
                                      style={{
                                        display: 'inline-flex', alignItems: 'center', gap: 4,
                                        padding: '2px 8px', borderRadius: 6, fontSize: 12, fontWeight: 500,
                                        background: 'rgba(255, 255, 255, 0.05)', border: '1px solid var(--border)',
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
                          <td style={{ padding: '14px 20px' }}>
                            <span className={`badge badge-priority-${task.priority.toLowerCase()}`}>{task.priority}</span>
                          </td>
                          <td style={{ padding: '14px 20px' }}>
                            <span style={{ fontSize: 13, fontWeight: 600, color: isOverdueTask ? '#ef4444' : 'var(--text-secondary)' }}>
                              {new Date(task.dueDate!).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                            </span>
                            {isOverdueTask && <span style={{ marginLeft: 6, fontSize: 10, background: 'rgba(239,68,68,0.15)', color: '#ef4444', padding: '2px 6px', borderRadius: 4, fontWeight: 700 }}>Overdue</span>}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Workload */}
        <div style={{ flex: '1 1 300px', maxWidth: 400 }}>
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, padding: 24, position: 'sticky', top: 24 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
              <Briefcase size={16} color="var(--text-secondary)" />
              Team Workload
            </h2>

            {usersLoading ? (
              <div style={{ color: 'var(--text-muted)' }}>Loading team...</div>
            ) : employeeUsers.length === 0 ? (
              <div style={{ color: 'var(--text-muted)' }}>No employees found for your assigned departments.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {employeeUsers.map(user => {
                  const tasksCount = workload.get(user.id) || 0;
                  const isOverloaded = tasksCount > 5;

                  return (
                    <div key={user.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--bg-input)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
                          <UserIcon size={16} />
                        </div>
                        <div>
                          <div style={{ fontSize: 14, fontWeight: 600 }}>{user.name}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{user.department?.name || 'No Dept'}</div>
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: 15, fontWeight: 700, color: isOverloaded ? '#ef4444' : 'var(--text-primary)' }}>
                          {tasksCount}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>tasks</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <TaskDetailDrawer
        taskId={selectedTaskId}
        onClose={() => setSelectedTaskId(null)}
      />
      <CreateDepartmentModal
        open={deptModalOpen}
        onClose={() => setDeptModalOpen(false)}
      />
      <CreateTaskModal
        open={createTaskModalOpen}
        onClose={() => setCreateTaskModalOpen(false)}
      />
      <ImportTasksModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
      />
    </div>
  );
}
