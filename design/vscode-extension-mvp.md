# Legion VSCode Extension MVP

## Core Philosophy: Features as Living Documentation

Legion takes a fundamentally different approach from traditional project management tools.

### The Problem with JIRA/Linear/Beads

Traditional tools track **work items** that accumulate as closed history:

```
Epic: Authentication
├── AUTH-123: Add login form ────────────── Closed
├── AUTH-124: Add validation ────────────── Closed
├── AUTH-125: Fix validation bug ────────── Closed
├── AUTH-126: Add rate limiting ─────────── Closed
├── AUTH-127: Fix rate limit edge case ──── Closed
└── AUTH-128: Update error messages ─────── Closed

❓ "How does login work?" → Read 6 tickets, reconstruct mentally
```

### Legion's Approach: Living System Documentation

Legion tracks **features** that describe the current state of the system:

```
Feature: User Login
├── State: Implemented
├── Description: "Users authenticate with email/password"
├── How it works: "Rate limited (5/min), Zod validation, AuthService"
├── Key files: [LoginForm.tsx, auth.ts, rateLimit.ts]
└── History: [v1 draft → v2 spec → v3 impl → v4 fixes → v5 current]

✅ "How does login work?" → Read this feature. Always current.
```

### Key Principle

> **Features are not work items to be closed. Features are living descriptions of system capabilities that evolve with the codebase.**

| Aspect | JIRA/Beads | Legion |
|--------|------------|--------|
| Core entity | Issue (work item) | Feature (system capability) |
| Lifecycle | Open → Closed → Forgotten | Proposed → Implemented → **Living** |
| After completion | Archived history | Updated documentation |
| Mental model | Changelog of what happened | Description of what IS |

---

## Validation Results

### Multi-Terminal Agents ✅ CONFIRMED

VSCode's [Terminal API](https://code.visualstudio.com/api/references/vscode-api) fully supports spawning multiple agents:

```typescript
const agent1 = vscode.window.createTerminal({ name: 'Agent: Auth' });
const agent2 = vscode.window.createTerminal({ name: 'Agent: API' });

agent1.sendText('cd /path/to/worktree-1 && claude');
agent2.sendText('cd /path/to/worktree-2 && gemini');
```

### MCP Tools for Agents ✅ PLANNED

Agents access features through deterministic MCP tools, not grep:

```typescript
// Legion MCP Server - Tools for Agents
const tools = {
  // Read context (deterministic, scoped to their task)
  get_my_task: () => Task,
  get_feature_context: () => Feature,
  get_acceptance_criteria: () => Criterion[],

  // Report progress (write-back)
  mark_criterion_complete: (id: string, notes?: string) => void,
  report_blocker: (id: string, reason: string) => void,
  add_implementation_note: (note: string) => void,
};
```

Agents never browse or search features - they call a tool, get exactly what they need.

### Webview + Svelte ✅ CONFIRMED

