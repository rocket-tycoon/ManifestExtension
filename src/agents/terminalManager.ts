import * as vscode from 'vscode';
import type { Task } from '../db/models';

export class AgentTerminalManager {
  private terminals = new Map<string, vscode.Terminal>();

  async spawnAgent(task: Task, mcpPort: number): Promise<vscode.Terminal> {
    const terminal = vscode.window.createTerminal({
      name: `Agent: ${task.title}`,
      cwd: task.worktreePath,
      env: {
        LEGION_TASK_ID: task.id,
        LEGION_MCP_PORT: mcpPort.toString(),
      },
    });

    this.terminals.set(task.id, terminal);
    terminal.show();

    // Start agent with MCP tools
    terminal.sendText(`claude --mcp-server localhost:${mcpPort}`);

    return terminal;
  }

  getTerminal(taskId: string): vscode.Terminal | undefined {
    return this.terminals.get(taskId);
  }

  closeTerminal(taskId: string): void {
    const terminal = this.terminals.get(taskId);
    if (terminal) {
      terminal.dispose();
      this.terminals.delete(taskId);
    }
  }

  dispose(): void {
    for (const terminal of this.terminals.values()) {
      terminal.dispose();
    }
    this.terminals.clear();
  }
}
