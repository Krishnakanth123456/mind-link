import * as vscode from 'vscode';
import { ReasonManager } from './reasonManager';

export class DecisionHistory {
    public static async updateOrAppend(document: vscode.TextDocument, selection: vscode.Selection, explanation: string) {
        const text = document.getText();
        const editor = vscode.window.activeTextEditor;
        if (!editor) return;

        // Check if there is already a CodeReason block immediately above the selection
        const lineBefore = selection.start.line > 0 ? selection.start.line - 1 : 0;
        const lineText = document.lineAt(lineBefore).text;

        const isExistingBlock = lineText.includes('*/') || lineText.includes('CodeReason');

        if (isExistingBlock) {
            // Found existing block, search for Decision History section or create it
            const historyRegex = /\/\*\r?\nCodeDecision History\r?\n-*\r?\n([\s\S]*?)\r?\n\*\//;
            const match = text.match(historyRegex);
            const date = new Date().toISOString().split('T')[0];
            const newHistoryEntry = `${date} - ${explanation}\n`;

            if (match) {
                // Append to existing history section
                const newHistory = match[0].replace('*/', `${newHistoryEntry}*/`);
                const fullText = text.replace(match[0], newHistory);
                const entireRange = new vscode.Range(document.positionAt(0), document.positionAt(text.length));
                await editor.edit(editBuilder => {
                    editBuilder.replace(entireRange, fullText);
                });
            } else {
                // Create new history section
                const historyBlock = `\n/*\nCodeDecision History\n--------------------\n${newHistoryEntry}*/\n`;
                await editor.edit(editBuilder => {
                    editBuilder.insert(new vscode.Position(lineBefore + 1, 0), historyBlock);
                });
            }
        } else {
            // Create a standard CodeReason block
            const id = Math.random().toString(36).substr(2, 9);
            const author = await ReasonManager.getAuthor();
            const date = new Date().toISOString().split('T')[0];
            const block = ReasonManager.createReasonBlock(id, author, date, explanation, document.languageId);
            
            await editor.edit(editBuilder => {
                editBuilder.insert(new vscode.Position(selection.start.line, 0), block);
            });
        }
    }
}