[VSCode-Webview-Extension-Svelte](https://github.com/Villy-P/VSCode-Webview-Extension-Svelte) (Svelte 5 + TailwindCSS)

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        SQLite Database                           │
│  (Features, Modules, Sessions, Tasks, FeatureVersions)          │
│  Content stored as JSON for flexibility                          │
└───────────────────────────────┬─────────────────────────────────┘
                                │
        ┌───────────────────────┼───────────────────────┐
        ▼                       ▼                       ▼
┌───────────────┐     ┌─────────────────┐     ┌───────────────┐
│ VSCode Ext    │     │  MCP Server     │     │ CLI (future)  │
│ (TPM UI)      │     │  (Agent tools)  │     │               │
└───────┬───────┘     └────────┬────────┘     └───────────────┘
        │                      │
        ▼                      ▼
┌───────────────┐     ┌─────────────────┐
│ Svelte        │     │ Terminal Agents │
│ Webviews      │     │ (Claude, etc.)  │
└───────────────┘     └─────────────────┘
```

---

## Data Model

### Core Entities

```typescript
// FEATURES are permanent, living documentation
interface Feature {
  id: string;
  moduleId: string;
  title: string;

  // Describes the feature's reality, NOT workflow status
  state: 'proposed' | 'specified' | 'implemented' | 'deprecated';

  // Content stored as JSON (flexible, validated)
  content: {
    description: string;           // What this feature IS
    technicalNotes: string;        // How it works
    keyFiles: string[];            // Code references
  };

  // Versioning
  currentVersion: number;
  createdAt: string;
  updatedAt: string;
}

// Structured acceptance criteria (not freeform markdown)
interface AcceptanceCriterion {
  id: string;
  featureId: string;
  text: string;
  status: 'pending' | 'complete' | 'blocked';
  completedByTaskId?: string;
  verification: 'manual' | 'test';
  testFile?: string;
}

// Agent feedback captured separately
interface ImplementationNote {
  id: string;
  featureId: string;
  taskId: string;
  agentId: string;
  content: string;
  filesChanged: string[];
  timestamp: string;
}

// SESSIONS are ephemeral work containers
interface Session {
  id: string;
  featureId: string;
  goal: string;  // "Initial implementation" | "Add rate limiting" | "Bug fix"
  status: 'active' | 'completed' | 'failed';

  // Track feature state before/after
  featureVersionBefore: number;
  featureVersionAfter?: number;

  createdAt: string;
  completedAt?: string;
}

// TASKS are even more ephemeral - within a session
interface Task {
  id: string;
  sessionId: string;
  title: string;
  scope: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  agentType: 'claude' | 'gemini' | 'codex';
  worktreePath?: string;
  branch?: string;
}
```

### Feature Versioning (Git-like History)

```typescript
interface FeatureVersion {
  featureId: string;
  version: number;
  snapshot: FeatureSnapshot;  // Full state at this point
  message: string;            // "Added rate limiting requirement"
  author: 'user' | 'agent' | 'system';
  createdAt: string;
}

// Operations
featureHistory.create(featureId, message);           // New version
featureHistory.squash(featureId, fromV, toV, msg);   // Combine versions
featureHistory.diff(featureId, v1, v2);              // Compare
featureHistory.restore(featureId, version);          // Rollback
```

This enables:
- See feature as it was when session started
- Compare spec vs implementation
- Squash draft iterations into clean history
- Audit trail of how feature evolved

### SQLite Schema

```sql
CREATE TABLE features (
  id TEXT PRIMARY KEY,
  module_id TEXT REFERENCES modules(id),
  title TEXT NOT NULL,
  state TEXT NOT NULL CHECK (state IN ('proposed', 'specified', 'implemented', 'deprecated')),
  content JSON NOT NULL,
  current_version INTEGER DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE acceptance_criteria (
  id TEXT PRIMARY KEY,
  feature_id TEXT REFERENCES features(id),
  text TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  completed_by_task_id TEXT,
  verification TEXT DEFAULT 'manual',
  test_file TEXT,
  sort_order INTEGER
);

CREATE TABLE feature_versions (
  feature_id TEXT REFERENCES features(id),
  version INTEGER,
  snapshot JSON NOT NULL,
  message TEXT,
  author TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (feature_id, version)
);

CREATE TABLE implementation_notes (
  id TEXT PRIMARY KEY,
  feature_id TEXT REFERENCES features(id),
  task_id TEXT REFERENCES tasks(id),
  content TEXT NOT NULL,
  files_changed JSON,
  created_at TEXT NOT NULL
);

CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  feature_id TEXT REFERENCES features(id),
  goal TEXT NOT NULL,
  status TEXT NOT NULL,
  feature_version_before INTEGER,
  feature_version_after INTEGER,
  created_at TEXT NOT NULL,
  completed_at TEXT
);

CREATE TABLE tasks (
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
```

---

## MVP Feature Set

### Phase 1: Foundation (Week 1)

#### 1.1 Project Setup
- [ ] VSCode extension scaffold (TypeScript)
- [ ] Svelte 5 webview setup with TailwindCSS
- [ ] SQLite integration (better-sqlite3)
- [ ] Basic extension activation

#### 1.2 Tree View (Native VSCode)
```
LEGION
├── 📁 rocket-tycoon
│   ├── 📂 Authentication
│   │   ├── 📄 User Login (implemented)
│   │   └── 📄 OAuth Integration (specified)
│   └── 📂 API
│       └── 📄 Rate Limiting (proposed)
```

- Custom TreeDataProvider reading from SQLite
- Context menus: New Module, New Feature, Start Session
- Icons reflect feature state (not workflow status)

### Phase 2: Feature Editor (Week 2)

#### 2.1 Structured Feature Editor (Svelte Webview)

NOT a freeform markdown file - a structured form with validation:

```
┌─────────────────────────────────────────────────────────────┐
│ User Login                                    v3 ▼  [Save] │
├─────────────────────────────────────────────────────────────┤
│ Module: [Authentication ▼]     State: [Implemented ▼]      │
├─────────────────────────────────────────────────────────────┤
│ Description                                                 │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ Users authenticate with email and password. Login form  │ │
│ │ validates input client-side with Zod, then calls        │ │
│ │ AuthService. Rate limited to 5 attempts per minute.     │ │
│ │ [Markdown with preview toggle]                          │ │
│ └─────────────────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────────────┤
│ Acceptance Criteria                              [+ Add]    │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ ☑ User can enter email and password      [Manual ▼]    │ │
│ │ ☑ Validation errors shown inline         [Manual ▼]    │ │
│ │ ☑ Rate limiting (5 req/min)              [Test  ▼] 📁  │ │
│ │ ☐ Redirect to dashboard on success       [Manual ▼]    │ │
│ └─────────────────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────────────┤
│ Technical Notes                                             │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ - Uses AuthService (src/services/auth.ts)               │ │
│ │ - Zod schema at src/schemas/login.ts                    │ │
│ │ - Rate limit middleware in src/middleware/              │ │
│ └─────────────────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────────────┤
│ Key Files                                        [+ Add]    │
│   src/components/LoginForm.tsx                              │
│   src/services/auth.ts                                      │
│   src/middleware/rateLimit.ts                               │
├─────────────────────────────────────────────────────────────┤
│ Implementation Notes (from agents)              [Collapse]  │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ Session: Initial Implementation (2025-01-09)            │ │
│ │ Agent: Claude                                           │ │
│ │ - Created LoginForm with controlled inputs              │ │
│ │ - Added useLoginForm hook for state management          │ │
│ │ - Integrated with existing AuthService                  │ │
│ │ Files: LoginForm.tsx, useLoginForm.ts, auth.ts          │ │
│ └─────────────────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────────────┤
│ [📜 History]  [📤 Export MD]  [▶ Start Session]            │
└─────────────────────────────────────────────────────────────┘
```

**Benefits over freeform markdown:**
- Schema validation prevents corruption
- Structured criteria can be checked off programmatically
- Key files are links, not text
- Implementation notes are queryable
- Version history is managed, not just git commits

#### 2.2 MCP Server for Agent Access

Agents don't grep for features - they call deterministic tools:

```typescript
// src/mcp/server.ts
import { Server } from '@anthropic-ai/mcp';

const server = new Server({
  tools: {
    // Context retrieval (read-only, scoped to assigned task)
    get_my_task: {
      description: 'Get the task you are assigned to work on',
      handler: async (params, context) => {
        const taskId = context.agentTaskId;
        return db.getTask(taskId);
      }
    },

    get_feature_context: {
      description: 'Get the full feature context for your task',
      handler: async (params, context) => {
        const task = await db.getTask(context.agentTaskId);
        const session = await db.getSession(task.sessionId);
        const feature = await db.getFeature(session.featureId);
        const criteria = await db.getCriteria(feature.id);
        return { feature, criteria, task };
      }
    },

    // Progress reporting (write)
    mark_criterion_complete: {
      description: 'Mark an acceptance criterion as complete',
      parameters: {
        criterionId: { type: 'string' },
        notes: { type: 'string', optional: true }
      },
      handler: async ({ criterionId, notes }, context) => {
        await db.updateCriterion(criterionId, {
          status: 'complete',
          completedByTaskId: context.agentTaskId
        });
        if (notes) {
          await db.addImplementationNote(context.agentTaskId, notes);
        }
      }
    },

    report_blocker: {
      description: 'Report that a criterion is blocked',
      parameters: {
        criterionId: { type: 'string' },
        reason: { type: 'string' }
      },
      handler: async ({ criterionId, reason }, context) => {
        await db.updateCriterion(criterionId, {
          status: 'blocked'
        });
        await db.addImplementationNote(context.agentTaskId, `BLOCKED: ${reason}`);
      }
    },

    add_implementation_note: {
      description: 'Add a note about what you implemented',
      parameters: {
        content: { type: 'string' },
        filesChanged: { type: 'array', items: { type: 'string' }, optional: true }
      },
      handler: async ({ content, filesChanged }, context) => {
        await db.addImplementationNote(context.agentTaskId, content, filesChanged);
      }
    }
  }
});
```

### Phase 3: Agent Orchestration (Week 3)

#### 3.1 Session Workflow

```
TPM clicks "Start Session" on Feature
         │
         ▼
┌─────────────────────────────┐
│ 1. Snapshot feature version │  (for history)
│ 2. Create Session record    │
│ 3. Create Task(s)           │
└──────────────┬──────────────┘
               │
        ┌──────┴──────┐
        ▼             ▼
┌─────────────┐ ┌─────────────┐
│   Task 1    │ │   Task 2    │
│ Worktree    │ │ Worktree    │
│ Terminal    │ │ Terminal    │
│ MCP Client  │ │ MCP Client  │
└──────┬──────┘ └──────┬──────┘
       │               │
       ▼               ▼
   Agent works     Agent works
   Calls MCP       Calls MCP
   tools           tools
       │               │
       ▼               ▼
┌─────────────────────────────┐
│ Session completes           │
│ Feature updated from notes  │
│ New version created         │
└─────────────────────────────┘
```

#### 3.2 Terminal Management

```typescript
class AgentTerminalManager {
  async spawnAgent(task: Task): Promise<void> {
    // 1. Create worktree
    const worktree = await this.worktreeManager.create(task.id, 'main');

    // 2. Create terminal with MCP server connection
    const terminal = vscode.window.createTerminal({
      name: `Agent: ${task.title}`,
      cwd: worktree.path,
      env: {
        LEGION_TASK_ID: task.id,
        LEGION_MCP_PORT: this.mcpServer.port.toString(),
      }
    });

    // 3. Start agent with MCP tools available
    terminal.sendText(`claude --mcp-server localhost:${this.mcpServer.port}`);

    // 4. Inject initial prompt
    await this.waitForReady(terminal);
    terminal.sendText(this.buildPrompt(task));
  }

  private buildPrompt(task: Task): string {
    return `
You are working on: ${task.title}

Use the Legion MCP tools to:
- get_feature_context - Understand what you're building
- mark_criterion_complete - Check off requirements as you finish them
- add_implementation_note - Document what you built

Begin by calling get_feature_context to understand the full requirements.
`;
  }
}
```

### Phase 4: Session Completion (Week 4)

#### 4.1 Session Monitor Panel

```
┌─────────────────────────────────────────────────────────────┐
│ Session: Initial Implementation              [Stop All]     │
│ Feature: User Login                                         │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│ Acceptance Criteria Progress                                │
│ ████████████░░░░ 3/4 complete                              │
│                                                             │
│ ☑ User can enter email and password                        │
│ ☑ Validation errors shown inline                           │
│ ☑ Rate limiting (5 req/min)                                │
│ ☐ Redirect to dashboard on success                         │
│                                                             │
├─────────────────────────────────────────────────────────────┤
│ Tasks                                                       │
│                                                             │
│ Task 1: Core Login Flow                      ✅ Complete    │
│ ├─ Agent: claude                                            │
│ ├─ Branch: legion/task-001                                  │
│ ├─ Criteria completed: 3                                    │
│ └─ [View Terminal] [View Diff] [View Notes]                 │
│                                                             │
│ Task 2: Dashboard Redirect                   🔄 Running     │
│ ├─ Agent: claude                                            │
│ ├─ Branch: legion/task-002                                  │
│ └─ [View Terminal] [Stop]                                   │
│                                                             │
├─────────────────────────────────────────────────────────────┤
│ [Merge Completed Tasks]  [Complete Session]                 │
└─────────────────────────────────────────────────────────────┘
```

#### 4.2 Session Completion Flow

```typescript
async completeSession(sessionId: string): Promise<void> {
  const session = await db.getSession(sessionId);
  const feature = await db.getFeature(session.featureId);

  // 1. Merge all completed task worktrees
  for (const task of await db.getTasksBySession(sessionId)) {
    if (task.status === 'completed') {
      await this.worktreeManager.squashMerge(task.worktreePath, task.branch);
    }
  }

  // 2. Aggregate implementation notes into feature
  const notes = await db.getImplementationNotesBySession(sessionId);
  const aggregatedNotes = this.aggregateNotes(notes);

  // 3. Update feature with implementation details
  await db.updateFeatureContent(feature.id, {
    ...feature.content,
    technicalNotes: this.mergeNotes(feature.content.technicalNotes, aggregatedNotes),
    keyFiles: this.mergeFiles(feature.content.keyFiles, notes.flatMap(n => n.filesChanged))
  });

  // 4. Update feature state
  const allCriteriaMet = await db.allCriteriaMet(feature.id);
  if (allCriteriaMet) {
    await db.updateFeatureState(feature.id, 'implemented');
  }

  // 5. Create new feature version
  await featureHistory.create(feature.id, `Session: ${session.goal}`);

  // 6. Mark session complete
  await db.updateSession(sessionId, {
    status: 'completed',
    completedAt: new Date().toISOString(),
    featureVersionAfter: feature.currentVersion + 1
  });
}
```

---

## Technical Decisions

### Why Database (not files)?
- **Schema validation** - Features have required structure, prevents corruption
- **Structured queries** - "Show all features in proposed state"
- **Versioning** - Git-like history with squash, not just file commits
- **Agent tools** - Deterministic access, not grep
- **Referential integrity** - Criteria linked to features, notes linked to tasks

### Why Svelte Webview for Editor (not Virtual FS)?
- **Structured input** - Form fields, not freeform text that could be malformed
- **Validation** - Required fields, type checking before save
- **Rich UI** - Checkbox lists, file pickers, collapsible sections
- **Version control** - History viewer, diff, restore built into UI

### Why MCP Tools (not file-based context)?
- **Deterministic** - Agent calls tool, gets exactly their context
- **Scoped** - Agents only see their assigned task, not all features
- **Write-back** - Agents can report progress, update criteria
- **No grep** - Agents don't browse feature documents

### Why SQLite + JSON?
- **Relational** - Foreign keys, joins for queries
- **Flexible** - JSON content field for evolving schema
- **Portable** - Single file, no server
- **Proven** - Beads and others validate this approach

---

## File Structure

```
legion-vscode/
├── package.json
├── src/
│   ├── extension.ts              # Activation, commands
│   ├── db/
│   │   ├── database.ts           # SQLite + better-sqlite3
│   │   ├── models/
│   │   │   ├── feature.ts
│   │   │   ├── criterion.ts
│   │   │   ├── session.ts
│   │   │   └── task.ts
│   │   └── featureHistory.ts     # Versioning operations
│   ├── mcp/
│   │   └── server.ts             # MCP server for agents
│   ├── tree/
│   │   └── legionTreeProvider.ts
│   ├── agents/
│   │   ├── terminalManager.ts
│   │   └── worktreeManager.ts
│   └── panels/
│       ├── featureEditorPanel.ts
│       └── sessionMonitorPanel.ts
├── webview-ui/
│   ├── package.json
│   ├── src/
│   │   ├── FeatureEditor.svelte
│   │   ├── SessionMonitor.svelte
│   │   ├── components/
│   │   │   ├── CriteriaList.svelte
│   │   │   ├── MarkdownEditor.svelte
│   │   │   ├── FileList.svelte
│   │   │   └── VersionHistory.svelte
│   │   └── lib/
│   │       └── vscode.ts
│   └── vite.config.ts
└── test/
```

---

## MVP Success Criteria

1. **Living Documentation**: Features describe current system state, not just work history
2. **Structured Editing**: TPM edits features in validated form UI
3. **Agent Tools**: Agents access context via MCP, report progress via MCP
4. **Parallel Execution**: 2+ agents working simultaneously in isolated worktrees
5. **Automatic Updates**: Session completion updates feature with implementation notes
6. **Version History**: Can view/compare/restore previous feature versions

---

## Out of Scope for MVP

- Automatic task breakdown (AI-assisted decomposition)
- Agent-to-agent communication
- Real-time terminal streaming to webview
- Cost tracking
- Multiple project support
- Team collaboration / permissions
- CLI interface

---

## Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| MCP adoption in CLI agents | High | Fall back to prompt injection if MCP not supported |
| Agent doesn't use tools | Medium | Strong prompt engineering, tool call reminders |
| Feature state drift | Medium | Prompt to update feature after manual code changes |
| Version history bloat | Low | Squash operation, auto-cleanup of old versions |

---

## References

- [VSCode Extension API](https://code.visualstudio.com/api)
- [Terminal API Example](https://github.com/Tyriar/vscode-terminal-api-example)
- [Svelte 5 Webview Template](https://github.com/Villy-P/VSCode-Webview-Extension-Svelte)
- [MCP Specification](https://modelcontextprotocol.io/)
- [better-sqlite3](https://github.com/WiseLibs/better-sqlite3)
- [Beads](https://beads.dev/) - Reference for SQLite + JSON approach
