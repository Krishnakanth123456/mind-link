import * as vscode from 'vscode';
import { ReasonManager, CodeReason } from './reasonManager';

export class CodeReasonProvider implements vscode.TreeDataProvider<CodeReasonItem> {
    private _onDidChangeTreeData: vscode.EventEmitter<CodeReasonItem | undefined | null | void> = new vscode.EventEmitter<CodeReasonItem | undefined | null | void>();
    readonly onDidChangeTreeData: vscode.Event<CodeReasonItem | undefined | null | void> = this._onDidChangeTreeData.event;

    refresh(): void {
        this._onDidChangeTreeData.fire();
    }

    getTreeItem(element: CodeReasonItem): vscode.TreeItem {
        return element;
    }

    async getChildren(element?: CodeReasonItem): Promise<CodeReasonItem[]> {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            return [];
        }

        const reasons = ReasonManager.parseReasons(editor.document);
        return reasons.map(r => new CodeReasonItem(
            `Line ${r.line + 1} - ${r.explanation.substring(0, 30)}...`,
            r.explanation,
            r.line,
            vscode.TreeItemCollapsibleState.None,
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
        public readonly label: string,
        public readonly tooltip: string,
        public readonly line: number,
        public readonly collapsibleState: vscode.TreeItemCollapsibleState,
        public readonly command?: vscode.Command
    ) {
        super(label, collapsibleState);
        this.tooltip = `${this.tooltip}`;
        this.description = `L${line + 1}`;
        this.contextValue = 'reason';
        this.iconPath = new vscode.ThemeIcon('info');
    }
}
