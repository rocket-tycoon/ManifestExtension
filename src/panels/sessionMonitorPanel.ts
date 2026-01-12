import * as vscode from 'vscode';
import type { RocketCrewDatabase } from '../db/database';

export class SessionMonitorPanel {
  public static readonly viewType = 'rocketcrew.sessionMonitor';

  private readonly _panel: vscode.WebviewPanel;
  private readonly _extensionUri: vscode.Uri;
  private _sessionId: string;

  private constructor(
    panel: vscode.WebviewPanel,
    extensionUri: vscode.Uri,
    sessionId: string,
    private db: RocketCrewDatabase
  ) {
    this._panel = panel;
    this._extensionUri = extensionUri;
    this._sessionId = sessionId;

    this._update();

    this._panel.onDidDispose(() => this.dispose());

    this._panel.webview.onDidReceiveMessage(
      message => this._handleMessage(message)
    );
  }

  public static createOrShow(
    extensionUri: vscode.Uri,
    sessionId: string,
    db: RocketCrewDatabase
  ): SessionMonitorPanel {
    const column = vscode.ViewColumn.Two;

    const panel = vscode.window.createWebviewPanel(
      SessionMonitorPanel.viewType,
      'Session Monitor',
      column,
      {
        enableScripts: true,
        localResourceRoots: [vscode.Uri.joinPath(extensionUri, 'webview-ui', 'dist')],
      }
    );

    return new SessionMonitorPanel(panel, extensionUri, sessionId, db);
  }

  private _update(): void {
    const session = this.db.getSession(this._sessionId);
    const tasks = session ? this.db.getTasksBySession(this._sessionId) : [];

    this._panel.webview.html = this._getHtmlForWebview(this._panel.webview);
    this._panel.webview.postMessage({
      type: 'init',
      session,
      tasks,
    });
  }

  private _handleMessage(message: { type: string; [key: string]: unknown }): void {
    switch (message.type) {
      case 'stopTask':
        // TODO: Stop running task
        break;
      case 'completeSession':
        // TODO: Complete session and merge work
        break;
    }
  }

  private _getHtmlForWebview(webview: vscode.Webview): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Session Monitor</title>
</head>
<body>
  <div id="app"></div>
  <script type="module" src="${webview.asWebviewUri(
    vscode.Uri.joinPath(this._extensionUri, 'webview-ui', 'dist', 'sessionMonitor.js')
  )}"></script>
</body>
</html>`;
  }

  public dispose(): void {
    this._panel.dispose();
  }
}
