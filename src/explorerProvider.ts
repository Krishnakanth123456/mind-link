import * as vscode from 'vscode';
import { ReasonManager, CodeReason } from './reasonManager';
import * as path from 'path';

export class CodeReasonProvider implements vscode.TreeDataProvider<CodeReasonTreeItem> {
  private _onDidChangeTreeData: vscode.EventEmitter<CodeReasonTreeItem | undefined | void> = new vscode.EventEmitter<CodeReasonTreeItem | undefined | void>();
  readonly onDidChangeTreeData: vscode.Event<CodeReasonTreeItem | undefined | void> = this._onDidChangeTreeData.event;

  constructor(private reasonManager: ReasonManager) {}

  refresh(): void {
    this._onDidChangeTreeData.fire();
  }

  getTreeItem(element: CodeReasonTreeItem): vscode.TreeItem {
    return element;
  }

  getChildren(element?: CodeReasonTreeItem): Thenable<CodeReasonTreeItem[]> {
    if (element) {
      return Promise.resolve([]);
    } else {
      const reasons = this.reasonManager.getAllReasons();
      return Promise.resolve(reasons.map(r => new CodeReasonTreeItem(r)));
    }
  }
}

class CodeReasonTreeItem extends vscode.TreeItem {
  constructor(public readonly reason: CodeReason) {
    const label = `Line ${reason.line} – ${reason.reason.substring(0, 30)}${reason.reason.length > 30 ? '...' : ''}`;
    super(label, vscode.TreeItemCollapsibleState.None);
    
    this.tooltip = `${reason.reason}\nAuthor: ${reason.author}\nDate: ${reason.date}`;
    this.description = reason.file;
    this.iconPath = new vscode.ThemeIcon('info');
    this.command = {
      command: 'vscode.open',
      title: 'Open File',
      arguments: [
        vscode.Uri.file(path.join(vscode.workspace.workspaceFolders?.[0].uri.fsPath || '', reason.file)),
        { selection: new vscode.Range(reason.line - 1, 0, reason.line - 1, 0) }
      ]
    };
    this.contextValue = 'codeReasonItem';
  }
}
