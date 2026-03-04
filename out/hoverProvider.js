"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CodeReasonHoverProvider = void 0;
const vscode = require("vscode");
class CodeReasonHoverProvider {
    constructor(reasonManager) {
        this.reasonManager = reasonManager;
    }
    provideHover(document, position, token) {
        const reasons = this.reasonManager.getReasonsForFile(document.fileName);
        const line = position.line + 1;
        const reason = reasons.find(r => r.line === line);
        if (reason) {
            const markdown = new vscode.MarkdownString();
            markdown.appendMarkdown(`**CodeReason Explanation:**\n\n`);
            markdown.appendMarkdown(`${reason.reason}\n\n`);
            markdown.appendMarkdown(`---\n`);
            markdown.appendMarkdown(`*Author: ${reason.author}*\n\n`);
            markdown.appendMarkdown(`*Date: ${reason.date}*`);
            return new vscode.Hover(markdown);
        }
        return null;
    }
}
exports.CodeReasonHoverProvider = CodeReasonHoverProvider;
//# sourceMappingURL=hoverProvider.js.map