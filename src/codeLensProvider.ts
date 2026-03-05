import * as vscode from 'vscode';
import { ReasonManager } from './reasonManager';

export class CodeReasonCodeLensProvider implements vscode.CodeLensProvider {
    private _onDidChangeCodeLenses = new vscode.EventEmitter<void>();
    readonly onDidChangeCodeLenses = this._onDidChangeCodeLenses.event;

    constructor(private readonly reasonManager: ReasonManager) {}

    /** Called by the extension when reasons are added/removed */
    refresh(): void {
        this._onDidChangeCodeLenses.fire();
    }

    provideCodeLenses(document: vscode.TextDocument): vscode.CodeLens[] {
        const reasons = this.reasonManager.getForFile(document.uri.toString());
        return reasons.map(reason => {
            const line = Math.min(reason.line, document.lineCount - 1);
            const range = new vscode.Range(line, 0, line, 0);
            return new vscode.CodeLens(range, {
                title: '💡 View Code Reason',
                command: 'codereason.viewReason',
                arguments: [reason.id]
            });
        });
    }
}
