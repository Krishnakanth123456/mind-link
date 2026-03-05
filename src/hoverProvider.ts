/**
 * hoverProvider.ts
 *
 * Displays a clean informational tooltip card when the developer hovers over
 * a line that has a stored CodeReason.
 *
 * Design rules:
 *  - No warning icons, no error styling.
 *  - Uses a horizontal rule to separate the metadata from the explanation.
 *  - Rendered as a Markdown card – VS Code paints it in the theme's neutral
 *    tooltip colour, so it looks informational, not alarming.
 */

import * as vscode from 'vscode';
import { ReasonManager } from './reasonManager';
import { generateExplanationSync } from './aiSuggestion';

export function registerHoverProvider(reasonManager: ReasonManager): vscode.Disposable {
    return vscode.languages.registerHoverProvider({ scheme: 'file' }, {
        provideHover(document, position) {
            const fileUri = document.uri.toString();
            const reasons = reasonManager.getForFile(fileUri);

            // Try stored reason first; fall back to auto-generating from the
            // line text so developers always see something useful.
            const stored = reasons.find(r => r.line === position.line);

            let explanation: string;
            let author: string;
            let date: string;
            let decisionId: string;
            let isAuto = false;

            if (stored) {
                explanation = stored.explanation;
                author      = stored.author;
                date        = stored.date;
                decisionId  = stored.id;
            } else {
                // Auto-generate from the current line's text (synchronous)
                const lineText = document.lineAt(position.line).text;
                if (!lineText.trim()) { return null; }
                explanation = generateExplanationSync(lineText);
                author      = ReasonManager.getAuthor();
                date        = ReasonManager.today();
                decisionId  = '(auto)';
                isAuto      = true;
            }

            // ── Build the Markdown card ──────────────────────────────────────

            const md = new vscode.MarkdownString('', true);
            md.isTrusted = true;

            // Header – plain text, no warning/error icons
            md.appendMarkdown(`### 💡 Code Reason\n\n`);

            // Metadata table-style rows
            md.appendMarkdown(`| | |\n`);
            md.appendMarkdown(`|---|---|\n`);
            md.appendMarkdown(`| **Author** | ${escMd(author)} |\n`);
            md.appendMarkdown(`| **Decision ID** | \`${escMd(decisionId)}\` |\n`);
            md.appendMarkdown(`| **Date** | ${escMd(date)} |\n`);

            md.appendMarkdown(`\n---\n\n`);

            // Explanation body
            md.appendMarkdown(`**Explanation**\n\n`);
            md.appendMarkdown(`${escMd(explanation)}\n`);

            if (isAuto) {
                md.appendMarkdown(`\n\n*Auto-generated — run **Add Code Reason** to save a custom note.*`);
            }

            return new vscode.Hover(md);
        }
    });
}

/** Escape pipe characters and other Markdown-sensitive chars in cell values. */
function escMd(text: string): string {
    return text.replace(/\|/g, '\\|').replace(/\n/g, ' ');
}
