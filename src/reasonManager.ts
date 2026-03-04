import * as vscode from 'vscode';
import * as os from 'os';

export interface CodeReason {
    id: string;
    author: string;
    date: string;
    explanation: string;
    line: number;
    range: vscode.Range;
}

export class ReasonManager {
    public static async getAuthor(): Promise<string> {
        return os.userInfo().username || 'Unknown Developer';
    }

    public static getCommentSyntax(languageId: string): { start: string; end: string; line: string } {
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

    public static createReasonBlock(id: string, author: string, date: string, explanation: string, languageId: string): string {
        const syntax = this.getCommentSyntax(languageId);
        return `${syntax.start}\nCodeReason\nDecisionID: ${id}\nAuthor: ${author}\nDate: ${date}\nExplanation: ${explanation}\n${syntax.end}\n`;
    }

    public static parseReasons(document: vscode.TextDocument): CodeReason[] {
        const text = document.getText();
        const reasons: CodeReason[] = [];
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

    public static async generateReport(): Promise<string> {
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
