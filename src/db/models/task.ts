export type TaskStatus = 'pending' | 'running' | 'completed' | 'failed';
export type AgentType = 'claude' | 'gemini' | 'codex';

export interface Task {
  id: string;
  sessionId: string;
  title: string;
  scope: string;
  status: TaskStatus;
  agentType: AgentType;
  worktreePath?: string;
  branch?: string;
  createdAt: string;
}
