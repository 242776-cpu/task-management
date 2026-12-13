import { Tag } from 'antd';
import { TaskPriority } from '../../types/task';

const priorityColors: Record<TaskPriority, string> = { LOW: 'default', MEDIUM: 'blue', HIGH: 'orange', URGENT: 'red' };

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  return <Tag color={priorityColors[priority]}>{priority}</Tag>;
}
