import * as vscode from 'vscode';
import type { RocketCrewDatabase } from '../db/database';
import type { Feature, Module } from '../db/models';

type TreeItem = ModuleTreeItem | FeatureTreeItem;

class ModuleTreeItem extends vscode.TreeItem {
  constructor(public readonly module: Module) {
    super(module.name, vscode.TreeItemCollapsibleState.Expanded);
    this.contextValue = 'module';
    this.iconPath = new vscode.ThemeIcon('folder');
  }
}

class FeatureTreeItem extends vscode.TreeItem {
  constructor(public readonly feature: Feature) {
    super(feature.title, vscode.TreeItemCollapsibleState.None);
    this.contextValue = 'feature';
    this.description = feature.state;
    this.iconPath = this.getIcon();
    this.command = {
      command: 'rocketcrew.openFeature',
      title: 'Open Feature',
      arguments: [feature.id],
    };
  }

  private getIcon(): vscode.ThemeIcon {
    switch (this.feature.state) {
      case 'proposed': return new vscode.ThemeIcon('lightbulb');
      case 'specified': return new vscode.ThemeIcon('file-text');
      case 'implemented': return new vscode.ThemeIcon('check');
      case 'deprecated': return new vscode.ThemeIcon('archive');
    }
  }
}

export class RocketCrewTreeProvider implements vscode.TreeDataProvider<TreeItem> {
  private _onDidChangeTreeData = new vscode.EventEmitter<TreeItem | undefined>();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  constructor(private db: RocketCrewDatabase) {}

  refresh(): void {
    this._onDidChangeTreeData.fire(undefined);
  }

  getTreeItem(element: TreeItem): vscode.TreeItem {
    return element;
  }

  getChildren(element?: TreeItem): TreeItem[] {
    if (!element) {
      // TODO: Return modules from database
      return [];
    }

    if (element instanceof ModuleTreeItem) {
      // TODO: Return features for this module
      return [];
    }

    return [];
  }
}
