import { CheckSquare, Square } from 'lucide-react';
import { Subtask } from '../../types/task';

export function TaskSubtasks({ subtasks = [] }: { subtasks?: Subtask[] }) {
  const completedCount = subtasks.filter(s => s.isCompleted).length;
  const totalCount = subtasks.length;
  const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div style={{ marginTop: 24, paddingTop: 20, borderTop: '1px solid var(--border)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <h4 style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 8, margin: 0 }}>
          <CheckSquare size={16} color="var(--accent)" />
          Subtasks {totalCount > 0 && <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>({completedCount}/{totalCount})</span>}
        </h4>
        {totalCount > 0 && (
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent)' }}>{pct}% completed</span>
        )}
      </div>

      {totalCount === 0 ? (
        <div style={{
          padding: '16px 14px', borderRadius: 10, background: 'var(--bg-input)',
          border: '1px border var(--border)', color: 'var(--text-muted)', fontSize: 13
        }}>
          No subtasks created for this task.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {subtasks.map(subtask => (
            <div key={subtask.id} style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '10px 12px', borderRadius: 8, background: 'var(--bg-input)',
              border: '1px solid var(--border)', fontSize: 13, color: subtask.isCompleted ? 'var(--text-muted)' : 'var(--text-primary)',
              textDecoration: subtask.isCompleted ? 'line-through' : 'none'
            }}>
              {subtask.isCompleted ? (
                <CheckSquare size={16} color="var(--accent)" style={{ flexShrink: 0 }} />
              ) : (
                <Square size={16} color="var(--text-muted)" style={{ flexShrink: 0 }} />
              )}
              <span>{subtask.title}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
