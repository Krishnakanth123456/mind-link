"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = require("vscode");
const reasonManager_1 = require("./reasonManager");
const explorerProvider_1 = require("./explorerProvider");
const hoverProvider_1 = require("./hoverProvider");
const os = require("os");
function activate(context) {
    const reasonManager = new reasonManager_1.ReasonManager(context);
    const explorerProvider = new explorerProvider_1.CodeReasonProvider(reasonManager);
    vscode.window.registerTreeDataProvider('codereason-explorer-view', explorerProvider);
    vscode.languages.registerHoverProvider('*', new hoverProvider_1.CodeReasonHoverProvider(reasonManager));
    // Decorator for highlighting
    const decorationType = vscode.window.createTextEditorDecorationType({
        backgroundColor: 'rgba(255, 255, 0, 0.2)', // Soft decoration color
        isWholeLine: true,
        fontStyle: 'italic',
        color: 'rgba(255, 255, 255, 0.8)'
    });
    function updateDecorations(editor) {
        const text = editor.document.getText();
        const decorations = [];
        const regex = /CodeReason\s+ID:(\S+)/g;
        let match;
        while ((match = regex.exec(text)) !== null) {
            const startPos = editor.document.positionAt(match.index);
            const endPos = editor.document.positionAt(match.index + match[0].length);
            const decoration = { range: new vscode.Range(startPos, endPos) };
            decorations.push(decoration);
        }
        editor.setDecorations(decorationType, decorations);
    }
    vscode.window.onDidChangeActiveTextEditor(editor => {
        if (editor) {
            updateDecorations(editor);
        }
    }, null, context.subscriptions);
    vscode.workspace.onDidChangeTextDocument(event => {
        if (vscode.window.activeTextEditor && event.document === vscode.window.activeTextEditor.document) {
            updateDecorations(vscode.window.activeTextEditor);
        }
    }, null, context.subscriptions);
    // Command: Add Code Reason
    let addReason = vscode.commands.registerCommand('codereason.addReason', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            return;
        }
        const selection = editor.selection;
        if (selection.isEmpty) {
            vscode.window.showWarningMessage('Please select the code block you want to explain.');
            return;
        }
        const explanation = await vscode.window.showInputBox({
            prompt: 'Why was this code written?',
            placeHolder: 'Enter reasoning here...'
        });
        if (!explanation) {
            return;
        }
        const author = os.userInfo().username || 'Unknown';
        const date = new Date().toISOString().split('T')[0];
        const id = Math.random().toString(36).substring(2, 9);
        const syntax = reasonManager.getCommentSyntax(editor.document.languageId);
        const comment = `${syntax.start}
${syntax.mid}CodeReason ID:${id}
${syntax.mid}Purpose:
${syntax.mid}Author: ${author}
${syntax.mid}Date: ${date}
${syntax.mid}Explanation: ${explanation}
${syntax.end}\n`;
        await editor.edit(editBuilder => {
            editBuilder.insert(selection.start, comment);
        });
        const newReason = {
            id,
            file: vscode.workspace.asRelativePath(editor.document.fileName),
            line: selection.start.line + 1,
            reason: explanation,
            author,
            date
        };
        reasonManager.addReason(newReason);
        explorerProvider.refresh();
        updateDecorations(editor);
    });
    // Command: Refresh
    let refreshExplorer = vscode.commands.registerCommand('codereason.refreshExplorer', () => {
        explorerProvider.refresh();
    });
    // Command: Edit Reason
    let editReason = vscode.commands.registerCommand('codereason.editReason', async (item) => {
        let id;
        if (item && item.reason) {
            id = item.reason.id;
        }
        else {
            // Logic for editing when triggered from context or somewhere else without direct item
        }
        if (!id) {
            return;
        }
        const newExplanation = await vscode.window.showInputBox({
            prompt: 'Modify the explanation:',
            value: reasonManager.getAllReasons().find(r => r.id === id)?.reason || ''
        });
        if (newExplanation) {
            reasonManager.updateReason(id, newExplanation);
            explorerProvider.refresh();
            // Note: Ideally also update the comment in the file, but for simplicity we rely on refresh or manual update.
        }
    });
    // Command: Delete Reason
    let deleteReason = vscode.commands.registerCommand('codereason.deleteReason', async (item) => {
        let id;
        if (item && item.reason) {
            id = item.reason.id;
        }
        if (id) {
            reasonManager.deleteReason(id);
            explorerProvider.refresh();
        }
    });
    context.subscriptions.push(addReason, refreshExplorer, editReason, deleteReason);
}
function deactivate() { }
//# sourceMappingURL=extension.js.map