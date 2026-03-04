import * as vscode from 'vscode';
import { ReasonManager } from './reasonManager';

export function registerHoverProvider(): vscode.Disposable {
    return vscode.languages.registerHoverProvider({ scheme: 'file' }, {
        provideHover(document, position) {
            const reasons = ReasonManager.parseReasons(document);
            const reason = reasons.find(r => r.range.contains(position));
            if (reason) {
                const markdown = new vscode.MarkdownString();
                markdown.appendMarkdown(`**CodeReason Explanation:**\n\n`);
                markdown.appendMarkdown(`${reason.explanation}\n\n`);
                markdown.appendMarkdown(`---\n`);
                markdown.appendMarkdown(`*Author: ${reason.author}*\n\n`);
                markdown.appendMarkdown(`*Date: ${reason.date}*`);
                return new vscode.Hover(markdown);
            }
            return null;
        }
    });
}
