/**
 * codeLensProvider.ts
 *
 * Scans the active document for:
 *   1. Lines that have a stored CodeReason  → shows "💡 View Code Reason"
 *   2. Function / class definitions that have NO stored reason → shows
 *      "💡 Add Code Reason" so developers can document them in one click.
 *
 * Clicking either lens opens the codereason.viewReason command, which
 * displays the stored (or auto-generated) explanation in an info popup.
 */

import * as vscode from 'vscode';
import { ReasonManager } from './reasonManager';

/** Regex patterns that identify the start of a meaningful code block. */
const BLOCK_START_RE = /^\s*(?:export\s+)?(?:async\s+)?(?:function\s+\w+|const\s+\w+\s*=\s*(?:async\s*)?\(|class\s+\w+|def\s+\w+\s*\(|\w+\s*\([^)]*\)\s*\{)/;

export class CodeReasonCodeLensProvider implements vscode.CodeLensProvider {
    private _onDidChangeCodeLenses = new vscode.EventEmitter<void>();
    readonly onDidChangeCodeLenses = this._onDidChangeCodeLenses.event;

    constructor(private readonly reasonManager: ReasonManager) {}

    /** Call this after adding / removing / updating a reason. */
    refresh(): void {
        this._onDidChangeCodeLenses.fire();
    }

    provideCodeLenses(document: vscode.TextDocument): vscode.CodeLens[] {
        const lenses: vscode.CodeLens[] = [];
        const fileUri = document.uri.toString();
        const reasons = this.reasonManager.getForFile(fileUri);
        const coveredLines = new Set(reasons.map(r => r.line));

        // ── 1. Lens for every stored reason ────────────────────────────────────
        for (const reason of reasons) {
            const line = Math.min(reason.line, document.lineCount - 1);
            const range = new vscode.Range(line, 0, line, 0);
            lenses.push(new vscode.CodeLens(range, {
                title: '💡 View Code Reason',
                command: 'codereason.viewReason',
                arguments: [reason.id, null]   // id provided, code not needed
            }));
        }

        // ── 2. Lens for undocumented function / class definitions ───────────────
        for (let i = 0; i < document.lineCount; i++) {
            if (coveredLines.has(i)) { continue; }   // already has a stored reason

            const lineText = document.lineAt(i).text;
            if (BLOCK_START_RE.test(lineText)) {
                const range = new vscode.Range(i, 0, i, 0);
                lenses.push(new vscode.CodeLens(range, {
                    title: '💡 View Code Reason',
                    command: 'codereason.viewReason',
                    arguments: [null, lineText]   // no stored id – pass raw code
                }));
            }
        }

        return lenses;
    }
}
