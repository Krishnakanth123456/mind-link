import * as vscode from 'vscode';
import { ReasonManager } from './reasonManager';
import { DecisionHistory } from './decisionHistory';
import { CodeReasonProvider } from './explorerProvider';
import { getSuggestedExplanation } from './aiSuggestion';

export function activate(context: vscode.ExtensionContext) {
    const explorerProvider = new CodeReasonProvider();
    vscode.window.registerTreeDataProvider('codereason-sidebar', explorerProvider);

    // Command: Add Code Reason
    const addReason = vscode.commands.registerCommand('codereason.addReason', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) return;

        const selection = editor.selection;
        if (selection.isEmpty) {
            vscode.window.showWarningMessage('Please select the code block you want to explain.');
            return;
        }

        const code = editor.document.getText(selection);
        let suggestion = '';
        
        const aiEnabled = vscode.workspace.getConfiguration('codereason').get('aiEnabled', true);
        if (aiEnabled) {
            suggestion = await getSuggestedExplanation(code);
        }

        const explanation = await vscode.window.showInputBox({
            prompt: 'Why was this code written?',
            value: suggestion,
            placeHolder: 'Enter reasoning here...'
        });

        if (!explanation) return;

        await DecisionHistory.updateOrAppend(editor.document, selection, explanation);
        explorerProvider.refresh();
    });

    // Command: Update Decision (History)
    const updateDecision = vscode.commands.registerCommand('codereason.updateDecision', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) return;

        const explanation = await vscode.window.showInputBox({
            prompt: 'Update the reasoning/decision history:',
            placeHolder: 'e.g., Retry count reduced to improve performance'
        });

        if (!explanation) return;

        await DecisionHistory.updateOrAppend(editor.document, editor.selection, explanation);
        explorerProvider.refresh();
    });

    // Command: Generate Report
    const generateReport = vscode.commands.registerCommand('codereason.generateReport', async () => {
        const report = await ReasonManager.generateReport();
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (workspaceFolders) {
            const reportUri = vscode.Uri.joinPath(workspaceFolders[0].uri, 'codereason-report.md');
            await vscode.workspace.fs.writeFile(reportUri, Buffer.from(report, 'utf8'));
            const doc = await vscode.workspace.openTextDocument(reportUri);
            await vscode.window.showTextDocument(doc);
            vscode.window.showInformationMessage('CodeReason Report generated successfully.');
        } else {
            vscode.window.showErrorMessage('Please open a workspace to generate a report.');
        }
    });

    // Command: Show All Code Reasons (internal navigation)
    const showReasons = vscode.commands.registerCommand('codereason.showReasons', (line: number) => {
        const editor = vscode.window.activeTextEditor;
        if (editor) {
            const range = new vscode.Range(line, 0, line, 0);
            editor.selection = new vscode.Selection(line, 0, line, 0);
            editor.revealRange(range, vscode.TextEditorRevealType.InCenter);
        }
    });

    // Hover Provider
    const hoverProvider = vscode.languages.registerHoverProvider({ scheme: 'file' }, {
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

    // Silo Detection & Change Alert
    vscode.workspace.onDidSaveTextDocument(document => {
        if (vscode.workspace.getConfiguration('codereason').get('siloDetection')) {
            const text = document.getText();
            const lines = text.split('\n');
            let inFunction = false;
            let funcStart = 0;

            for (let i = 0; i < lines.length; i++) {
                const line = lines[i].trim();
                // Simple regex for function detection
                if (line.match(/(function|const|let|async|class)\s+\w+/) && line.includes('{')) {
                    inFunction = true;
                    funcStart = i;
                }
                if (inFunction && line.includes('}')) {
                    const funcLength = i - funcStart;
                    if (funcLength > 20) {
                        const funcText = lines.slice(Math.max(0, funcStart - 5), i + 1).join('\n');
                        if (!funcText.includes('CodeReason')) {
                            vscode.window.showWarningMessage(`Potential knowledge silo detected at line ${funcStart + 1}. Consider documenting the reasoning for this large function.`);
                        }
                    }
                    inFunction = false;
                }
            }
        }
    });

    // Code Change Alert
    vscode.workspace.onDidChangeTextDocument(event => {
        const editor = vscode.window.activeTextEditor;
        if (editor && event.document === editor.document) {
            const reasons = ReasonManager.parseReasons(event.document);
            for (const change of event.contentChanges) {
                const affectedReason = reasons.find(r => r.range.intersection(change.range));
                if (affectedReason) {
                    vscode.window.showInformationMessage(`This code contains documented reasoning (ID: ${affectedReason.id}). Please update the explanation if the logic has changed.`, 'Update Now').then(selection => {
                        if (selection === 'Update Now') {
                            vscode.commands.executeCommand('codereason.updateDecision');
                        }
                    });
                }
            }
        }
    });

    context.subscriptions.push(addReason, updateDecision, generateReport, showReasons, hoverProvider);
}

export function deactivate() {}
