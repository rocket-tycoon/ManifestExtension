import Database from 'better-sqlite3';
import type { Feature, AcceptanceCriterion, Session, Task, Module, FeatureVersion, ImplementationNote } from './models';

export class RocketCrewDatabase {
  private db: Database.Database;

  constructor(dbPath: string) {
    this.db = new Database(dbPath);
    this.db.pragma('journal_mode = WAL');
    this.initSchema();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS modules (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        project_id TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS features (
        id TEXT PRIMARY KEY,
        module_id TEXT REFERENCES modules(id),
        title TEXT NOT NULL,
        state TEXT NOT NULL CHECK (state IN ('proposed', 'specified', 'implemented', 'deprecated')),
        content JSON NOT NULL,
        current_version INTEGER DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS acceptance_criteria (
        id TEXT PRIMARY KEY,
        feature_id TEXT REFERENCES features(id),
        text TEXT NOT NULL,
        status TEXT DEFAULT 'pending',
        completed_by_task_id TEXT,
        verification TEXT DEFAULT 'manual',
        test_file TEXT,
        sort_order INTEGER
      );

      CREATE TABLE IF NOT EXISTS feature_versions (
        feature_id TEXT REFERENCES features(id),
        version INTEGER,
        snapshot JSON NOT NULL,
        message TEXT,
        author TEXT NOT NULL,
        created_at TEXT NOT NULL,
        PRIMARY KEY (feature_id, version)
      );

      CREATE TABLE IF NOT EXISTS implementation_notes (
        id TEXT PRIMARY KEY,
        feature_id TEXT REFERENCES features(id),
        task_id TEXT REFERENCES tasks(id),
        content TEXT NOT NULL,
        files_changed JSON,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        feature_id TEXT REFERENCES features(id),
        goal TEXT NOT NULL,
        status TEXT NOT NULL,
        feature_version_before INTEGER,
        feature_version_after INTEGER,
        created_at TEXT NOT NULL,
        completed_at TEXT
      );

      CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY,
        session_id TEXT REFERENCES sessions(id),
        title TEXT NOT NULL,
        scope TEXT,
        status TEXT DEFAULT 'pending',
        agent_type TEXT,
        worktree_path TEXT,
        branch TEXT,
        created_at TEXT NOT NULL
      );
    `);
  }

  // Feature operations
  getFeature(id: string): Feature | undefined {
    const row = this.db.prepare('SELECT * FROM features WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    return row ? this.rowToFeature(row) : undefined;
  }

  getAllFeatures(): Feature[] {
    const rows = this.db.prepare('SELECT * FROM features').all() as Record<string, unknown>[];
    return rows.map(row => this.rowToFeature(row));
  }

  createFeature(feature: Feature): void {
    this.db.prepare(`
      INSERT INTO features (id, module_id, title, state, content, current_version, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      feature.id,
      feature.moduleId,
      feature.title,
      feature.state,
      JSON.stringify(feature.content),
      feature.currentVersion,
      feature.createdAt,
      feature.updatedAt
    );
  }

  updateFeature(feature: Feature): void {
    this.db.prepare(`
      UPDATE features SET module_id = ?, title = ?, state = ?, content = ?, current_version = ?, updated_at = ?
      WHERE id = ?
    `).run(
      feature.moduleId,
      feature.title,
      feature.state,
      JSON.stringify(feature.content),
      feature.currentVersion,
      feature.updatedAt,
      feature.id
    );
  }

  private rowToFeature(row: Record<string, unknown>): Feature {
    return {
      id: row.id as string,
      moduleId: row.module_id as string,
      title: row.title as string,
      state: row.state as Feature['state'],
      content: JSON.parse(row.content as string),
      currentVersion: row.current_version as number,
      createdAt: row.created_at as string,
      updatedAt: row.updated_at as string,
    };
  }

  // Criteria operations
  getCriteriaByFeature(featureId: string): AcceptanceCriterion[] {
    const rows = this.db.prepare(
      'SELECT * FROM acceptance_criteria WHERE feature_id = ? ORDER BY sort_order'
    ).all(featureId) as Record<string, unknown>[];
    return rows.map(row => this.rowToCriterion(row));
  }

  createCriterion(criterion: AcceptanceCriterion): void {
    this.db.prepare(`
      INSERT INTO acceptance_criteria (id, feature_id, text, status, verification, test_file, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      criterion.id,
      criterion.featureId,
      criterion.text,
      criterion.status,
      criterion.verification,
      criterion.testFile,
      criterion.sortOrder
    );
  }

  updateCriterion(id: string, updates: Partial<AcceptanceCriterion>): void {
    const setClauses: string[] = [];
    const values: unknown[] = [];

    if (updates.status !== undefined) {
      setClauses.push('status = ?');
      values.push(updates.status);
    }
    if (updates.completedByTaskId !== undefined) {
      setClauses.push('completed_by_task_id = ?');
      values.push(updates.completedByTaskId);
    }

    if (setClauses.length > 0) {
      values.push(id);
      this.db.prepare(`UPDATE acceptance_criteria SET ${setClauses.join(', ')} WHERE id = ?`).run(...values);
    }
  }

  private rowToCriterion(row: Record<string, unknown>): AcceptanceCriterion {
    return {
      id: row.id as string,
      featureId: row.feature_id as string,
      text: row.text as string,
      status: row.status as AcceptanceCriterion['status'],
      completedByTaskId: row.completed_by_task_id as string | undefined,
      verification: row.verification as AcceptanceCriterion['verification'],
      testFile: row.test_file as string | undefined,
      sortOrder: row.sort_order as number,
    };
  }

  // Session operations
  getSession(id: string): Session | undefined {
    const row = this.db.prepare('SELECT * FROM sessions WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    return row ? this.rowToSession(row) : undefined;
  }

  private rowToSession(row: Record<string, unknown>): Session {
    return {
      id: row.id as string,
      featureId: row.feature_id as string,
      goal: row.goal as string,
      status: row.status as Session['status'],
      featureVersionBefore: row.feature_version_before as number,
      featureVersionAfter: row.feature_version_after as number | undefined,
      createdAt: row.created_at as string,
      completedAt: row.completed_at as string | undefined,
    };
  }

  // Session operations (create)
  createSession(session: Session): void {
    this.db.prepare(`
      INSERT INTO sessions (id, feature_id, goal, status, feature_version_before, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      session.id,
      session.featureId,
      session.goal,
      session.status,
      session.featureVersionBefore,
      session.createdAt
    );
  }

  // Task operations
  getTask(id: string): Task | undefined {
    const row = this.db.prepare('SELECT * FROM tasks WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    return row ? this.rowToTask(row) : undefined;
  }

  getTasksBySession(sessionId: string): Task[] {
    const rows = this.db.prepare('SELECT * FROM tasks WHERE session_id = ?').all(sessionId) as Record<string, unknown>[];
    return rows.map(row => this.rowToTask(row));
  }

  createTask(task: Task): void {
    this.db.prepare(`
      INSERT INTO tasks (id, session_id, title, scope, status, agent_type, worktree_path, branch, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      task.id,
      task.sessionId,
      task.title,
      task.scope,
      task.status,
      task.agentType,
      task.worktreePath,
      task.branch,
      task.createdAt
    );
  }

  updateTask(id: string, updates: Partial<Task>): void {
    const setClauses: string[] = [];
    const values: unknown[] = [];

    if (updates.status !== undefined) {
      setClauses.push('status = ?');
      values.push(updates.status);
    }
    if (updates.worktreePath !== undefined) {
      setClauses.push('worktree_path = ?');
      values.push(updates.worktreePath);
    }
    if (updates.branch !== undefined) {
      setClauses.push('branch = ?');
      values.push(updates.branch);
    }

    if (setClauses.length > 0) {
      values.push(id);
      this.db.prepare(`UPDATE tasks SET ${setClauses.join(', ')} WHERE id = ?`).run(...values);
    }
  }

  private rowToTask(row: Record<string, unknown>): Task {
    return {
      id: row.id as string,
      sessionId: row.session_id as string,
      title: row.title as string,
      scope: row.scope as string,
      status: row.status as Task['status'],
      agentType: row.agent_type as Task['agentType'],
      worktreePath: row.worktree_path as string | undefined,
      branch: row.branch as string | undefined,
      createdAt: row.created_at as string,
    };
  }

  close(): void {
    this.db.close();
  }
}
