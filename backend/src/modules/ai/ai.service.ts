import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { Repository } from 'typeorm';
import { JwtUserPayload } from '../../common/decorators/current-user.decorator';
import { Department, Task, User } from '../../database/entities';
import { Role, TaskPriority, TaskStatus } from '../../database/enums';
import { TasksService } from '../tasks/tasks.service';
import {
  AiChatRequestDto,
  ProgressSummaryQueryDto,
  TaskPriorityRequestDto,
} from './dto/ai.dto';
import { ChatMessage, GroqService } from './groq.service';

interface PriorityAiRawResponse {
  summary?: string;
  missingDataNotes?: string[];
  recommendations?: Array<{
    taskId: string;
    suggestedOrder: number;
    reason: string;
    deadlineRisk: 'HIGH' | 'MEDIUM' | 'LOW' | 'NONE';
    nextAction: string;
  }>;
}

interface ProgressAiRawResponse {
  progressSummary?: string;
  completedHighlights?: string;
  remainingWorkSummary?: string;
  potentialDelays?: string[];
  recommendedNextActions?: string[];
}

interface TaskDraftExtractionRaw {
  isTaskCreation?: boolean;
  title?: string;
  description?: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  departmentId?: string | null;
  deadlineDays?: number | null;
  explicitDueDate?: string | null;
  ambiguityQuestion?: string | null;
}

export interface TaskCreationPreview {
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
  priority: TaskPriority;
  dueDate: string | null;
  status: 'PENDING_CONFIRMATION' | 'CONFIRMED' | 'CANCELLED';
}

interface PendingTaskProposal extends TaskCreationPreview {
  userId: string;
  createdAtMs: number;
  consumed: boolean;
  createdTaskId?: string;
}

const PROPOSAL_TTL_MS = 15 * 60 * 1000;

@Injectable()
export class AiService {
  private readonly pendingProposals = new Map<string, PendingTaskProposal>();

