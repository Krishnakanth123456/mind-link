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
        // Using requested format: syntax-aware with blank lines
        return `${syntax.start}\n\nCodeReason\nDecisionID: ${id}\nAuthor: ${author}\nDate: ${date}\nExplanation: ${explanation}\n\n${syntax.end}\n`;
    }

    public static parseReasons(document: vscode.TextDocument): CodeReason[] {
        const text = document.getText();
        const reasons: CodeReason[] = [];
        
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

export class DecisionHistory {
    public static async updateOrAppend(document: vscode.TextDocument, selection: vscode.Selection, explanation: string) {
        const text = document.getText();
        const editor = vscode.window.activeTextEditor;
        if (!editor) return;

        const lineBefore = selection.start.line > 0 ? selection.start.line - 1 : 0;
        const lineTextBefore = document.lineAt(lineBefore).text;

        const reasons = ReasonManager.parseReasons(document);
        const existingReason = reasons.find(r => 
            r.range.contains(selection.start) || 
            (r.range.end.line === lineBefore && (lineTextBefore.includes('*/') || lineTextBefore.includes('###') || lineTextBefore.includes('-->')))
        );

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
                    const startPos = document.positionAt(match.index!);
                    const endPos = document.positionAt(match.index! + match[0].length);
                    editBuilder.replace(new vscode.Range(startPos, endPos), newHistory);
                });
            } else {
                const syntax = ReasonManager.getCommentSyntax(document.languageId);
                const historyBlock = `\n${syntax.start}\nCodeDecision History\n--------------------\n${newHistoryEntry}${syntax.end}\n`;
                
                await editor.edit(editBuilder => {
                    editBuilder.insert(existingReason.range.end, historyBlock);
                });
            }
        } else {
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
