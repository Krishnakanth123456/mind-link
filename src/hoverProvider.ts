import * as vscode from 'vscode';
import { ReasonManager } from './reasonManager';

export function registerHoverProvider(reasonManager: ReasonManager): vscode.Disposable {
    return vscode.languages.registerHoverProvider({ scheme: 'file' }, {
        provideHover(document, position) {
            const reasons = reasonManager.getForFile(document.uri.toString());
            const reason = reasons.find(r => r.line === position.line);
            if (!reason) { return null; }

            const md = new vscode.MarkdownString();
            md.appendMarkdown(`**💡 CodeReason**\n\n`);
            md.appendMarkdown(`${reason.explanation}\n\n`);
            md.appendMarkdown(`---\n`);
            md.appendMarkdown(`*Author: ${reason.author} | Date: ${reason.date}*`);
            return new vscode.Hover(md);
        }
    });
}