  constructor(
    private readonly tasksService: TasksService,
    private readonly groqService: GroqService,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Department)
    private readonly deptRepo: Repository<Department>,
  ) {}

  private async getAuthorizedTasks(user: JwtUserPayload, departmentId?: string) {
    let departmentIds: string[] | undefined;
    let assignedEmployeeId: string | undefined;

    if (user.role === Role.DEPARTMENT_HEAD) {
      const me = await this.userRepo.findOne({
        where: { id: user.id },
        relations: { headedDepartments: true },
      });
      const ledIds = me?.headedDepartments.map((d) => d.id) || [];
      if (departmentId) {
        if (!ledIds.includes(departmentId)) {
          throw new ForbiddenException('You can only analyze departments you lead');
        }
        departmentIds = [departmentId];
      } else {
        departmentIds = ledIds.length > 0 ? ledIds : ['NO_DEPT_ASSIGNED'];
      }
    } else if (user.role === Role.EMPLOYEE) {
      if (departmentId && user.departmentId && departmentId !== user.departmentId) {
        throw new ForbiddenException('Employees can only analyze their own tasks');
      }
      assignedEmployeeId = user.id;
    } else if (departmentId) {
      departmentIds = [departmentId];
    }

    const result = await this.tasksService.getAllTasks({
      departmentIds,
      assignedEmployeeId,
    });
    return result.data;
  }

  private isTaskOverdue(task: Task, now = new Date()): boolean {
    if (!task.dueDate) return false;
    return (
      new Date(task.dueDate).getTime() < now.getTime() &&
      task.status !== TaskStatus.COMPLETED &&
      task.status !== TaskStatus.CANCELLED
    );
  }

  private getAssignees(task: Task) {
    if (task.assignedEmployees && task.assignedEmployees.length > 0) {
      return task.assignedEmployees.map((e) => ({ id: e.id, name: e.name }));
    }
    if (task.assignedEmployee) {
      return [{ id: task.assignedEmployee.id, name: task.assignedEmployee.name }];
    }
    return [];
  }

  private buildWorkloadSummary(tasks: Task[]) {
    const map = new Map<
      string,
      { employeeId: string; name: string; activeTasks: number; highOrUrgentTasks: number; overdueTasks: number }
    >();

    for (const task of tasks) {
      if (task.status === TaskStatus.COMPLETED || task.status === TaskStatus.CANCELLED) {
        continue;
      }
      const assignees = this.getAssignees(task);
      const isHigh = task.priority === 'HIGH' || task.priority === 'URGENT';
      const isOverdue = this.isTaskOverdue(task);

      for (const emp of assignees) {
        const entry = map.get(emp.id) || {
          employeeId: emp.id,
          name: emp.name,
          activeTasks: 0,
          highOrUrgentTasks: 0,
          overdueTasks: 0,
        };
        entry.activeTasks += 1;
        if (isHigh) entry.highOrUrgentTasks += 1;
        if (isOverdue) entry.overdueTasks += 1;
        map.set(emp.id, entry);
      }
    }

    return Array.from(map.values());
  }

  async getTaskPriorityRecommendations(user: JwtUserPayload, dto: TaskPriorityRequestDto) {
    const allTasks = await this.getAuthorizedTasks(user, dto.departmentId);
    const activeTasks = dto.includeCompleted
      ? allTasks
      : allTasks.filter((t) => t.status !== TaskStatus.COMPLETED && t.status !== TaskStatus.CANCELLED);

    if (activeTasks.length === 0) {
      return {
        data: {
          summary: 'No active tasks found in your authorized scope to prioritize.',
          missingDataNotes: [],
          recommendations: [],
          totalAnalyzed: 0,
          model: null,
          usage: null,
          generatedAt: new Date().toISOString(),
        },
      };
    }

    const now = new Date();
    const workload = this.buildWorkloadSummary(allTasks);
    const tasksForPrompt = activeTasks.slice(0, 25);

    const missingDueDates = tasksForPrompt.filter((t) => !t.dueDate).length;
    const unassignedCount = tasksForPrompt.filter((t) => this.getAssignees(t).length === 0).length;

    const compactTasks = tasksForPrompt.map((t) => ({
      taskId: t.id,
      title: t.title,
      status: t.status,
      priority: t.priority,
      dueDate: t.dueDate ? new Date(t.dueDate).toISOString().split('T')[0] : null,
      isOverdue: this.isTaskOverdue(t, now),
      department: t.assignedDepartment?.name ?? 'Unassigned',
      assignees: this.getAssignees(t).map((a) => a.name),
      pendingModifications: (t.modifications || []).filter((m) => m.status !== 'COMPLETED').length,
      descriptionSnippet: t.description ? t.description.slice(0, 140) : null,
    }));

    const systemPrompt = [
      'You are an AI Task Priority Advisor for a project management system.',
      'Analyze the provided real tasks and employee workload.',
      'Consider overdue status, approaching deadlines, existing priority (URGENT > HIGH > MEDIUM > LOW), blocked/in-review status, pending modifications, and employee workload (active count + high/urgent/overdue counts, not just raw task count).',
      'If any tasks lack due dates or assignees, explicitly note that limitation in missingDataNotes.',
      'Never invent taskIds, deadlines, or employees. Return ONLY valid JSON with this exact schema:',
      '{',
      '  "summary": "2-3 sentence overall prioritization strategy",',
      '  "missingDataNotes": ["string"],',
      '  "recommendations": [',
      '    {',
      '      "taskId": "exact taskId from input",',
      '      "suggestedOrder": 1,',
      '      "reason": "concise explanation referencing actual deadline/priority/status/workload",',
      '      "deadlineRisk": "HIGH | MEDIUM | LOW | NONE",',
      '      "nextAction": "concrete next step"',
      '    }',
      '  ]',
      '}',
    ].join('\n');

    const userPrompt = JSON.stringify({
      currentDate: now.toISOString().split('T')[0],
      userRole: user.role,
      missingDueDateCount: missingDueDates,
      unassignedTaskCount: unassignedCount,
      employeeWorkload: workload,
      tasks: compactTasks,
    });

    const aiResult = await this.groqService.jsonCompletion<PriorityAiRawResponse>(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      { temperature: 0.2, maxTokens: 1400 },
    );

    const taskMap = new Map(activeTasks.map((t) => [t.id, t]));
    const recommendations = (aiResult.data.recommendations || [])
      .filter((rec) => rec && typeof rec.taskId === 'string' && taskMap.has(rec.taskId))
      .sort((a, b) => (a.suggestedOrder ?? 999) - (b.suggestedOrder ?? 999))
      .map((rec, idx) => {
        const task = taskMap.get(rec.taskId)!;
        const assignees = this.getAssignees(task);
        return {
          taskId: task.id,
          suggestedOrder: rec.suggestedOrder || idx + 1,
          title: task.title,
          priority: task.priority,
          status: task.status,
          dueDate: task.dueDate,
          isOverdue: this.isTaskOverdue(task, now),
          department: task.assignedDepartment?.name ?? 'Unassigned',
          assignedEmployees: assignees,
          reason: rec.reason || 'Prioritized based on deadline and status.',
          deadlineRisk: ['HIGH', 'MEDIUM', 'LOW', 'NONE'].includes(rec.deadlineRisk)
            ? rec.deadlineRisk
            : 'NONE',
          nextAction: rec.nextAction || 'Review task details and proceed.',
        };
      });

    return {
      data: {
        summary: aiResult.data.summary || 'Prioritized active tasks based on deadlines, status, and workload.',
        missingDataNotes: Array.isArray(aiResult.data.missingDataNotes)
          ? aiResult.data.missingDataNotes
          : [],
        recommendations,
        totalAnalyzed: tasksForPrompt.length,
        totalActive: activeTasks.length,
        model: aiResult.model,
        usage: aiResult.usage,
        generatedAt: now.toISOString(),
      },
    };
  }

  async getProgressSummary(user: JwtUserPayload, query: ProgressSummaryQueryDto) {
    let tasks = await this.getAuthorizedTasks(user, query.departmentId);

    if (query.startDate) {
      const start = new Date(query.startDate);
      if (isNaN(start.getTime())) {
        throw new BadRequestException('Invalid startDate format');
      }
      start.setHours(0, 0, 0, 0);
      tasks = tasks.filter((t) => {
        const refDate = t.dueDate ? new Date(t.dueDate) : new Date(t.createdAt);
        return refDate >= start;
      });
    }

    if (query.endDate) {
      const end = new Date(query.endDate);
      if (isNaN(end.getTime())) {
        throw new BadRequestException('Invalid endDate format');
      }
      end.setHours(23, 59, 59, 999);
      tasks = tasks.filter((t) => {
        const refDate = t.dueDate ? new Date(t.dueDate) : new Date(t.createdAt);
        return refDate <= end;
      });
    }

    const now = new Date();
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((t) => t.status === TaskStatus.COMPLETED).length;
    const inProgressTasks = tasks.filter((t) => t.status === TaskStatus.IN_PROGRESS).length;
    const pendingTasks = tasks.filter(
      (t) => t.status === TaskStatus.PENDING || t.status === TaskStatus.BACKLOG,
    ).length;
    const inReviewTasks = tasks.filter(
      (t) => t.status === TaskStatus.IN_REVIEW || t.status === TaskStatus.BLOCKED,
    ).length;
    const cancelledTasks = tasks.filter((t) => t.status === TaskStatus.CANCELLED).length;
    const overdueTasksList = tasks.filter((t) => this.isTaskOverdue(t, now));
    const overdueTasks = overdueTasksList.length;
    const completionPercentage =
      totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 1000) / 10 : 0;

    let departmentName = 'All Authorized Departments';
    if (query.departmentId) {
      const dept = await this.deptRepo.findOne({ where: { id: query.departmentId } });
      departmentName = dept?.name || 'Selected Department';
    } else if (user.role === Role.EMPLOYEE) {
      departmentName = 'My Assigned Tasks';
    }

    const stats = {
      totalTasks,
      completedTasks,
      inProgressTasks,
      pendingTasks,
      inReviewTasks,
      cancelledTasks,
      overdueTasks,
      completionPercentage,
    };

    if (totalTasks === 0) {
      return {
        data: {
          departmentName,
          stats,
          aiSummary: {
            progressSummary: 'No tasks match the selected filters.',
            completedHighlights: '0 tasks completed in this scope.',
            remainingWorkSummary: 'No remaining work found.',
            potentialDelays: [],
            recommendedNextActions: ['Create or assign tasks to begin tracking progress.'],
          },
          model: null,
          usage: null,
          generatedAt: now.toISOString(),
        },
      };
    }

    const atRiskTasks = tasks
      .filter((t) => t.status !== TaskStatus.COMPLETED && t.status !== TaskStatus.CANCELLED)
      .slice(0, 20)
      .map((t) => ({
        title: t.title,
        status: t.status,
        priority: t.priority,
        dueDate: t.dueDate ? new Date(t.dueDate).toISOString().split('T')[0] : null,
        isOverdue: this.isTaskOverdue(t, now),
        department: t.assignedDepartment?.name ?? 'Unassigned',
        assignees: this.getAssignees(t).map((a) => a.name),
      }));

    const systemPrompt = [
      'You are an AI Project Progress Summarizer.',
      'Use ONLY the exact backend-calculated statistics and task list provided. Never recalculate or alter the counts or percentages.',
      'Return ONLY valid JSON with this exact schema:',
      '{',
      '  "progressSummary": "Clear 2-3 sentence executive summary citing the exact counts and completionPercentage",',
      '  "completedHighlights": "Summary of completed work",',
      '  "remainingWorkSummary": "Summary of in-progress, pending, and in-review/blocked work",',
      '  "potentialDelays": ["specific overdue or blocked/high-priority risk items"],',
      '  "recommendedNextActions": ["actionable next steps"]',
      '}',
    ].join('\n');

    const userPrompt = JSON.stringify({
      currentDate: now.toISOString().split('T')[0],
      scope: departmentName,
      backendStats: stats,
      overdueTaskTitles: overdueTasksList.slice(0, 10).map((t) => t.title),
      activeTasksSample: atRiskTasks,
    });

    const aiResult = await this.groqService.jsonCompletion<ProgressAiRawResponse>(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      { temperature: 0.2, maxTokens: 1000 },
    );

    return {
      data: {
        departmentName,
        stats,
        aiSummary: {
          progressSummary:
            aiResult.data.progressSummary ||
            `${completedTasks} of ${totalTasks} tasks completed (${completionPercentage}%).`,
          completedHighlights:
            aiResult.data.completedHighlights || `${completedTasks} task(s) completed.`,
          remainingWorkSummary:
            aiResult.data.remainingWorkSummary ||
            `${inProgressTasks} in progress, ${pendingTasks} pending, ${inReviewTasks} in review/blocked.`,
          potentialDelays: Array.isArray(aiResult.data.potentialDelays)
            ? aiResult.data.potentialDelays
            : [],
          recommendedNextActions: Array.isArray(aiResult.data.recommendedNextActions)
            ? aiResult.data.recommendedNextActions
            : [],
        },
        model: aiResult.model,
        usage: aiResult.usage,
        generatedAt: now.toISOString(),
      },
    };
  }

  private cleanupExpiredProposals() {
    const nowMs = Date.now();
    for (const [id, p] of this.pendingProposals.entries()) {
      if (nowMs - p.createdAtMs > PROPOSAL_TTL_MS) {
        this.pendingProposals.delete(id);
      }
    }
  }

  private getLatestPendingProposalForUser(userId: string): PendingTaskProposal | null {
    this.cleanupExpiredProposals();
    let latest: PendingTaskProposal | null = null;
    for (const p of this.pendingProposals.values()) {
      if (p.userId === userId && !p.consumed && p.status === 'PENDING_CONFIRMATION') {
        if (!latest || p.createdAtMs > latest.createdAtMs) {
          latest = p;
        }
      }
    }
    return latest;
  }

  private isConfirmationMessage(text: string): boolean {
    const normalized = text.trim().toLowerCase().replace(/[!.,?]+$/g, '');
    return [
      'yes',
      'y',
      'confirm',
      'confirmed',
      'ok',
      'okay',
      'sure',
      'go ahead',
      'create it',
      'create task',
      'do it',
      'proceed',
      'approve',
    ].includes(normalized);
  }

  private isCancellationMessage(text: string): boolean {
    const normalized = text.trim().toLowerCase().replace(/[!.,?]+$/g, '');
    return ['no', 'n', 'cancel', 'abort', 'stop', 'never mind', 'nevermind', 'reject'].includes(
      normalized,
    );
  }

  private looksLikeTaskCreationRequest(text: string): boolean {
    const lower = text.trim().toLowerCase();
    // Skip obvious informational/summary questions
    if (/^(what|which|who|how|when|where|show|list|summarize|give me a summary|tell me)\b/.test(lower)) {
      return false;
    }
    return /\b(create|make|build|assign|add|schedule|design|write|develop|fix|launch|prepare|set up|setup)\b/.test(
      lower,
    );
  }

  private parseDeadlineFallback(text: string, now: Date): Date | null {
    const lower = text.toLowerCase();
    if (/\btomorrow\b/.test(lower)) {
      const d = new Date(now);
      d.setDate(d.getDate() + 1);
      return d;
    }
    if (/\bnext week\b/.test(lower)) {
      const d = new Date(now);
      d.setDate(d.getDate() + 7);
      return d;
    }
    const wordMap: Record<string, number> = {
      one: 1, two: 2, three: 3, four: 4, five: 5,
      six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
      fourteen: 14, fifteen: 15, thirty: 30,
    };
    const numMatch = lower.match(/\b(?:in|within)\s+(\d+|one|two|three|four|five|six|seven|eight|nine|ten|fourteen|fifteen|thirty)\s+(day|days|week|weeks)\b/);
    if (numMatch) {
      const rawCount = numMatch[1];
      const count = /^\d+$/.test(rawCount) ? parseInt(rawCount, 10) : (wordMap[rawCount] ?? 0);
      if (count > 0 && count <= 365) {
        const multiplier = numMatch[2].startsWith('week') ? 7 : 1;
        const d = new Date(now);
        d.setDate(d.getDate() + count * multiplier);
        return d;
      }
    }
    return null;
  }

  private async selectLowestWorkloadEmployee(departmentId: string, now: Date) {
    const employees = await this.userRepo.find({
      where: { departmentId, role: Role.EMPLOYEE },
      order: { name: 'ASC' },
    });

    if (employees.length === 0) {
      return null;
    }

    const result = await this.tasksService.getAllTasks({
      departmentIds: [departmentId],
      limit: 200,
    });
    const deptTasks = result.data || [];

    const ranked = employees.map((emp) => {
      let activeTasks = 0;
      let urgentOrHighTasks = 0;
      let overdueTasks = 0;

      for (const t of deptTasks) {
        if (t.status === TaskStatus.COMPLETED || t.status === TaskStatus.CANCELLED) continue;
        const assigned =
          t.assignedEmployeeId === emp.id ||
          (t.assignedEmployees || []).some((a: User) => a.id === emp.id);
        if (!assigned) continue;

        activeTasks += 1;
        if (t.priority === TaskPriority.URGENT || t.priority === TaskPriority.HIGH) {
          urgentOrHighTasks += 1;
        }
        if (this.isTaskOverdue(t, now)) {
          overdueTasks += 1;
        }
      }

      const score = activeTasks * 2 + urgentOrHighTasks * 2 + overdueTasks * 3;
      return {
        employee: emp,
        workload: { activeTasks, urgentOrHighTasks, overdueTasks },
        score,
      };
    });

    ranked.sort((a, b) => {
      if (a.score !== b.score) return a.score - b.score;
      if (a.workload.activeTasks !== b.workload.activeTasks) {
        return a.workload.activeTasks - b.workload.activeTasks;
      }
      return a.employee.name.localeCompare(b.employee.name);
    });

    return ranked[0];
  }

  private async confirmPendingProposal(
    proposal: PendingTaskProposal,
    user: JwtUserPayload,
    now: Date,
  ) {
    if (proposal.consumed) {
      return {
        data: {
          reply: `This task ("${proposal.title}") has already been created. No duplicate task was added.`,
          createdTaskId: proposal.createdTaskId,
          generatedAt: now.toISOString(),
        },
      };
    }

    if (user.role === Role.EMPLOYEE) {
      throw new ForbiddenException('Employees are not authorized to create or assign tasks.');
    }

    if (user.role === Role.DEPARTMENT_HEAD) {
      const me = await this.userRepo.findOne({
        where: { id: user.id },
        relations: { headedDepartments: true },
      });
      const ledIds = me?.headedDepartments.map((d) => d.id) || [];
      if (!ledIds.includes(proposal.departmentId)) {
        throw new ForbiddenException('You can only create tasks in departments you lead.');
      }
    }

    // Re-check employee eligibility & workload before final assignment
    let finalEmployeeId: string | undefined;
    let finalEmployeeName: string | null = null;

    if (proposal.assignedEmployeeId) {
      const emp = await this.userRepo.findOne({
        where: { id: proposal.assignedEmployeeId, departmentId: proposal.departmentId, role: Role.EMPLOYEE },
      });
      if (emp) {
        finalEmployeeId = emp.id;
        finalEmployeeName = emp.name;
      } else {
        const fallback = await this.selectLowestWorkloadEmployee(proposal.departmentId, now);
        if (fallback) {
          finalEmployeeId = fallback.employee.id;
          finalEmployeeName = fallback.employee.name;
        }
      }
    }

    // Mark consumed before DB write to prevent concurrent duplicate confirmation
    proposal.consumed = true;
    proposal.status = 'CONFIRMED';

    try {
      const created = await this.tasksService.createTask(
        {
          title: proposal.title,
          description: proposal.description,
          priority: proposal.priority,
          dueDate: proposal.dueDate ? new Date(proposal.dueDate) : undefined,
          assignedDepartmentId: proposal.departmentId,
          assignedEmployeeId: finalEmployeeId,
          assignedEmployeeIds: finalEmployeeId ? [finalEmployeeId] : undefined,
        },
        user,
      );

      if (!created) {
        throw new BadRequestException('Task creation failed.');
      }

      proposal.createdTaskId = created.id;

      const replyLines = [
        '### Task Created & Assigned',
        `- **Title:** ${created.title}`,
        `- **Department:** ${proposal.departmentName}`,
        `- **Assigned To:** ${finalEmployeeName || 'Unassigned (no employees in department)'}`,
        `- **Priority:** ${created.priority}`,
        `- **Due Date:** ${proposal.dueDate ? proposal.dueDate : 'No due date'}`,
      ];

      return {
        data: {
          reply: replyLines.join('\n'),
          createdTask: {
            id: created.id,
            title: created.title,
            departmentName: proposal.departmentName,
            assignedEmployeeName: finalEmployeeName,
            priority: created.priority,
            dueDate: proposal.dueDate,
          },
          generatedAt: now.toISOString(),
        },
      };
    } catch (err) {
      proposal.consumed = false;
      proposal.status = 'PENDING_CONFIRMATION';
      throw err;
    }
  }

  async chat(user: JwtUserPayload, dto: AiChatRequestDto) {
    const now = new Date();
    this.cleanupExpiredProposals();

    // 1. Handle explicit cancellation (button or text)
    if (dto.cancelProposalId) {
      const p = this.pendingProposals.get(dto.cancelProposalId);
      if (p && p.userId === user.id && !p.consumed) {
        p.status = 'CANCELLED';
        this.pendingProposals.delete(dto.cancelProposalId);
      }
      return {
        data: {
          reply: 'Task creation cancelled. Let me know if you want to create a different task or ask a question.',
          generatedAt: now.toISOString(),
        },
      };
    }

    // 2. Handle explicit confirmation (button)
    if (dto.confirmProposalId) {
      const p = this.pendingProposals.get(dto.confirmProposalId);
      if (!p || p.userId !== user.id) {
        return {
          data: {
            reply: 'This task proposal has expired or was not found. Please describe the task again.',
            generatedAt: now.toISOString(),
          },
        };
      }
      return this.confirmPendingProposal(p, user, now);
    }

    // 3. Handle natural-language confirmation or cancellation of the latest pending proposal
    const latestPending = this.getLatestPendingProposalForUser(user.id);
    if (latestPending) {
      if (this.isConfirmationMessage(dto.message)) {
        return this.confirmPendingProposal(latestPending, user, now);
      }
      if (this.isCancellationMessage(dto.message)) {
        latestPending.status = 'CANCELLED';
        this.pendingProposals.delete(latestPending.proposalId);
        return {
          data: {
            reply: 'Task creation cancelled.',
            generatedAt: now.toISOString(),
          },
        };
      }
    }

    // 4. Check for natural-language Task Creation & Assignment intent
    if (this.looksLikeTaskCreationRequest(dto.message)) {
      if (user.role === Role.EMPLOYEE) {
        return {
          data: {
            reply: 'You do not have permission to create or assign tasks. Only Admins and Team Leads can create tasks.',
            generatedAt: now.toISOString(),
          },
        };
      }

      let authorizedDepartments = await this.deptRepo.find({ order: { name: 'ASC' } });
      if (user.role === Role.DEPARTMENT_HEAD) {
        const me = await this.userRepo.findOne({
          where: { id: user.id },
          relations: { headedDepartments: true },
        });
        const ledIds = me?.headedDepartments.map((d) => d.id) || [];
        authorizedDepartments = authorizedDepartments.filter((d) => ledIds.includes(d.id));
      }

      if (authorizedDepartments.length === 0) {
        return {
          data: {
            reply: 'No authorized departments are available for task creation.',
            generatedAt: now.toISOString(),
          },
        };
      }

      const extractionPrompt = [
        'Analyze the user message and determine if they are asking to create/assign a new task.',
        'Return ONLY valid JSON with this schema:',
        '{"isTaskCreation":boolean,"title":string,"description":string,"priority":"LOW"|"MEDIUM"|"HIGH"|"URGENT","departmentId":string|null,"deadlineDays":number|null,"explicitDueDate":string|null,"ambiguityQuestion":string|null}',
        'Rules:',
        '- Set isTaskCreation=false if the user is only asking a question or requesting a summary/report.',
        '- departmentId MUST be one of the provided authorized department IDs, or null if unclear/ambiguous.',
        '- If the user leads only 1 department or the task clearly belongs to one department (e.g., website/API/app -> Development, video/reel -> Video Editing, logo/banner -> Graphics, blog/article -> Content Writing, ranking/keywords -> SEO, post/instagram -> Social Media), pick that departmentId.',
        '- If details are too vague or department is ambiguous across multiple choices, set ambiguityQuestion to a helpful follow-up question.',
        `Current date: ${now.toISOString().split('T')[0]}`,
        `Authorized Departments: ${JSON.stringify(
          authorizedDepartments.map((d) => ({ id: d.id, name: d.name })),
        )}`,
      ].join('\n');

      const extracted = await this.groqService.jsonCompletion<TaskDraftExtractionRaw>(
        [
          { role: 'system', content: extractionPrompt },
          { role: 'user', content: dto.message.trim() },
        ],
        { temperature: 0.1, maxTokens: 1200 },
      );

      if (extracted.data.isTaskCreation) {
        if (extracted.data.ambiguityQuestion && !extracted.data.departmentId) {
          return {
            data: {
              reply: extracted.data.ambiguityQuestion,
              model: extracted.model,
              usage: extracted.usage,
              generatedAt: now.toISOString(),
            },
          };
        }

        let matchedDept = authorizedDepartments.find((d) => d.id === extracted.data.departmentId);
        if (!matchedDept && authorizedDepartments.length === 1) {
          matchedDept = authorizedDepartments[0];
        }

        if (!matchedDept) {
          const deptList = authorizedDepartments.map((d) => `- ${d.name}`).join('\n');
          return {
            data: {
              reply: `Which department should handle this task?\n${deptList}`,
              model: extracted.model,
              usage: extracted.usage,
              generatedAt: now.toISOString(),
            },
          };
        }

        // Calculate actual due date on backend
        let computedDueDate: Date | null = null;
        if (extracted.data.explicitDueDate && /^\d{4}-\d{2}-\d{2}$/.test(extracted.data.explicitDueDate)) {
          const parsed = new Date(`${extracted.data.explicitDueDate}T00:00:00.000Z`);
          if (!Number.isNaN(parsed.getTime())) computedDueDate = parsed;
        }
        if (!computedDueDate && typeof extracted.data.deadlineDays === 'number' && extracted.data.deadlineDays >= 1) {
          const d = new Date(now);
          d.setDate(d.getDate() + Math.min(365, Math.round(extracted.data.deadlineDays)));
          computedDueDate = d;
        }
        if (!computedDueDate) {
          computedDueDate = this.parseDeadlineFallback(dto.message, now);
        }

        const dueDateStr = computedDueDate ? computedDueDate.toISOString().split('T')[0] : null;
        const validPriorities = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;
        const priority = validPriorities.includes(extracted.data.priority as any)
          ? (extracted.data.priority as TaskPriority)
          : TaskPriority.MEDIUM;

        const title = (extracted.data.title || '').trim() || dto.message.trim().slice(0, 120);
        const description = (extracted.data.description || '').trim() || dto.message.trim();

        const selected = await this.selectLowestWorkloadEmployee(matchedDept.id, now);
        const proposalId = randomUUID();

        const proposal: PendingTaskProposal = {
          proposalId,
          userId: user.id,
          createdAtMs: Date.now(),
          consumed: false,
          title,
          description,
          departmentId: matchedDept.id,
          departmentName: matchedDept.name,
          assignedEmployeeId: selected ? selected.employee.id : null,
          assignedEmployeeName: selected ? selected.employee.name : null,
          employeeWorkload: selected ? selected.workload : null,
          priority,
          dueDate: dueDateStr,
          status: 'PENDING_CONFIRMATION',
        };

        this.pendingProposals.set(proposalId, proposal);

        const previewLines = [
          '### Task Creation Preview',
          `- **Title:** ${proposal.title}`,
          `- **Description:** ${proposal.description}`,
          `- **Department:** ${proposal.departmentName}`,
          proposal.assignedEmployeeName
            ? `- **Suggested Assignee:** ${proposal.assignedEmployeeName} (Active: ${proposal.employeeWorkload?.activeTasks ?? 0}, High/Urgent: ${proposal.employeeWorkload?.urgentOrHighTasks ?? 0}, Overdue: ${proposal.employeeWorkload?.overdueTasks ?? 0})`
            : `- **Suggested Assignee:** Unassigned (No employees currently in ${proposal.departmentName})`,
          `- **Priority:** ${proposal.priority}`,
          `- **Due Date:** ${proposal.dueDate ?? 'Not specified'}`,
          '',
          'Please confirm if you would like me to create and assign this task.',
        ];

        const taskPreview: TaskCreationPreview = {
          proposalId: proposal.proposalId,
          title: proposal.title,
          description: proposal.description,
          departmentId: proposal.departmentId,
          departmentName: proposal.departmentName,
          assignedEmployeeId: proposal.assignedEmployeeId,
          assignedEmployeeName: proposal.assignedEmployeeName,
          employeeWorkload: proposal.employeeWorkload,
          priority: proposal.priority,
          dueDate: proposal.dueDate,
          status: 'PENDING_CONFIRMATION',
        };

        return {
          data: {
            reply: previewLines.join('\n'),
            taskPreview,
            model: extracted.model,
            usage: extracted.usage,
            generatedAt: now.toISOString(),
          },
        };
      }
    }

    // 5. Standard Q&A / Summarization path
    const tasks = await this.getAuthorizedTasks(user);

    const stats = {
      totalTasks: tasks.length,
      completed: tasks.filter((t) => t.status === TaskStatus.COMPLETED).length,
      inProgress: tasks.filter((t) => t.status === TaskStatus.IN_PROGRESS).length,
      pending: tasks.filter(
        (t) => t.status === TaskStatus.PENDING || t.status === TaskStatus.BACKLOG,
      ).length,
      inReviewOrBlocked: tasks.filter(
        (t) => t.status === TaskStatus.IN_REVIEW || t.status === TaskStatus.BLOCKED,
      ).length,
      overdue: tasks.filter((t) => this.isTaskOverdue(t, now)).length,
    };

    const compactTasks = tasks.slice(0, 30).map((t) => ({
      title: t.title,
      status: t.status,
      priority: t.priority,
      dueDate: t.dueDate ? new Date(t.dueDate).toISOString().split('T')[0] : null,
      isOverdue: this.isTaskOverdue(t, now),
      department: t.assignedDepartment?.name ?? 'Unassigned',
      assignees: this.getAssignees(t).map((a) => a.name),
      subtaskCount: (t as any).subtasks?.length ?? undefined,
      pendingModifications: (t.modifications || []).filter((m) => m.status !== 'COMPLETED').length,
    }));

    const workload =
      user.role === Role.EMPLOYEE ? undefined : this.buildWorkloadSummary(tasks).slice(0, 20);

    const systemPrompt = [
      'You are the Evernest Workspace AI Assistant.',
      'Answer the user strictly using the authorized workspace context provided below.',
      'Rules:',
      '- Never invent tasks, deadlines, users, or statistics.',
      '- Only reference tasks and counts present in the context.',
      '- If the context does not contain enough information to answer, clearly state that.',
      '- Do not claim to modify tasks or run database queries.',
      '- Format responses cleanly: use short section headings and concise single-line bullet points (e.g., "- Task Title: Status, Priority, Assignee, Due date") instead of nested sub-bullets or long paragraphs.',
      '- Do not mention raw JSON field names or internal context structures.',
      '',
      `Authorized Context: ${JSON.stringify({
        currentDate: now.toISOString().split('T')[0],
        currentUser: { name: user.name, role: user.role },
        summaryStats: stats,
        ...(workload ? { teamWorkload: workload } : {}),
        tasks: compactTasks,
        note: tasks.length > 30 ? `Showing 30 most recent tasks out of ${tasks.length} authorized tasks.` : undefined,
      })}`,
    ].join('\n');

    const historyMessages: ChatMessage[] = (dto.history || []).slice(-10).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    const completion = await this.groqService.chatCompletion(
      [
        { role: 'system', content: systemPrompt },
        ...historyMessages,
        { role: 'user', content: dto.message.trim() },
      ],
      { temperature: 0.3, maxTokens: 900 },
    );

    return {
      data: {
        reply: completion.content,
        model: completion.model,
        usage: completion.usage,
        contextTaskCount: tasks.length,
        generatedAt: now.toISOString(),
      },
    };
  }
}
