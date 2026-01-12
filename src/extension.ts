import * as vscode from 'vscode';
import * as path from 'path';
import { RocketCrewDatabase } from './db/database';
import { RocketCrewMcpServer } from './mcp/server';
import { RocketCrewTreeProvider } from './tree/rocketcrewTreeProvider';
import type { Feature, Session, Task, AcceptanceCriterion } from './db/models';

let db: RocketCrewDatabase;
let mcpServer: RocketCrewMcpServer;

export function activate(context: vscode.ExtensionContext) {
  console.log('RocketCrew extension activating...');

  // Initialize database
  const dbPath = path.join(context.globalStorageUri.fsPath, 'rocketcrew.db');
  vscode.workspace.fs.createDirectory(context.globalStorageUri);
  db = new RocketCrewDatabase(dbPath);
  console.log(`RocketCrew database initialized at ${dbPath}`);

  // Initialize MCP server
  mcpServer = new RocketCrewMcpServer(db);
  mcpServer.start().then(() => {
    console.log(`RocketCrew MCP server started on port ${mcpServer.port}`);
  });

  // Register tree view
  const treeProvider = new RocketCrewTreeProvider(db);
  vscode.window.registerTreeDataProvider('rocketcrew.features', treeProvider);

  // Register commands
  context.subscriptions.push(
    vscode.commands.registerCommand('rocketcrew.refreshTree', () => {
      treeProvider.refresh();
    }),

    vscode.commands.registerCommand('rocketcrew.newModule', async () => {
      const name = await vscode.window.showInputBox({
        prompt: 'Module name',
        placeHolder: 'e.g., Authentication'
      });
      if (name) {
        // TODO: Create module in database
        vscode.window.showInformationMessage(`Module "${name}" created`);
        treeProvider.refresh();
      }
    }),

    vscode.commands.registerCommand('rocketcrew.newFeature', async () => {
      const title = await vscode.window.showInputBox({
        prompt: 'Feature title',
        placeHolder: 'e.g., User Login'
      });
      if (title) {
        // TODO: Create feature in database
        vscode.window.showInformationMessage(`Feature "${title}" created`);
        treeProvider.refresh();
      }
    }),

    // Main command for spawning agents
    vscode.commands.registerCommand('rocketcrew.startSession', async (featureOrId?: Feature | string) => {
      let feature: Feature | undefined;

      if (typeof featureOrId === 'string') {
        feature = db.getFeature(featureOrId);
      } else if (featureOrId) {
        feature = featureOrId;
      } else {
        // Prompt user to select a feature
        const features = db.getAllFeatures();
        if (features.length === 0) {
          vscode.window.showWarningMessage('No features found. Create a feature first.');
          return;
        }
        const selected = await vscode.window.showQuickPick(
          features.map(f => ({ label: f.title, feature: f })),
          { placeHolder: 'Select a feature to start a session' }
        );
        if (!selected) return;
        feature = selected.feature;
      }

      if (!feature) {
        vscode.window.showErrorMessage('Feature not found');
        return;
      }

      await startSessionForFeature(feature, treeProvider);
    }),

    // Direct command to spawn agents by task IDs (for testing)
    vscode.commands.registerCommand('rocketcrew.spawnAgents', async (taskIds: string[]) => {
      const results = await mcpServer.spawnTaskAgents(taskIds);
      const succeeded = results.results.filter(r => r.status === 'created').length;
      const failed = results.results.filter(r => r.status === 'error').length;

      vscode.window.showInformationMessage(
        `Spawned ${succeeded} agent terminal(s)${failed > 0 ? `, ${failed} failed` : ''}`
      );

      return results;
    }),

    // Test command: create sample data and spawn agents
    vscode.commands.registerCommand('rocketcrew.testSpawnAgents', async () => {
      await createTestDataAndSpawnAgents(treeProvider);
    })
  );

  context.subscriptions.push({
    dispose: () => {
      mcpServer.stop();
      db.close();
    }
  });

  console.log('RocketCrew extension activated');
}

async function startSessionForFeature(feature: Feature, treeProvider: RocketCrewTreeProvider): Promise<void> {
  const goal = await vscode.window.showInputBox({
    prompt: 'Session goal',
    placeHolder: 'e.g., Initial implementation',
    value: feature.state === 'proposed' ? 'Initial implementation' : 'Enhancement'
  });

  if (!goal) return;

  // Create session
  const sessionId = generateId();
  const session: Session = {
    id: sessionId,
    featureId: feature.id,
    goal,
    status: 'active',
    featureVersionBefore: feature.currentVersion,
    createdAt: new Date().toISOString()
  };
  db.createSession(session);

  // Get criteria for this feature
  const criteria = db.getCriteriaByFeature(feature.id);

  // Ask how many agents to spawn
  const agentCountStr = await vscode.window.showInputBox({
    prompt: 'How many agents to spawn?',
    placeHolder: '1-4',
    value: Math.min(criteria.length, 2).toString()
  });

  const agentCount = parseInt(agentCountStr || '1', 10);
  if (isNaN(agentCount) || agentCount < 1) {
    vscode.window.showErrorMessage('Invalid agent count');
    return;
  }

  // Create tasks - divide criteria among agents
  const tasks: Task[] = [];
  const criteriaPerAgent = Math.ceil(criteria.length / agentCount);

  for (let i = 0; i < agentCount; i++) {
    const taskCriteria = criteria.slice(i * criteriaPerAgent, (i + 1) * criteriaPerAgent);
    const taskId = generateId();

    const task: Task = {
      id: taskId,
      sessionId,
      title: taskCriteria.length > 0
        ? `${feature.title} - Part ${i + 1}`
        : `${feature.title} - Task ${i + 1}`,
      scope: taskCriteria.map(c => c.text).join('; '),
      status: 'pending',
      agentType: 'claude',
      createdAt: new Date().toISOString()
    };

    db.createTask(task);
    tasks.push(task);
  }

  // Spawn agents for all tasks
  const taskIds = tasks.map(t => t.id);
  const results = await mcpServer.spawnTaskAgents(taskIds);

  const succeeded = results.results.filter(r => r.status === 'created').length;
  vscode.window.showInformationMessage(
    `Session started: ${succeeded} agent terminal(s) ready. Press Enter in each terminal to start.`
  );

  treeProvider.refresh();
}

async function createTestDataAndSpawnAgents(treeProvider: RocketCrewTreeProvider): Promise<void> {
  // Create a test feature if none exists
  let features = db.getAllFeatures();
  let feature: Feature;

  if (features.length === 0) {
    const featureId = generateId();
    feature = {
      id: featureId,
      moduleId: 'test-module',
      title: 'User Authentication',
      state: 'specified',
      content: {
        description: 'Users can log in with email and password',
        technicalNotes: 'Use bcrypt for password hashing, JWT for sessions',
        keyFiles: ['src/auth/login.ts', 'src/auth/session.ts']
      },
      currentVersion: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    db.createFeature(feature);

    // Add acceptance criteria
    const criteriaTexts = [
      'User can enter email and password',
      'Validation errors shown inline',
      'Successful login redirects to dashboard',
      'Failed login shows error message'
    ];

    criteriaTexts.forEach((text, i) => {
      db.createCriterion({
        id: generateId(),
        featureId,
        text,
        status: 'pending',
        verification: 'manual',
        sortOrder: i
      });
    });

    vscode.window.showInformationMessage('Created test feature: User Authentication');
  } else {
    feature = features[0];
  }

  // Start a session for this feature
  await startSessionForFeature(feature, treeProvider);
}

function generateId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function deactivate() {
  // Cleanup handled by subscriptions
}
