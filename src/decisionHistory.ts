import * as vscode from 'vscode';
import { ReasonManager } from './reasonManager';

export class DecisionHistory {
    public static async updateOrAppend(document: vscode.TextDocument, selection: vscode.Selection, explanation: string) {
        const text = document.getText();
        const editor = vscode.window.activeTextEditor;
        if (!editor) return;

        // Check if there is already a CodeReason block immediately above the selection
        const lineBefore = selection.start.line > 0 ? selection.start.line - 1 : 0;
        const lineTextBefore = document.lineAt(lineBefore).text;

        const reasons = ReasonManager.parseReasons(document);
        // Find if any existing reason range encompasses or is immediately above the selection
        const existingReason = reasons.find(r => 
            r.range.contains(selection.start) || 
            (r.range.end.line === lineBefore && (lineTextBefore.includes('*/') || lineTextBefore.includes('###') || lineTextBefore.includes('-->')))
        );

        if (existingReason) {
            // Found existing block, we'll append to history instead of overwriting
            const date = new Date().toISOString().split('T')[0];
            const newHistoryEntry = `${date} - ${explanation}\n`;
            
            // Check if there's a Decision History block already
            const historyRegex = /(?:\/\*|###|<!--)\s*CodeDecision History\s*-*\s*([\s\S]*?)\s*(?:\*\/|###|-->)/;
            const match = text.match(historyRegex);

            if (match) {
                // Append to existing history
                const syntax = ReasonManager.getCommentSyntax(document.languageId);
                const currentHistory = match[0];
                const newHistory = currentHistory.replace(syntax.end, `${newHistoryEntry}${syntax.end}`);
                
                await editor.edit(editBuilder => {
                    const startPos = document.positionAt(match.index!);
                    const endPos = document.positionAt(match.index! + match[0].length);
                    editBuilder.replace(new vscode.Range(startPos, endPos), newHistory);
                });
            } else {
                // Create new history section below the existing CodeReason block
                const syntax = ReasonManager.getCommentSyntax(document.languageId);
                const historyBlock = `\n${syntax.start}\nCodeDecision History\n--------------------\n${newHistoryEntry}${syntax.end}\n`;
                
                await editor.edit(editBuilder => {
                    editBuilder.insert(existingReason.range.end, historyBlock);
                });
            }
        } else {
            // Create a standard CodeReason block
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
