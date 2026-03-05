import * as vscode from 'vscode';
import { ReasonManager } from './reasonManager';

export class CodeReasonProvider implements vscode.TreeDataProvider<CodeReasonItem> {
    private _onDidChangeTreeData = new vscode.EventEmitter<CodeReasonItem | undefined | null | void>();
    readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

    constructor(private readonly reasonManager: ReasonManager) {}

    refresh(): void {
        this._onDidChangeTreeData.fire();
    }

    getTreeItem(element: CodeReasonItem): vscode.TreeItem {
        return element;
    }

    getChildren(_element?: CodeReasonItem): CodeReasonItem[] {
        const editor = vscode.window.activeTextEditor;
        if (!editor) { return []; }

        const reasons = this.reasonManager.getForFile(editor.document.uri.toString());
        return reasons.map(r => new CodeReasonItem(
            `Line ${r.line + 1} – ${r.explanation.substring(0, 40)}${r.explanation.length > 40 ? '…' : ''}`,
            `${r.explanation}\n\nAuthor: ${r.author} | Date: ${r.date}`,
            r.line,
            {
                command: 'codereason.showReasons',
                title: 'Go to reason',
                arguments: [r.line]
            }
        ));
    }
}

class CodeReasonItem extends vscode.TreeItem {
    constructor(
        label: string,
        tooltip: string,
        public readonly line: number,
        command?: vscode.Command
    ) {
        super(label, vscode.TreeItemCollapsibleState.None);
        this.tooltip = tooltip;
        this.description = `L${line + 1}`;
        this.contextValue = 'reason';
        this.iconPath = new vscode.ThemeIcon('lightbulb');
        this.command = command;
    }
}
