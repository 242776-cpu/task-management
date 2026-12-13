import { History } from 'lucide-react';
import { Activity } from '../../types/task';

export function TaskActivityLog({ activities = [] }: { activities?: Activity[] }) {
  return (
    <div style={{ marginTop: 24, paddingTop: 20, borderTop: '1px solid var(--border)' }}>
      <h4 style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
        <History size={16} color="var(--accent)" />
        Activity Log ({activities.length})
      </h4>

      {activities.length === 0 ? (
        <div style={{
          padding: '16px 14px', borderRadius: 10, background: 'var(--bg-input)',
          border: '1px border var(--border)', color: 'var(--text-muted)', fontSize: 13
        }}>
          No activity recorded yet.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {activities.map(activity => (
            <div key={activity.id} style={{
              display: 'flex', alignItems: 'flex-start', gap: 10,
              padding: '10px 12px', borderRadius: 8, background: 'var(--bg-input)',
              border: '1px solid var(--border)', fontSize: 12
            }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent)', marginTop: 5, flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <div style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{activity.action}</div>
                {activity.details && <div style={{ color: 'var(--text-secondary)', marginTop: 2 }}>{activity.details}</div>}
                <div style={{ color: 'var(--text-muted)', fontSize: 11, marginTop: 2 }}>{new Date(activity.createdAt).toLocaleString()}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
