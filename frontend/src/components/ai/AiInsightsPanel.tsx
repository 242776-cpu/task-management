import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Loader2,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  AiTaskPriorityResponse,
  fetchAiTaskPriority,
} from '../../api/aiApi';
import { useAuth } from '../../context/AuthContext';
import { useDepartments } from '../../hooks/useDepartments';

const RISK_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  HIGH: { bg: 'var(--red-light)', border: 'var(--red)', text: 'var(--red)' },
  MEDIUM: { bg: 'var(--yellow-light)', border: 'var(--yellow)', text: 'var(--yellow)' },
  LOW: { bg: 'var(--blue-light)', border: 'var(--blue)', text: 'var(--blue)' },
  NONE: { bg: 'var(--bg-input)', border: 'var(--border)', text: 'var(--text-muted)' },
};

export function AiInsightsPanel() {
  const { user } = useAuth();
  const { data: departments = [] } = useDepartments();
  const canFilterDept = user?.role !== 'EMPLOYEE';

  const [priorityDeptId, setPriorityDeptId] = useState('');
  const [priorityData, setPriorityData] = useState<AiTaskPriorityResponse | null>(null);
  const [priorityLoading, setPriorityLoading] = useState(false);
  const [priorityError, setPriorityError] = useState<string | null>(null);

  const handleGeneratePriority = async () => {
    setPriorityLoading(true);
    setPriorityError(null);
    try {
      const res = await fetchAiTaskPriority({
        departmentId: priorityDeptId || undefined,
      });
      setPriorityData(res);
    } catch (err: any) {
      setPriorityError(
        err?.response?.data?.message || 'Unable to generate AI priority recommendations right now.',
      );
    } finally {
      setPriorityLoading(false);
    }
  };

  const selectStyle: React.CSSProperties = {
    padding: '7px 10px',
    fontSize: 12,
  };

  return (
    <div style={{ marginBottom: 32 }}>
      <div className="neu-card" style={{ padding: 22 }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            marginBottom: 14,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 'var(--radius-sm)',
                background: 'linear-gradient(135deg, var(--accent), var(--purple))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: 'var(--neu-extrude-sm), 0 4px 12px var(--accent-glow)',
              }}
            >
              <Sparkles size={17} color="var(--accent-contrast)" />
            </div>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
              AI Task Priority Advisor
            </h2>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {canFilterDept && departments.length > 0 && (
              <select
                value={priorityDeptId}
                onChange={(e) => setPriorityDeptId(e.target.value)}
                className="neu-select"
                style={selectStyle}
              >
                <option value="">All Departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={handleGeneratePriority}
              disabled={priorityLoading}
              className="neu-btn-primary"
              style={{
                padding: '8px 14px',
                fontSize: 12.5,
                cursor: priorityLoading ? 'not-allowed' : 'pointer',
              }}
            >
              {priorityLoading ? (
                <>
                  <Loader2 size={14} style={{ animation: 'spin 0.8s linear infinite' }} />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles size={14} />
                  Get Recommendations
                </>
              )}
            </button>
          </div>
        </div>

        {priorityError && (
          <div role="alert" className="neu-alert-error" style={{ marginBottom: 12 }}>
            <AlertCircle size={15} style={{ flexShrink: 0 }} />
            <span>{priorityError}</span>
          </div>
        )}

        {!priorityData && !priorityLoading && !priorityError && (
          <div
            className="neu-inset"
            style={{
              padding: '20px 16px',
              textAlign: 'center',
              color: 'var(--text-muted)',
              fontSize: 13,
            }}
          >
            Click <strong>Get Recommendations</strong> to prioritize active tasks.
          </div>
        )}

        {priorityData && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div
              className="neu-alert-info"
              style={{
                display: 'block',
                color: 'var(--text-primary)',
                lineHeight: 1.5,
              }}
            >
              {priorityData.summary}
            </div>

            {priorityData.missingDataNotes.length > 0 && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--yellow-light)',
                  border: '1px solid var(--yellow)',
                  fontSize: 12,
                  color: 'var(--yellow)',
                }}
              >
                <strong>Data Notes:</strong> {priorityData.missingDataNotes.join(' ')}
              </div>
            )}

            {priorityData.recommendations.length === 0 ? (
              <div style={{ fontSize: 13, color: 'var(--text-muted)', padding: '8px 0' }}>
                No active tasks to prioritize.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 380, overflowY: 'auto' }}>
                {priorityData.recommendations.map((rec) => {
                  const riskStyle = RISK_COLORS[rec.deadlineRisk] || RISK_COLORS.NONE;
                  return (
                    <div
                      key={rec.taskId}
                      className="neu-inset"
                      style={{
                        padding: '12px 14px',
                        borderRadius: 'var(--radius-sm)',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          flexWrap: 'wrap',
                          marginBottom: 6,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span
                            style={{
                              width: 24,
                              height: 24,
                              borderRadius: 6,
                              background: 'var(--accent)',
                              color: 'var(--accent-contrast)',
                              fontSize: 11,
                              fontWeight: 700,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            #{rec.suggestedOrder}
                          </span>
                          <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)' }}>
                            {rec.title}
                          </span>
                        </div>

                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: 99,
                            fontSize: 11,
                            fontWeight: 700,
                            background: riskStyle.bg,
                            border: `1px solid ${riskStyle.border}`,
                            color: riskStyle.text,
                          }}
                        >
                          {rec.deadlineRisk} RISK
                        </span>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: 10,
                          fontSize: 11.5,
                          color: 'var(--text-secondary)',
                          marginBottom: 6,
                        }}
                      >
                        <span>Priority: <strong>{rec.priority}</strong></span>
                        <span>Status: <strong>{rec.status.replace(/_/g, ' ')}</strong></span>
                        <span style={{ color: rec.isOverdue ? 'var(--red)' : 'inherit' }}>
                          <Calendar size={11} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                          {rec.dueDate
                            ? `${new Date(rec.dueDate).toLocaleDateString()}${rec.isOverdue ? ' (Overdue)' : ''}`
                            : 'No due date'}
                        </span>
                        <span>
                          <Users size={11} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                          {rec.assignedEmployees.length > 0
                            ? rec.assignedEmployees.map((e) => e.name).join(', ')
                            : 'Unassigned'}
                        </span>
                      </div>

                      <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                        {rec.reason}
                      </div>
                      <div
                        style={{
                          marginTop: 6,
                          fontSize: 12,
                          color: 'var(--text-accent)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 5,
                          fontWeight: 600,
                        }}
                      >
                        <ArrowRight size={12} /> Next: {rec.nextAction}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
