"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.DecisionHistory = exports.ReasonManager = void 0;
const vscode = __importStar(require("vscode"));
const os = __importStar(require("os"));
class ReasonManager {
    static async getAuthor() {
        return os.userInfo().username || 'Unknown Developer';
    }
    static getCommentSyntax(languageId) {
        switch (languageId) {
            case 'javascript':
            case 'typescript':
            case 'javascriptreact':
            case 'typescriptreact':
            case 'java':
            case 'c':
            case 'cpp':
            case 'csharp':
            case 'go':
            case 'rust':
                return { start: '/*', end: '*/', line: '//' };
            case 'python':
            case 'ruby':
            case 'perl':
            case 'shellscript':
                return { start: '###', end: '###', line: '#' };
            case 'html':
            case 'xml':
            case 'markdown':
                return { start: '<!--', end: '-->', line: '<!-- -->' };
            case 'php':
                return { start: '/*', end: '*/', line: '#' };
            default:
                return { start: '/*', end: '*/', line: '//' };
        }
    }
    static createReasonBlock(id, author, date, explanation, languageId) {
        const syntax = this.getCommentSyntax(languageId);
        // Using requested format: syntax-aware with blank lines
        return `${syntax.start}\n\nCodeReason\nDecisionID: ${id}\nAuthor: ${author}\nDate: ${date}\nExplanation: ${explanation}\n\n${syntax.end}\n`;
    }
    static parseReasons(document) {
        const text = document.getText();
        const reasons = [];
        // Multi-language parsing - looks for CodeReason markers
        const regex = /(?:\/\*|###|<!--)\s*CodeReason\s*DecisionID:\s*(.*?)\s*Author:\s*(.*?)\s*Date:\s*(.*?)\s*Explanation:\s*([\s\S]*?)\s*(?:\*\/|###|-->)/g;
        let match;
        while ((match = regex.exec(text)) !== null) {
            const startPos = document.positionAt(match.index);
            const endPos = document.positionAt(match.index + match[0].length);
            reasons.push({
                id: match[1].trim(),
                author: match[2].trim(),
                date: match[3].trim(),
                explanation: match[4].trim(),
                line: startPos.line,
                range: new vscode.Range(startPos, endPos)
            });
        }
        return reasons;
    }
    static async generateReport() {
        let report = '# Project CodeReason Report\n\n';
        report += `Generated on: ${new Date().toLocaleDateString()}\n\n`;
        const files = await vscode.workspace.findFiles('**/*.{js,ts,py,java,cpp,c,cs,go,rs,html,php}', '**/node_modules/**');
        for (const file of files) {
            try {
                const document = await vscode.workspace.openTextDocument(file);
                const reasons = this.parseReasons(document);
                if (reasons.length > 0) {
                    report += `## File: ${vscode.workspace.asRelativePath(file)}\n\n`;
                    for (const reason of reasons) {
                        report += `### Decision ${reason.id}\n`;
                        report += `- **Author**: ${reason.author}\n`;
                        report += `- **Date**: ${reason.date}\n`;
                        report += `- **Explanation**: ${reason.explanation}\n\n`;
                    }
                }
            }
            catch (err) {
                console.error(`Failed to parse file ${file.fsPath}:`, err);
            }
        }
        return report;
    }
}
exports.ReasonManager = ReasonManager;
class DecisionHistory {
    static async updateOrAppend(document, selection, explanation) {
        const text = document.getText();
        const editor = vscode.window.activeTextEditor;
        if (!editor)
            return;
        const lineBefore = selection.start.line > 0 ? selection.start.line - 1 : 0;
        const lineTextBefore = document.lineAt(lineBefore).text;
        const reasons = ReasonManager.parseReasons(document);
        const existingReason = reasons.find(r => r.range.contains(selection.start) ||
            (r.range.end.line === lineBefore && (lineTextBefore.includes('*/') || lineTextBefore.includes('###') || lineTextBefore.includes('-->'))));
        if (existingReason) {
            const date = new Date().toISOString().split('T')[0];
            const newHistoryEntry = `${date} - ${explanation}\n`;
            const historyRegex = /(?:\/\*|###|<!--)\s*CodeDecision History\s*-*\s*([\s\S]*?)\s*(?:\*\/|###|-->)/;
            const match = text.match(historyRegex);
            if (match) {
                const syntax = ReasonManager.getCommentSyntax(document.languageId);
                const currentHistory = match[0];
                const newHistory = currentHistory.replace(syntax.end, `${newHistoryEntry}${syntax.end}`);
                await editor.edit(editBuilder => {
                    const startPos = document.positionAt(match.index);
                    const endPos = document.positionAt(match.index + match[0].length);
                    editBuilder.replace(new vscode.Range(startPos, endPos), newHistory);
                });
            }
            else {
                const syntax = ReasonManager.getCommentSyntax(document.languageId);
                const historyBlock = `\n${syntax.start}\nCodeDecision History\n--------------------\n${newHistoryEntry}${syntax.end}\n`;
                await editor.edit(editBuilder => {
                    editBuilder.insert(existingReason.range.end, historyBlock);
                });
            }
        }
        else {
            const id = Math.random().toString(36).substr(2, 9).toUpperCase();
            const author = await ReasonManager.getAuthor();
            const date = new Date().toISOString().split('T')[0];
            const block = ReasonManager.createReasonBlock(id, author, date, explanation, document.languageId);
            await editor.edit(editBuilder => {
                editBuilder.insert(new vscode.Position(selection.start.line, 0), block);
            });
        }
    }
}
exports.DecisionHistory = DecisionHistory;
//# sourceMappingURL=reasonManager.js.map