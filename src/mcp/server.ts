import * as vscode from 'vscode';
import type { RocketCrewDatabase } from '../db/database';
import type { Task } from '../db/models';

/**
 * RocketCrew MCP Server
 *
 * Two categories of tools:
 *
 * 1. HOST AGENT TOOLS (called by orchestrating agent in main terminal)
 *    - spawn_task_agents: Create terminals with prefilled commands for human to review/execute
 *    - get_session_status: Check progress of spawned tasks
 *
 * 2. TASK AGENT TOOLS (called by agents working on individual tasks)
 *    - get_task_context: Fetch assigned task + feature details
 *    - mark_criterion_complete: Report criterion completion
 *    - report_blocker: Report blocked criterion
 *    - complete_task: Signal task completion
 *
 * Human-in-the-loop: Terminals are prefilled but NOT auto-executed.
 * User must press Enter to start each agent, enabling:
 * - Quality oversight
 * - Compliance with subscription-based agent ToS
 */

export interface McpContext {
  agentTaskId?: string;
}

interface SpawnResult {
  taskId: string;
  terminalName: string;
  status: 'created' | 'error';
  error?: string;
}

export class RocketCrewMcpServer {
  private _port: number = 0;
  private terminals = new Map<string, vscode.Terminal>();

  constructor(private db: RocketCrewDatabase) {}

  get port(): number {
    return this._port;
  }

  async start(): Promise<void> {
    // TODO: Implement MCP server using @modelcontextprotocol/sdk
    this._port = 3000;
  }

  async stop(): Promise<void> {
    // Dispose all managed terminals
    for (const terminal of this.terminals.values()) {
      terminal.dispose();
    }
    this.terminals.clear();
  }

  // ============================================================
  // HOST AGENT TOOLS - Called by orchestrating agent
  // ============================================================

  /**
   * Spawn terminal instances for task agents.
   * Commands are PREFILLED but NOT executed - human must press Enter.
   */
  async spawnTaskAgents(taskIds: string[]): Promise<{ results: SpawnResult[] }> {
    const results: SpawnResult[] = [];

    for (const taskId of taskIds) {
      try {
        const task = this.db.getTask(taskId);
        if (!task) {
          results.push({ taskId, terminalName: '', status: 'error', error: 'Task not found' });
          continue;
        }

        const terminal = this.createTaskTerminal(task);
        this.terminals.set(taskId, terminal);

        results.push({
          taskId,
          terminalName: terminal.name,
          status: 'created',
        });
      } catch (err) {
        results.push({
          taskId,
          terminalName: '',
          status: 'error',
          error: err instanceof Error ? err.message : 'Unknown error',
        });
      }
    }

    return { results };
  }

  private createTaskTerminal(task: Task): vscode.Terminal {
    const terminalName = `Agent: ${task.title}`;

    const terminal = vscode.window.createTerminal({
      name: terminalName,
      cwd: task.worktreePath,
      env: {
        ROCKETCREW_TASK_ID: task.id,
        ROCKETCREW_MCP_PORT: this._port.toString(),
      },
    });

    // Prefill command WITHOUT executing (false = no newline)
    // Human reviews and presses Enter to start
    const command = `claude "work on task ${task.id}"`;
    terminal.sendText(command, false);

    // Show terminal without stealing focus from current work
    terminal.show(false);

    return terminal;
  }

  /**
   * Get status of all tasks in a session.
   * Host agent calls this to monitor progress.
   */
  async getSessionStatus(sessionId: string): Promise<{
    session: { id: string; goal: string; status: string } | null;
    tasks: Array<{ id: string; title: string; status: string; agentType: string }>;
    criteriaProgress: { total: number; complete: number; blocked: number };
  }> {
    const session = this.db.getSession(sessionId);
    if (!session) {
      return { session: null, tasks: [], criteriaProgress: { total: 0, complete: 0, blocked: 0 } };
    }

    const tasks = this.db.getTasksBySession(sessionId);
    const feature = this.db.getFeature(session.featureId);
    const criteria = feature ? this.db.getCriteriaByFeature(feature.id) : [];

    return {
      session: { id: session.id, goal: session.goal, status: session.status },
      tasks: tasks.map(t => ({
        id: t.id,
        title: t.title,
        status: t.status,
        agentType: t.agentType,
      })),
      criteriaProgress: {
        total: criteria.length,
        complete: criteria.filter(c => c.status === 'complete').length,
        blocked: criteria.filter(c => c.status === 'blocked').length,
      },
    };
  }

  // ============================================================
  // TASK AGENT TOOLS - Called by agents working on tasks
  // ============================================================

  /**
   * Get full context for assigned task.
   * Task agent calls this first to understand what to build.
   */
  async getTaskContext(context: McpContext): Promise<{
    task: Task;
    feature: { title: string; description: string; technicalNotes: string; keyFiles: string[] };
    criteria: Array<{ id: string; text: string; status: string; verification: string }>;
  } | null> {
    if (!context.agentTaskId) return null;

    const task = this.db.getTask(context.agentTaskId);
    if (!task) return null;

    const session = this.db.getSession(task.sessionId);
    if (!session) return null;

    const feature = this.db.getFeature(session.featureId);
    if (!feature) return null;

    const criteria = this.db.getCriteriaByFeature(feature.id);

    return {
      task,
      feature: {
        title: feature.title,
        description: feature.content.description,
        technicalNotes: feature.content.technicalNotes,
        keyFiles: feature.content.keyFiles,
      },
      criteria: criteria.map(c => ({
        id: c.id,
        text: c.text,
        status: c.status,
        verification: c.verification,
      })),
    };
  }

  /**
   * Mark an acceptance criterion as complete.
   */
  async markCriterionComplete(
    criterionId: string,
    context: McpContext,
    notes?: string
  ): Promise<{ success: boolean }> {
    if (!context.agentTaskId) return { success: false };

    this.db.updateCriterion(criterionId, {
      status: 'complete',
      completedByTaskId: context.agentTaskId,
    });

    if (notes) {
      // TODO: Add implementation note to database
    }

    return { success: true };
  }

  /**
   * Report that a criterion is blocked.
   */
  async reportBlocker(
    criterionId: string,
    reason: string,
    context: McpContext
  ): Promise<{ success: boolean }> {
    if (!context.agentTaskId) return { success: false };

    this.db.updateCriterion(criterionId, {
      status: 'blocked',
    });

    // TODO: Add implementation note with blocker reason

    return { success: true };
  }

  /**
   * Signal that task is complete.
   * Updates task status and closes terminal if still open.
   */
  async completeTask(
    context: McpContext,
    summary: string
  ): Promise<{ success: boolean }> {
    if (!context.agentTaskId) return { success: false };

    // TODO: Update task status to 'completed' in database
    // TODO: Add summary as implementation note

    // Terminal cleanup is optional - user may want to review
    const terminal = this.terminals.get(context.agentTaskId);
    if (terminal) {
      // Don't auto-close; let user decide
      // terminal.dispose();
      // this.terminals.delete(context.agentTaskId);
    }

    return { success: true };
  }
}
