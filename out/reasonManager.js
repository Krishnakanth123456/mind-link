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
exports.ReasonManager = void 0;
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
                return { start: '/*', end: '*/', line: '//' };
            case 'python':
                return { start: '"""', end: '"""', line: '#' };
            case 'html':
            case 'xml':
                return { start: '<!--', end: '-->', line: '<!-- -->' };
            case 'ruby':
                return { start: '=begin', end: '=end', line: '#' };
            default:
                return { start: '/*', end: '*/', line: '//' };
        }
    }
    static createReasonBlock(id, author, date, explanation, languageId) {
        const syntax = this.getCommentSyntax(languageId);
        return `${syntax.start}\nCodeReason\nDecisionID: ${id}\nAuthor: ${author}\nDate: ${date}\nExplanation: ${explanation}\n${syntax.end}\n`;
    }
    static parseReasons(document) {
        const text = document.getText();
        const reasons = [];
        // Match multi-line CodeReason blocks
        const regex = /\/\*\r?\nCodeReason\r?\nDecisionID: (.*?)\r?\nAuthor: (.*?)\r?\nDate: (.*?)\r?\nExplanation: ([\s\S]*?)\r?\n\*\//g;
        let match;
        while ((match = regex.exec(text)) !== null) {
            const startPos = document.positionAt(match.index);
            const endPos = document.positionAt(match.index + match[0].length);
            reasons.push({
                id: match[1],
                author: match[2],
                date: match[3],
                explanation: match[4].trim(),
                line: startPos.line,
                range: new vscode.Range(startPos, endPos)
            });
        }
        return reasons;
    }
    static async generateReport() {
        let report = '# Project CodeReason Report\n\n';
        const files = await vscode.workspace.findFiles('**/*.{js,ts,py,java,cpp,c,cs,html}', '**/node_modules/**');
        for (const file of files) {
            const document = await vscode.workspace.openTextDocument(file);
            const reasons = this.parseReasons(document);
            if (reasons.length > 0) {
                report += `## File: ${vscode.workspace.asRelativePath(file)}\n\n`;
                for (const reason of reasons) {
                    report += `### Decision ${reason.id}\n`;
                    report += `- **Author**: ${reason.author}\n`;
                    report += `- **Date**: ${reason.date}\n`;
                    report += `- **Reason**: ${reason.explanation}\n\n`;
                }
            }
        }
        return report;
    }
}
exports.ReasonManager = ReasonManager;
//# sourceMappingURL=reasonManager.js.map