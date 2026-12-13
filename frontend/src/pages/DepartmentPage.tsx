import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTasks } from '../hooks/useTasks';
import { useDepartments } from '../hooks/useDepartments';
import { Task, TaskStatus } from '../types/task';
import { ArrowLeft, AlertTriangle, CheckCircle2, Clock, Activity, ListChecks, Trash2, Eye, XCircle, Film, Play, Image as ImageIcon, FileText, Download, Building2 } from 'lucide-react';
import { useDeleteDepartment } from '../hooks/useDepartments';
import { DepartmentQueueModal } from '../components/department/DepartmentQueueModal';
import { TaskDetailDrawer } from '../components/task/TaskDetailDrawer';
import { VideoPlayerModal } from '../components/video/VideoPlayerModal';
import { ImageLightboxModal } from '../components/graphic/ImageLightboxModal';
import { TaskVideo, TaskImage, TaskDocument } from '../types/task';
import { useAuth } from '../context/AuthContext';
import { AnalyticsSection } from '../components/dashboard/AnalyticsSection';

const DEPT_COLORS = ['#f97316', '#6366f1', '#22c55e', '#f59e0b', '#a855f7', '#3b82f6', '#ec4899', '#14b8a6'];
const DEPT_GLOWS = ['rgba(249,115,22,0.12)', 'rgba(99,102,241,0.12)', 'rgba(34,197,94,0.12)', 'rgba(245,158,11,0.12)', 'rgba(168,85,247,0.12)', 'rgba(59,130,246,0.12)', 'rgba(236,72,153,0.12)', 'rgba(20,184,166,0.12)'];

const deptConfig: Record<string, { name: string; color: string; glow: string; dbName: string }> = {
  'video-editing': { name: 'Video Editing', color: '#f97316', glow: 'rgba(249,115,22,0.12)', dbName: 'Video Editing' },
  'development': { name: 'Development', color: '#6366f1', glow: 'rgba(99,102,241,0.12)', dbName: 'Development' },
  'seo': { name: 'SEO', color: '#22c55e', glow: 'rgba(34,197,94,0.12)', dbName: 'SEO' },
  'content-writing': { name: 'Content Writing', color: '#f59e0b', glow: 'rgba(245,158,11,0.12)', dbName: 'Content Writing' },
  'graphics': { name: 'Graphics', color: '#a855f7', glow: 'rgba(168,85,247,0.12)', dbName: 'Graphics' },
  'social-media': { name: 'Social Media', color: '#06b6d4', glow: 'rgba(6,182,212,0.12)', dbName: 'Social Media' },
  'socail-media': { name: 'Socail Media', color: '#06b6d4', glow: 'rgba(6,182,212,0.12)', dbName: 'Socail media' },
};

const statusOrder: TaskStatus[] = ['IN_PROGRESS', 'PENDING', 'IN_REVIEW', 'BLOCKED', 'BACKLOG', 'COMPLETED', 'CANCELLED'];

function isOverdue(task: Task): boolean {
  if (!task.dueDate) return false;
  return new Date(task.dueDate) < new Date() && task.status !== 'COMPLETED' && task.status !== 'CANCELLED';
}

