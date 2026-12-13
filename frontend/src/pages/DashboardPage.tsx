import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  TrendingUp,
  ListChecks,
  ArrowRight,
  Activity,
  Eye,
  XCircle,
  Building2,
} from 'lucide-react';
import { useTasks } from '../hooks/useTasks';
import { useDepartments } from '../hooks/useDepartments';
import { Task, TaskStatus } from '../types/task';
import { AnalyticsSection } from '../components/dashboard/AnalyticsSection';
import { AiInsightsPanel } from '../components/ai/AiInsightsPanel';

const DEPT_COLORS = ['#f97316', '#6366f1', '#22c55e', '#f59e0b', '#a855f7', '#3b82f6', '#ec4899', '#14b8a6'];
const DEPT_GLOWS = ['rgba(249,115,22,0.12)', 'rgba(99,102,241,0.12)', 'rgba(34,197,94,0.12)', 'rgba(245,158,11,0.12)', 'rgba(168,85,247,0.12)', 'rgba(59,130,246,0.12)', 'rgba(236,72,153,0.12)', 'rgba(20,184,166,0.12)'];

function deptSlug(name: string) {
  return name.toLowerCase().replace(/\s+/g, '-');
}



/* ── Helpers ────────────────────────────────────────────── */
function getStatusClass(status: TaskStatus): string {
  return `badge badge-status-${status.toLowerCase().replace('_', '_')}`;
}

function getPriorityClass(priority: string): string {
  return `badge badge-priority-${priority.toLowerCase()}`;
}

function isOverdue(task: Task): boolean {
  if (!task.dueDate) return false;
  return new Date(task.dueDate) < new Date() && task.status !== 'COMPLETED' && task.status !== 'CANCELLED';
}

/* ── Stat card component ────────────────────────────────── */
interface StatCardProps {
  value: number;
  label: string;
  icon: React.ReactNode;
  iconBg: string;
  trend?: string;
  trendDir?: 'up' | 'down' | 'neutral' | 'purple' | 'blue' | 'yellow';
  gradientStart: string;
  gradientEnd: string;
}

function StatCard({ value, label, icon, iconBg, trend, trendDir = 'neutral', gradientStart, gradientEnd }: StatCardProps) {
  return (
    <div
      className="stat-card"
      style={{ '--accent-gradient': `linear-gradient(90deg, ${gradientStart}, ${gradientEnd})` } as React.CSSProperties}
    >
      <div className="stat-card-top">
        <div className="stat-icon" style={{ background: iconBg }}>{icon}</div>
        {trend && (
          <span className={`stat-trend ${trendDir}`}>
            <TrendingUp size={10} />
            {trend}
          </span>
        )}
      </div>
      <div>
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
      </div>
    </div>
  );
}

