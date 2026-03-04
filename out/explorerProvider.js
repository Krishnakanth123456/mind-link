"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CodeReasonProvider = void 0;
const vscode = require("vscode");
const path = require("path");
class CodeReasonProvider {
    constructor(reasonManager) {
        this.reasonManager = reasonManager;
        this._onDidChangeTreeData = new vscode.EventEmitter();
        this.onDidChangeTreeData = this._onDidChangeTreeData.event;
    }
    refresh() {
        this._onDidChangeTreeData.fire();
    }
    getTreeItem(element) {
        return element;
    }
    getChildren(element) {
        if (element) {
            return Promise.resolve([]);
        }
        else {
            const reasons = this.reasonManager.getAllReasons();
            return Promise.resolve(reasons.map(r => new CodeReasonTreeItem(r)));
        }
    }
}
exports.CodeReasonProvider = CodeReasonProvider;
class CodeReasonTreeItem extends vscode.TreeItem {
    constructor(reason) {
        const label = `Line ${reason.line} – ${reason.reason.substring(0, 30)}${reason.reason.length > 30 ? '...' : ''}`;
        super(label, vscode.TreeItemCollapsibleState.None);
        this.reason = reason;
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
//# sourceMappingURL=explorerProvider.js.map