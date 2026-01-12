import * as vscode from 'vscode';
import type { RocketCrewDatabase } from '../db/database';

export class FeatureEditorPanel {
  public static readonly viewType = 'rocketcrew.featureEditor';

  private readonly _panel: vscode.WebviewPanel;
  private readonly _extensionUri: vscode.Uri;
  private _featureId: string;

  private constructor(
    panel: vscode.WebviewPanel,
    extensionUri: vscode.Uri,
    featureId: string,
    private db: RocketCrewDatabase
  ) {
    this._panel = panel;
    this._extensionUri = extensionUri;
    this._featureId = featureId;

    this._update();

    this._panel.onDidDispose(() => this.dispose());

    this._panel.webview.onDidReceiveMessage(
      message => this._handleMessage(message)
    );
  }

  public static createOrShow(
    extensionUri: vscode.Uri,
    featureId: string,
    db: RocketCrewDatabase
  ): FeatureEditorPanel {
    const column = vscode.ViewColumn.One;

    const panel = vscode.window.createWebviewPanel(
      FeatureEditorPanel.viewType,
      'Feature Editor',
      column,
      {
        enableScripts: true,
        localResourceRoots: [vscode.Uri.joinPath(extensionUri, 'webview-ui', 'dist')],
      }
    );

    return new FeatureEditorPanel(panel, extensionUri, featureId, db);
  }

  private _update(): void {
    const feature = this.db.getFeature(this._featureId);
    const criteria = this.db.getCriteriaByFeature(this._featureId);

    this._panel.webview.html = this._getHtmlForWebview(this._panel.webview);
    this._panel.webview.postMessage({
      type: 'init',
      feature,
      criteria,
    });
  }

  private _handleMessage(message: { type: string; [key: string]: unknown }): void {
    switch (message.type) {
      case 'save':
        // TODO: Save feature changes
        break;
      case 'startSession':
        // TODO: Start new session
        break;
    }
  }

  private _getHtmlForWebview(webview: vscode.Webview): string {
    // TODO: Load compiled Svelte webview
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Feature Editor</title>
</head>
<body>
  <div id="app"></div>
  <script type="module" src="${webview.asWebviewUri(
    vscode.Uri.joinPath(this._extensionUri, 'webview-ui', 'dist', 'main.js')
  )}"></script>
</body>
</html>`;
  }

  public dispose(): void {
    this._panel.dispose();
  }
}
