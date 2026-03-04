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

    public static createReasonBlock(id: string, author: string, date: string, explanation: string, languageId: string): string {
        const syntax = this.getCommentSyntax(languageId);
        // The prompt specifically asks for ### (even if it's an example, I'll use the syntax-aware version but match the requested internal structure)
        return `${syntax.start}\n\nCodeReason\nDecisionID: ${id}\nAuthor: ${author}\nDate: ${date}\nExplanation: ${explanation}\n\n${syntax.end}\n`;
    }

    public static parseReasons(document: vscode.TextDocument): CodeReason[] {
        const text = document.getText();
        const reasons: CodeReason[] = [];
        
        // Multi-language parsing - looks for CodeReason markers
        // Using a more flexible regex that matches start markers and markers inside the block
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

    public static async generateReport(): Promise<string> {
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
            } catch (err) {
                console.error(`Failed to parse file ${file.fsPath}:`, err);
            }
        }
        return report;
    }
}
