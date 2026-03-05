/**
 * hoverProvider.ts
 *
 * Shows a clean informational Markdown tooltip when the developer hovers over
 * a line that has a CodeReason comment block.
 *
 * Design rules:
 *  - No warning or error icons.
 *  - Uses a Markdown table for metadata (neutral tooltip colours).
 *  - Only activates when a stored CodeReason exists – no auto-generation.
 */

import * as vscode from 'vscode';
import { parseReasons, findReasonAtLine } from './reasonManager';

export function registerHoverProvider(): vscode.Disposable {
    return vscode.languages.registerHoverProvider({ scheme: 'file' }, {
        provideHover(document: vscode.TextDocument, position: vscode.Position) {
            const reasons = parseReasons(document);
            const reason  = findReasonAtLine(reasons, position.line);

            if (!reason) { return null; }

            const md = new vscode.MarkdownString('', true);
            md.isTrusted = true;
            md.supportHtml = false;

            md.appendMarkdown(`### 💡 Code Reason\n\n`);

            // Metadata rows
            md.appendMarkdown(`| | |\n`);
            md.appendMarkdown(`|---|---|\n`);
            md.appendMarkdown(`| **Author** | ${esc(reason.author)} |\n`);
            md.appendMarkdown(`| **Date** | ${esc(reason.date)} |\n`);

            md.appendMarkdown(`\n---\n\n`);

            md.appendMarkdown(`**Explanation**\n\n`);
            md.appendMarkdown(`${esc(reason.explanation)}\n`);

            return new vscode.Hover(md);
        }
    });
}

/** Escape Markdown table pipe characters and newlines in field values. */
function esc(text: string): string {
    return text.replace(/\|/g, '\\|').replace(/\n/g, ' ');
}
