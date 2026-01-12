import { execSync } from 'child_process';
import * as path from 'path';

export class WorktreeManager {
  constructor(private repoPath: string) {}

  async create(taskId: string, baseBranch: string): Promise<{ path: string; branch: string }> {
    const branchName = `rocketcrew/task-${taskId}`;
    const worktreePath = path.join(this.repoPath, '.rocketcrew-worktrees', taskId);

    execSync(`git worktree add -b ${branchName} ${worktreePath} ${baseBranch}`, {
      cwd: this.repoPath,
    });

    return { path: worktreePath, branch: branchName };
  }

  async remove(worktreePath: string): Promise<void> {
    execSync(`git worktree remove ${worktreePath}`, {
      cwd: this.repoPath,
    });
  }

  async squashMerge(worktreePath: string, branch: string): Promise<void> {
    execSync(`git merge --squash ${branch}`, {
      cwd: this.repoPath,
    });
  }
}
