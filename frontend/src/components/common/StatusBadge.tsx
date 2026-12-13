import { Tag } from 'antd';
import { TaskStatus } from '../../types/task';

const statusColors: Record<TaskStatus, string> = {
  BACKLOG: 'default', PENDING: 'gold', IN_PROGRESS: 'blue', IN_REVIEW: 'purple',
  BLOCKED: 'red', COMPLETED: 'green', CANCELLED: 'volcano',
};

export function StatusBadge({ status }: { status: TaskStatus }) {
  return <Tag color={statusColors[status]}>{status.replace(/_/g, ' ')}</Tag>;
}
