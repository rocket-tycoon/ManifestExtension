# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Legion is a VS Code extension for "living feature documentation" - tracking features as evolving descriptions of system capabilities rather than as work items. It enables AI agent orchestration by spawning multiple Claude agents in parallel terminals to work on tasks.

**Core concept**: Features are permanent documentation that describes what the system IS, not a changelog of what happened. Sessions and tasks are ephemeral work containers.

## Build & Test Commands

### Extension (TypeScript)
```bash
pnpm install                  # Install dependencies
pnpm compile                  # Build extension (tsc)
pnpm watch                    # Watch mode compilation
pnpm lint                     # Run ESLint
pnpm test                     # Run unit tests (vitest)
pnpm test:watch               # Watch mode tests
```

### Webview UI (Svelte)
```bash
cd webview-ui
pnpm install
pnpm dev                      # Vite dev server
pnpm build                    # Production build
pnpm test                     # Run component tests
```

### Legion Server (Rust - future)
```bash
cd legion-server
cargo build --release
cargo test --all
```

### Native Module Rebuild
After VS Code updates, rebuild better-sqlite3:
```bash
pnpm rebuild:vscode           # Rebuilds for Electron 39.2.7
```

## Architecture

### Data Flow
```
SQLite Database (better-sqlite3)
        │
    ┌───┴───────────────────────┐
    ▼                           ▼
VS Code Extension           MCP Server (planned)
    │                           │
    ▼                           ▼
Svelte Webviews          Terminal Agents (Claude)
```

### Key Components

**Extension Host** (`src/extension.ts`)
- Initializes database in `globalStorageUri`
- Registers commands: `legion.newModule`, `legion.newFeature`, `legion.startSession`
- Starts MCP server for agent communication

**Database Layer** (`src/db/`)
- `database.ts` - SQLite operations with better-sqlite3
- `models/` - TypeScript interfaces for Feature, Session, Task, AcceptanceCriterion
- JSON content stored in `content` column for flexible schema evolution

**MCP Server** (`src/mcp/server.ts`)
- Two tool categories:
  1. **Host Agent Tools**: `spawnTaskAgents`, `getSessionStatus` - called by orchestrating agent
  2. **Task Agent Tools**: `getTaskContext`, `markCriterionComplete`, `reportBlocker` - called by worker agents
- Terminals are prefilled but NOT auto-executed (human-in-the-loop)

**Agent Management** (`src/agents/`)
- `terminalManager.ts` - Creates VS Code terminals with environment vars `LEGION_TASK_ID`, `LEGION_MCP_PORT`
- `worktreeManager.ts` - Git worktree isolation for parallel work (planned)

**Webview UI** (`webview-ui/`)
- Svelte 5 + TailwindCSS
- `FeatureEditor.svelte` - Structured form for feature editing
- `SessionMonitor.svelte` - Progress tracking panel
- Components: `CriteriaList`, `FileList`, etc.

### Data Model Hierarchy

```
Module (grouping)
  └── Feature (living documentation)
        ├── content: { description, technicalNotes, keyFiles }
        ├── AcceptanceCriterion[] (checkable requirements)
        └── Session (ephemeral work container)
              └── Task (assigned to one agent)
                    └── ImplementationNote (agent feedback)
```

Feature states: `proposed` → `specified` → `implemented` → `deprecated`

## Testing

Unit tests use vitest with temp SQLite databases:
```typescript
// Tests create isolated DB files in os.tmpdir()
beforeEach(() => {
  dbPath = path.join(os.tmpdir(), `legion-test-${Date.now()}.db`);
  db = new LegionDatabase(dbPath);
});
```

Run a single test file:
```bash
pnpm test test/unit/database.spec.ts
```

## Design Documents

See `design/` for architecture decisions:
- `vscode-extension-mvp.md` - Full design spec, data model rationale, workflow diagrams
- `legion-server-architecture.md` - Rust server design (future)

## Key Patterns

### Human-in-the-Loop Agent Spawning
Terminals are created with prefilled commands but user must press Enter:
```typescript
terminal.sendText(command, false);  // false = no newline = no auto-execute
```

### JSON Content in SQLite
Features store flexible content as JSON, enabling schema evolution:
```sql
content JSON NOT NULL  -- { description, technicalNotes, keyFiles }
```

### Feature Versioning
Git-like history with snapshots, enabling diff/restore/squash operations on feature evolution.
