import { httpClient } from './httpClient';
import { TaskPriority, TaskStatus } from '../types/task';

export interface AiPriorityRecommendation {
  taskId: string;
  suggestedOrder: number;
  title: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string | null;
  isOverdue: boolean;
  department: string;
  assignedEmployees: { id: string; name: string }[];
  reason: string;
  deadlineRisk: 'HIGH' | 'MEDIUM' | 'LOW' | 'NONE';
  nextAction: string;
}

export interface AiTaskPriorityResponse {
  summary: string;
  missingDataNotes: string[];
  recommendations: AiPriorityRecommendation[];
  totalAnalyzed: number;
  totalActive?: number;
  model: string | null;
  usage: { promptTokens: number; completionTokens: number; totalTokens: number } | null;
  generatedAt: string;
}

export interface AiProgressSummaryResponse {
  departmentName: string;
  stats: {
    totalTasks: number;
    completedTasks: number;
    inProgressTasks: number;
    pendingTasks: number;
    inReviewTasks: number;
    cancelledTasks: number;
    overdueTasks: number;
    completionPercentage: number;
  };
  aiSummary: {
    progressSummary: string;
    completedHighlights: string;
    remainingWorkSummary: string;
    potentialDelays: string[];
    recommendedNextActions: string[];
  };
  model: string | null;
  usage: { promptTokens: number; completionTokens: number; totalTokens: number } | null;
  generatedAt: string;
}

export interface AiChatHistoryItem {
  role: 'user' | 'assistant';
  content: string;
}

export interface AiTaskPreview {
  proposalId: string;
  title: string;
  description: string;
  departmentId: string;
  departmentName: string;
  assignedEmployeeId: string | null;
  assignedEmployeeName: string | null;
  employeeWorkload: {
    activeTasks: number;
    urgentOrHighTasks: number;
    overdueTasks: number;
  } | null;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  dueDate: string | null;
  status: 'PENDING_CONFIRMATION' | 'CONFIRMED' | 'CANCELLED';
}

export interface AiChatResponse {
  reply: string;
  taskPreview?: AiTaskPreview;
  createdTask?: {
    id: string;
    title: string;
    departmentName: string;
    assignedEmployeeName: string | null;
    priority: string;
    dueDate: string | null;
  };
  createdTaskId?: string;
  model?: string;
  usage?: { promptTokens: number; completionTokens: number; totalTokens: number } | null;
  contextTaskCount?: number;
  generatedAt: string;
}

export async function fetchAiTaskPriority(payload?: {
  departmentId?: string;
  includeCompleted?: boolean;
}): Promise<AiTaskPriorityResponse> {
  const response = await httpClient.post<{ data: AiTaskPriorityResponse }>(
    '/ai/task-priority',
    payload || {},
  );
  return response.data.data;
}

export async function fetchAiProgressSummary(params?: {
  departmentId?: string;
  startDate?: string;
  endDate?: string;
}): Promise<AiProgressSummaryResponse> {
  const cleanParams: Record<string, string> = {};
  if (params?.departmentId) cleanParams.departmentId = params.departmentId;
  if (params?.startDate) cleanParams.startDate = params.startDate;
  if (params?.endDate) cleanParams.endDate = params.endDate;

  const response = await httpClient.get<{ data: AiProgressSummaryResponse }>('/ai/progress-summary', {
    params: cleanParams,
  });
  return response.data.data;
}

export async function sendAiChatMessage(payload: {
  message: string;
  history?: AiChatHistoryItem[];
  confirmProposalId?: string;
  cancelProposalId?: string;
}): Promise<AiChatResponse> {
  const response = await httpClient.post<{ data: AiChatResponse }>('/ai/chat', payload);
  return response.data.data;
}