/* ── Main dashboard page ────────────────────────────────── */
export function DashboardPage() {
  const navigate = useNavigate();
  const { data, isLoading } = useTasks();
  const { data: apiDepartments } = useDepartments();
  const tasks: Task[] = data?.data ?? [];

  // Build department display config from live API data
  const departments = (apiDepartments ?? []).map((d, idx) => ({
    name: d.name,
    dbName: d.name,
    path: `/departments/${deptSlug(d.name)}`,
    color: DEPT_COLORS[idx % DEPT_COLORS.length],
    glow: DEPT_GLOWS[idx % DEPT_GLOWS.length],
    iconUrl: d.iconUrl ?? null,
  }));

  // ── Compute stats
  const total = tasks.length;
  const completed = tasks.filter(t => t.status === 'COMPLETED').length;
  const inProgress = tasks.filter(t => t.status === 'IN_PROGRESS').length;
  const pending = tasks.filter(t => t.status === 'PENDING' || t.status === 'BACKLOG').length;
  const inReview = tasks.filter(t => t.status === 'IN_REVIEW' || t.status === 'BLOCKED').length;
  const overdue = tasks.filter(isOverdue).length;
  const dropped = tasks.filter(t => t.status === 'CANCELLED').length;

  // ── Upcoming deadlines
  const upcomingTasks = [...tasks]
    .filter(t => t.dueDate && t.status !== 'COMPLETED' && t.status !== 'CANCELLED')
    .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime())
    .slice(0, 8);

  // ── Department stats
  const deptStats = departments.map(dept => {
    const deptTasks = tasks.filter(t => t.assignedDepartment?.name === dept.dbName);
    const deptDone = deptTasks.filter(t => t.status === 'COMPLETED').length;
    const pct = deptTasks.length ? Math.round((deptDone / deptTasks.length) * 100) : 0;
    const rawDept = (apiDepartments ?? []).find(d => d.name === dept.dbName);
    const headName = rawDept?.headedBy?.name || 'Unassigned';
    return { ...dept, total: deptTasks.length, done: deptDone, pct, headName };
  });

  return (
    <div>
      {/* ── Stats row */}
      <div className="stats-grid">
        <StatCard
          value={total}
          label="Total Tasks"
          icon={<ListChecks size={20} color="#818cf8" />}
          iconBg="rgba(99,102,241,0.15)"
          trend="+12 this week"
          trendDir="purple"
          gradientStart="#6366f1"
          gradientEnd="#a855f7"
        />
        <StatCard
          value={completed}
          label="Completed"
          icon={<CheckCircle2 size={20} color="#22c55e" />}
          iconBg="rgba(34,197,94,0.15)"
          trend={total ? `${Math.round((completed / total) * 100)}% rate` : '0% rate'}
          trendDir="up"
          gradientStart="#22c55e"
          gradientEnd="#16a34a"
        />
        <StatCard
          value={inProgress}
          label="In Progress"
          icon={<Activity size={20} color="#3b82f6" />}
          iconBg="rgba(59,130,246,0.15)"
          trend={inProgress > 0 ? `${inProgress} active now` : 'None active'}
          trendDir="blue"
          gradientStart="#3b82f6"
          gradientEnd="#6366f1"
        />
        <StatCard
          value={pending}
          label="Pending Work"
          icon={<Clock size={20} color="#8b5cf6" />}
          iconBg="rgba(139,92,246,0.15)"
          trend={pending > 0 ? `${pending} awaiting start` : 'Queue clear'}
          trendDir={pending > 0 ? 'neutral' : 'up'}
          gradientStart="#8b5cf6"
          gradientEnd="#a855f7"
        />
        <StatCard
          value={inReview}
          label="In Review"
          icon={<Eye size={20} color="#f59e0b" />}
          iconBg="rgba(245,158,11,0.15)"
          trend={inReview > 0 ? `${inReview} awaiting approval` : 'None pending review'}
          trendDir="yellow"
          gradientStart="#f59e0b"
          gradientEnd="#fbbf24"
        />
        <StatCard
          value={overdue}
          label="Overdue"
          icon={<AlertTriangle size={20} color="#ef4444" />}
          iconBg="rgba(239,68,68,0.15)"
          trend={overdue > 0 ? 'Needs attention' : 'All on track'}
          trendDir={overdue > 0 ? 'down' : 'up'}
          gradientStart="#ef4444"
          gradientEnd="#f97316"
        />
        <StatCard
          value={dropped}
          label="Dropped"
          icon={<XCircle size={20} color="#f43f5e" />}
          iconBg="rgba(244,63,94,0.15)"
          trend={dropped > 0 ? `${dropped} cancelled` : 'None dropped'}
          trendDir={dropped > 0 ? 'down' : 'up'}
          gradientStart="#f43f5e"
          gradientEnd="#e11d48"
        />
      </div>

      {/* ── Analytics & Performance Reports */}
      <AnalyticsSection tasks={tasks} title="Organization Analytics" />

      {/* ── AI Priority Advisor & Progress Summary */}
      <AiInsightsPanel />

      {/* ── Department overview */}
      <div className="section-header mb-6">
        <span className="section-title">Departments</span>
        <span className="section-link" onClick={() => navigate('/tasks')}>
          View all tasks →
        </span>
      </div>

      <div className="dept-grid">
        {deptStats.map(dept => (
          <div
            key={dept.name}
            className="dept-card"
            onClick={() => navigate(dept.path)}
            style={{
              '--dept-color': dept.color,
              '--dept-glow': dept.glow,
            } as React.CSSProperties}
          >
            <div className="dept-card-header">
              <div
                className="dept-icon"
                style={{ background: `${dept.color}20`, color: dept.color }}
              >
                {dept.iconUrl ? (
                  <img
                    src={dept.iconUrl}
                    alt={dept.name}
                    style={{ width: 26, height: 26, objectFit: 'contain', display: 'block', borderRadius: 4 }}
                    onError={e => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                      if (e.currentTarget.parentElement) {
                        e.currentTarget.parentElement.innerText = dept.name.slice(0, 2).toUpperCase();
                      }
                    }}
                  />
                ) : (
                  <Building2 size={20} color={dept.color} />
                )}
              </div>
              <div>
                <div className="dept-name">{dept.name}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                  <span style={{ fontWeight: 600, color: 'var(--yellow)' }}>Lead:</span> {dept.headName}
                </div>
              </div>
            </div>

            <div className="dept-progress-wrap">
              <div className="dept-progress-label">
                <span className="dept-progress-text">Completion</span>
                <span className="dept-progress-pct" style={{ color: dept.color }}>{dept.pct}%</span>
              </div>
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{
                    width: `${dept.pct}%`,
                    '--fill-start': dept.color,
                    '--fill-end': dept.color + 'aa',
                  } as React.CSSProperties}
                />
              </div>
            </div>

            <div className="dept-stats-row">
              <div className="dept-mini-stat">
                <span className="dept-mini-val">{dept.done}</span> done
              </div>
              <div className="dept-mini-stat">
                <span className="dept-mini-val">{dept.total - dept.done}</span> remaining
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Upcoming Deadlines */}
      <div className="tasks-section">
        <div className="tasks-section-header">
          <span className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Clock size={18} color="var(--yellow)" />
            Upcoming Deadlines
          </span>
          <span className="section-link" onClick={() => navigate('/tasks')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              View all <ArrowRight size={13} />
            </span>
          </span>
        </div>

        {isLoading ? (
          <div className="spinner-wrap"><div className="spinner" /></div>
        ) : upcomingTasks.length === 0 ? (
          <div className="empty-state">
            <Clock size={40} />
            <h3>No upcoming deadlines</h3>
            <p>All tasks are completed or have no due date set</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
          <table className="tasks-table">
            <thead>
              <tr>
                <th>Task</th>
                <th>Department</th>
                <th>Assigned To</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Due Date</th>
              </tr>
            </thead>
            <tbody>
              {upcomingTasks.map(task => {
                const dept = departments.find(d => d.dbName === task.assignedDepartment?.name);
                return (
                  <tr key={task.id}>
                    <td>
                      <div className="task-title-cell">
                        <div
                          className="task-icon-dot"
                          style={{ background: dept?.color ?? 'var(--text-muted)' }}
                        />
                        <span className="task-name">{task.title}</span>
                      </div>
                    </td>
                    <td>
                      {task.assignedDepartment ? (
                        <span
                          className="badge badge-dept"
                          style={{
                            '--dept-bg': `${dept?.color ?? 'var(--accent)'}20`,
                            '--dept-color': dept?.color ?? 'var(--text-accent)',
                          } as React.CSSProperties}
                        >
                          {task.assignedDepartment.name}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>Unassigned</span>
                      )}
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
                    <td>
                      <span className={`badge badge-status-${task.status.toLowerCase()}`}>
                        {task.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-priority-${task.priority.toLowerCase()}`}>
                        {task.priority}
                      </span>
                    </td>
                    <td style={{ color: isOverdue(task) ? 'var(--red)' : 'var(--text-secondary)', fontSize: 13 }}>
                      {task.dueDate ? new Date(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        )}
      </div>
    </div>
  );
}
