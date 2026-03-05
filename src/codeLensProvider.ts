/**
 * codeLensProvider.ts
 *
 * Shows "💡 View Code Reason" ONLY on lines that already have a CodeReason
 * comment block directly above them.  No automatic / speculative lenses.
 */

import * as vscode from 'vscode';
import { parseReasons } from './reasonManager';

export class CodeReasonCodeLensProvider implements vscode.CodeLensProvider {
    private _onDidChangeCodeLenses = new vscode.EventEmitter<void>();
    readonly onDidChangeCodeLenses = this._onDidChangeCodeLenses.event;

    refresh(): void {
        this._onDidChangeCodeLenses.fire();
    }

    provideCodeLenses(document: vscode.TextDocument): vscode.CodeLens[] {
        const reasons = parseReasons(document);

        return reasons.map(reason => {
            // Show the lens on the first line of the actual code (the line
            // immediately after the closing */ of the block).
            const codeLine = Math.min(reason.codeLine, document.lineCount - 1);
            const range    = new vscode.Range(codeLine, 0, codeLine, 0);

            return new vscode.CodeLens(range, {
                title:     '💡 View Code Reason',
                command:   'codereason.viewReason',
                arguments: [codeLine],
            });
        });
    }
}
