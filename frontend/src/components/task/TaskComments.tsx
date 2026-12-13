import { MessageSquare, User } from 'lucide-react';
import { Comment } from '../../types/task';

export function TaskComments({ comments = [] }: { comments?: Comment[] }) {
  return (
    <div style={{ marginTop: 24, paddingTop: 20, borderTop: '1px solid var(--border)' }}>
      <h4 style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
        <MessageSquare size={16} color="var(--accent)" />
        Comments ({comments.length})
      </h4>

      {comments.length === 0 ? (
        <div style={{
          padding: '16px 14px', borderRadius: 10, background: 'var(--bg-input)',
          border: '1px border var(--border)', color: 'var(--text-muted)', fontSize: 13
        }}>
          No comments yet.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {comments.map(comment => (
            <div key={comment.id} style={{
              display: 'flex', gap: 12, padding: '12px 14px',
              borderRadius: 10, background: 'var(--bg-input)', border: '1px solid var(--border)'
            }}>
              <div style={{
                width: 32, height: 32, borderRadius: '50%', background: 'var(--accent)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'white', fontWeight: 700, fontSize: 13, flexShrink: 0
              }}>
                {comment.author?.name ? comment.author.name[0].toUpperCase() : 'U'}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{comment.author?.name || 'User'}</span>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{new Date(comment.createdAt).toLocaleDateString()}</span>
                </div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.4 }}>{comment.content}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