export function DepartmentPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isTeamLead = user?.role === 'DEPARTMENT_HEAD';

  const { data: deptData } = useDepartments();
  const deleteDept = useDeleteDepartment();

  const [queueModalOpen, setQueueModalOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [playingVideo, setPlayingVideo] = useState<{ video: TaskVideo; taskTitle: string } | null>(null);
  const [previewingImage, setPreviewingImage] = useState<{ image: TaskImage; taskTitle: string } | null>(null);

  // Try static config first, then fall back to dynamic API data
  const staticDept = deptConfig[slug ?? ''];
  const dynamicDeptRecord = deptData?.find(d => d.name.toLowerCase().replace(/\s+/g, '-') === slug);
  const dynamicIdx = deptData?.findIndex(d => d.name.toLowerCase().replace(/\s+/g, '-') === slug) ?? 0;

  const dept = staticDept ? {
    ...staticDept,
    iconUrl: dynamicDeptRecord?.iconUrl ?? null
  } : (dynamicDeptRecord ? {
    name: dynamicDeptRecord.name,
    color: DEPT_COLORS[dynamicIdx % DEPT_COLORS.length],
    glow: DEPT_GLOWS[dynamicIdx % DEPT_GLOWS.length],
    dbName: dynamicDeptRecord.name,
    iconUrl: dynamicDeptRecord.iconUrl ?? null,
  } : null);

  const deptRecord = deptData?.find(d => d.name === dept?.dbName);

  const { data, isLoading } = useTasks();
  const allTasks: Task[] = data?.data ?? [];
  const tasks = dept ? allTasks.filter(t => t.assignedDepartment?.name === dept.dbName) : [];

  const total = tasks.length;
  const completed = tasks.filter(t => t.status === 'COMPLETED').length;
  const inProg = tasks.filter(t => t.status === 'IN_PROGRESS').length;
  const pending = tasks.filter(t => t.status === 'PENDING' || t.status === 'BACKLOG').length;
  const inReview = tasks.filter(t => t.status === 'IN_REVIEW' || t.status === 'BLOCKED').length;
  const overdue = tasks.filter(isOverdue).length;
  const dropped = tasks.filter(t => t.status === 'CANCELLED').length;
  const pct = total ? Math.round((completed / total) * 100) : 0;

  if (!dept) {
    return (
      <div className="empty-state">
        <AlertTriangle size={40} />
        <h3>Department not found</h3>
        <p>The department you're looking for doesn't exist.</p>
      </div>
    );
  }

  return (
    <div>
      {/* Back */}
      <button
        onClick={() => navigate('/')}
        style={{
          display: 'flex', alignItems: 'center', gap: 6,
          background: 'none', border: 'none', color: 'var(--text-secondary)',
          cursor: 'pointer', fontSize: 13, marginBottom: 20, fontFamily: 'var(--font)',
          transition: 'color 0.2s',
        }}
        onMouseOver={e => (e.currentTarget.style.color = 'var(--text-primary)')}
        onMouseOut={e => (e.currentTarget.style.color = 'var(--text-secondary)')}
      >
        <ArrowLeft size={14} /> Back to Dashboard
      </button>

      {/* Dept header banner */}
      <div
        className="card"
        style={{
          background: `linear-gradient(135deg, ${dept.glow} 0%, var(--bg-card) 60%)`,
          border: `1px solid ${dept.color}40`,
          marginBottom: 24,
          display: 'flex', alignItems: 'center', gap: 20,
        }}
      >
        <div
          style={{
            width: 64, height: 64, borderRadius: 16,
            background: `${dept.color}25`,
            color: dept.color,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 22, fontWeight: 700, flexShrink: 0, overflow: 'hidden'
          }}
        >
          {dept.iconUrl ? (
            <img
              src={dept.iconUrl}
              alt={dept.name}
              style={{ width: 42, height: 42, objectFit: 'contain' }}
              onError={e => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
                if (e.currentTarget.parentElement) {
                  e.currentTarget.parentElement.innerText = dept.name.slice(0, 2).toUpperCase();
                }
              }}
            />
          ) : (
            <Building2 size={28} color={dept.color} />
          )}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', letterSpacing: -0.5 }}>{dept.name}</div>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
            Department Task Board • <span style={{ color: '#f59e0b', fontWeight: 600 }}>Team Lead:</span> {deptRecord?.headedBy?.name || 'Unassigned'}
          </div>
          <div style={{ marginTop: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Overall completion</span>
              <span style={{ fontSize: 12, fontWeight: 700, color: dept.color }}>{pct}%</span>
            </div>
            <div className="progress-bar" style={{ maxWidth: 300 }}>
              <div
                className="progress-fill"
                style={{ width: `${pct}%`, '--fill-start': dept.color, '--fill-end': dept.color + 'aa' } as React.CSSProperties}
              />
            </div>
          </div>
        </div>
        {/* Buttons — Only visible to Team Leads */}
        {isTeamLead && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              id={`assign-task-${slug}`}
              onClick={() => setQueueModalOpen(true)}
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '10px 20px', borderRadius: 10, cursor: 'pointer',
                background: `linear-gradient(135deg, ${dept.color}, ${dept.color}bb)`,
                border: 'none', color: 'white', fontFamily: 'var(--font)',
                fontSize: 13, fontWeight: 700, flexShrink: 0,
                boxShadow: `0 4px 14px ${dept.color}40`,
                transition: 'all 0.2s',
              }}
              onMouseOver={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = `0 8px 20px ${dept.color}50`; }}
              onMouseOut={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = `0 4px 14px ${dept.color}40`; }}
            >
              <ListChecks size={16} />
              Assign Tasks from Queue
            </button>

            {deptRecord && (
              <button
                title="Delete Department"
                onClick={() => {
                  if (window.confirm(`Are you sure you want to delete the "${dept.name}" department?`)) {
                    deleteDept.mutate(deptRecord.id, {
                      onSuccess: () => navigate('/')
                    });
                  }
                }}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '10px 14px', borderRadius: 10, cursor: 'pointer',
                  background: 'rgba(239, 68, 68, 0.15)',
                  border: '1px solid rgba(239, 68, 68, 0.3)', color: '#ef4444',
                  fontFamily: 'var(--font)', fontSize: 13, fontWeight: 700, flexShrink: 0,
                  transition: 'all 0.2s',
                }}
                onMouseOver={e => { e.currentTarget.style.background = 'rgba(239, 68, 68, 0.25)'; }}
                onMouseOut={e => { e.currentTarget.style.background = 'rgba(239, 68, 68, 0.15)'; }}
              >
                <Trash2 size={16} />
                Delete Dept
              </button>
            )}
          </div>
        )}
      </div>

      {/* Mini stats */}
      <div className="stats-grid" style={{ marginBottom: 24 }}>
        {[
          { label: 'Total Tasks', value: total, icon: <Activity size={18} color={dept.color} />, bg: `${dept.color}20` },
          { label: 'Completed', value: completed, icon: <CheckCircle2 size={18} color="#22c55e" />, bg: 'rgba(34,197,94,0.15)' },
          { label: 'In Progress', value: inProg, icon: <Clock size={18} color="#3b82f6" />, bg: 'rgba(59,130,246,0.15)' },
          { label: 'Pending Work', value: pending, icon: <Clock size={18} color="#8b5cf6" />, bg: 'rgba(139,92,246,0.15)' },
          { label: 'In Review', value: inReview, icon: <Eye size={18} color="#f59e0b" />, bg: 'rgba(245,158,11,0.15)' },
          { label: 'Overdue', value: overdue, icon: <AlertTriangle size={18} color="#ef4444" />, bg: 'rgba(239,68,68,0.15)' },
          { label: 'Dropped', value: dropped, icon: <XCircle size={18} color="#f43f5e" />, bg: 'rgba(244,63,94,0.15)' },
        ].map(s => (
          <div key={s.label} className="stat-card">
            <div className="stat-card-top">
              <div className="stat-icon" style={{ background: s.bg }}>{s.icon}</div>
            </div>
            <div>
              <div className="stat-value">{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Analytics & Performance Reports for this department */}
      <AnalyticsSection tasks={tasks} title={`${dept.name} Analytics`} accentColor={dept.color} />

      {/* Tasks table */}
      <div className="tasks-section">
        <div className="tasks-section-header">
          <span className="section-title">{dept.name} Tasks</span>
          <span className="nav-badge">{total} total</span>
        </div>

        {isLoading ? (
          <div className="spinner-wrap"><div className="spinner" /></div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <Clock size={40} />
            <h3>No tasks assigned</h3>
            <p>No tasks have been assigned to this department yet.</p>
          </div>
        ) : (
          <table className="tasks-table">
            <thead>
              <tr>
                <th>Task</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Assigned To</th>
                <th>Due Date</th>
                {dept.name.toLowerCase().includes('video') && <th>Video Deliverable</th>}
                {dept.name.toLowerCase().includes('graphic') && <th>Design Deliverable</th>}
                {(dept.name.toLowerCase().includes('social') || dept.name.toLowerCase().includes('socail') || dept.name.toLowerCase().includes('seo') || dept.name.toLowerCase().includes('develop') || dept.name.toLowerCase().includes('content')) && <th>Document Deliverables</th>}
              </tr>
            </thead>
            <tbody>
              {[...tasks]
                .sort((a, b) => statusOrder.indexOf(a.status) - statusOrder.indexOf(b.status))
                .map(task => (
                  <tr
                    key={task.id}
                    onClick={() => setSelectedTaskId(task.id)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td>
                      <div className="task-title-cell">
                        <div className="task-icon-dot" style={{ background: dept.color }} />
                        <span className="task-name">{task.title}</span>
                        {isOverdue(task) && (
                          <span className="badge" style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444', marginLeft: 8 }}>
                            Overdue
                          </span>
                        )}
                      </div>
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
                    <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                      {(() => {
                        const assignees = (task.assignedEmployees && task.assignedEmployees.length > 0)
                          ? task.assignedEmployees
                          : (task.assignedEmployee ? [task.assignedEmployee] : []);
                        if (assignees.length === 0) {
                          return '—';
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
                    <td style={{ color: isOverdue(task) ? 'var(--red)' : 'var(--text-secondary)', fontSize: 13 }}>
                      {task.dueDate
                        ? new Date(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                        : '—'}
                    </td>
                    {dept.name.toLowerCase().includes('video') && (
                      <td onClick={e => e.stopPropagation()}>
                        {task.videos && task.videos.length > 0 ? (
                          <button
                            type="button"
                            onClick={() => setPlayingVideo({ video: task.videos![0], taskTitle: task.title })}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              padding: '5px 12px',
                              borderRadius: 6,
                              background: 'linear-gradient(135deg, #22c55e, #16a34a)',
                              color: '#ffffff',
                              border: 'none',
                              fontSize: 11,
                              fontWeight: 700,
                              cursor: 'pointer',
                              boxShadow: '0 2px 8px rgba(34, 197, 94, 0.35)',
                              transition: 'transform 0.15s ease',
                            }}
                            onMouseOver={e => (e.currentTarget.style.transform = 'scale(1.04)')}
                            onMouseOut={e => (e.currentTarget.style.transform = 'scale(1.0)')}
                          >
                            <Play size={11} fill="#ffffff" /> Run Video ({task.videos.length})
                          </button>
                        ) : (
                          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>No video yet</span>
                        )}
                      </td>
                    )}
                    {dept.name.toLowerCase().includes('graphic') && (
                      <td onClick={e => e.stopPropagation()}>
                        {task.images && task.images.length > 0 ? (
                          <button
                            type="button"
                            onClick={() => setPreviewingImage({ image: task.images![0], taskTitle: task.title })}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              padding: '5px 12px',
                              borderRadius: 6,
                              background: 'linear-gradient(135deg, #ec4899, #8b5cf6)',
                              color: '#ffffff',
                              border: 'none',
                              fontSize: 11,
                              fontWeight: 700,
                              cursor: 'pointer',
                              boxShadow: '0 2px 8px rgba(236, 72, 153, 0.35)',
                              transition: 'transform 0.15s ease',
                            }}
                            onMouseOver={e => (e.currentTarget.style.transform = 'scale(1.04)')}
                            onMouseOut={e => (e.currentTarget.style.transform = 'scale(1.0)')}
                          >
                            <ImageIcon size={11} /> View Pictures ({task.images.length})
                          </button>
                        ) : (
                          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>No picture yet</span>
                        )}
                      </td>
                    )}
                    {(dept.name.toLowerCase().includes('social') || dept.name.toLowerCase().includes('socail') || dept.name.toLowerCase().includes('seo') || dept.name.toLowerCase().includes('develop') || dept.name.toLowerCase().includes('content')) && (
                      <td onClick={e => e.stopPropagation()}>
                        {task.documents && task.documents.length > 0 ? (
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            <button
                              type="button"
                              onClick={() => setSelectedTaskId(task.id)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6,
                                padding: '5px 12px',
                                borderRadius: 6,
                                background: 'linear-gradient(135deg, #06b6d4, #2563eb)',
                                color: '#ffffff',
                                border: 'none',
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: 'pointer',
                                boxShadow: '0 2px 8px rgba(6, 182, 212, 0.35)',
                                transition: 'transform 0.15s ease',
                              }}
                              onMouseOver={e => (e.currentTarget.style.transform = 'scale(1.04)')}
                              onMouseOut={e => (e.currentTarget.style.transform = 'scale(1.0)')}
                            >
                              <FileText size={11} /> Documents ({task.documents.length})
                            </button>
                            <a
                              href={task.documents[0].fileUrl}
                              download={task.documents[0].fileName}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={`Download latest: ${task.documents[0].fileName}`}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                padding: '5px 8px',
                                borderRadius: 6,
                                background: 'var(--bg-input)',
                                color: 'var(--text-secondary)',
                                border: '1px solid var(--border)',
                                textDecoration: 'none',
                              }}
                              onMouseOver={e => {
                                e.currentTarget.style.color = 'var(--text-primary)';
                                e.currentTarget.style.borderColor = '#06b6d4';
                              }}
                              onMouseOut={e => {
                                e.currentTarget.style.color = 'var(--text-secondary)';
                                e.currentTarget.style.borderColor = 'var(--border)';
                              }}
                            >
                              <Download size={12} />
                            </a>
                          </div>
                        ) : (
                          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>No documents yet</span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
            </tbody>
          </table>
        )}
      </div>

      <DepartmentQueueModal
        open={queueModalOpen}
        onClose={() => setQueueModalOpen(false)}
        departmentId={deptRecord?.id}
        departmentName={dept.name}
        tasks={tasks}
        onSelectTask={(id) => {
          setQueueModalOpen(false);
          setSelectedTaskId(id);
        }}
      />

      <TaskDetailDrawer
        taskId={selectedTaskId}
        onClose={() => setSelectedTaskId(null)}
      />

      <VideoPlayerModal
        video={playingVideo?.video || null}
        taskTitle={playingVideo?.taskTitle}
        onClose={() => setPlayingVideo(null)}
      />

      <ImageLightboxModal
        image={previewingImage?.image || null}
        taskTitle={previewingImage?.taskTitle || ''}
        onClose={() => setPreviewingImage(null)}
      />
    </div>
  );
}
