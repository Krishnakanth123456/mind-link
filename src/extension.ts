import * as vscode from 'vscode';
import { ReasonManager } from './reasonManager';
import { CodeReasonProvider } from './explorerProvider';
import { CodeReasonCodeLensProvider } from './codeLensProvider';
import { generateExplanation, generateExplanationSync } from './aiSuggestion';
import { registerHoverProvider } from './hoverProvider';

export function activate(context: vscode.ExtensionContext) {
    // Shared in-memory store
    const reasonManager = new ReasonManager();

    // Sidebar tree provider
    const explorerProvider = new CodeReasonProvider(reasonManager);
    vscode.window.registerTreeDataProvider('codereason-sidebar', explorerProvider);

    // CodeLens provider – shows "💡 View Code Reason" above annotated lines
    const codeLensProvider = new CodeReasonCodeLensProvider(reasonManager);
    context.subscriptions.push(
        vscode.languages.registerCodeLensProvider({ scheme: 'file' }, codeLensProvider),
        registerHoverProvider(reasonManager)
    );

    // ── Command: Add Code Reason ─────────────────────────────────────────────
    const addReason = vscode.commands.registerCommand('codereason.addReason', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) { return; }

        const selection = editor.selection;
        if (selection.isEmpty) {
            vscode.window.showWarningMessage('Please select the code block you want to explain.');
            return;
        }

        const code = editor.document.getText(selection);
        const suggestion = await generateExplanation(code);

        const explanation = await vscode.window.showInputBox({
            prompt: 'Edit the explanation if needed',
            value: suggestion,
            placeHolder: 'Enter reasoning here...'
        });
        if (!explanation) { return; }

        const reason = {
            id: ReasonManager.generateId(),
            author: ReasonManager.getAuthor(),
            date: ReasonManager.today(),
            explanation,
            line: selection.start.line,
            fileUri: editor.document.uri.toString()
        };

        reasonManager.add(reason);
        codeLensProvider.refresh();
        explorerProvider.refresh();

        vscode.window.showInformationMessage(`✅ Code Reason saved (ID: ${reason.id})`);
    });

    // ── Command: View Reason (triggered by CodeLens click) ───────────────────
    // Arguments: (reasonId: string | null, rawCode: string | null)
    //   - reasonId provided  → show the stored CodeReason
    //   - rawCode provided   → auto-generate an explanation on the fly
    const viewReason = vscode.commands.registerCommand(
        'codereason.viewReason',
        async (reasonId: string | null, rawCode: string | null) => {
            let id: string;
            let author: string;
            let date: string;
            let explanation: string;
            let autoLabel = '';

            if (reasonId) {
                // Stored reason path
                const reason = reasonManager.getAll().find(r => r.id === reasonId);
                if (!reason) {
                    vscode.window.showWarningMessage('Code Reason not found.');
                    return;
                }
                id          = reason.id;
                author      = reason.author;
                date        = reason.date;
                explanation = reason.explanation;
            } else {
                // Auto-generate path (no stored reason for this line)
                const code = rawCode ?? '';
                explanation = await generateExplanation(code);
                id          = '(auto-generated)';
                author      = ReasonManager.getAuthor();
                date        = ReasonManager.today();
                autoLabel   = '\n\nTip: Run "Add Code Reason" to save a custom explanation.';
            }

            vscode.window.showInformationMessage(
                [
                    '💡 Code Reason',
                    '',
                    `Decision ID : ${id}`,
                    `Author      : ${author}`,
                    `Date        : ${date}`,
                    '',
                    `Explanation : ${explanation}`,
                    autoLabel,
                ].join('\n'),
                { modal: true }
            );
        }
    );

    // ── Command: Update Decision ─────────────────────────────────────────────
    const updateDecision = vscode.commands.registerCommand('codereason.updateDecision', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) { return; }

        const line = editor.selection.start.line;
        const fileUri = editor.document.uri.toString();
        const reasons = reasonManager.getForFile(fileUri);
        const existing = reasons.find(r => r.line === line);

        if (!existing) {
            vscode.window.showWarningMessage('No Code Reason found on the current line.');
            return;
        }

        const updated = await vscode.window.showInputBox({
            prompt: 'Update the reasoning:',
            value: existing.explanation
        });
        if (!updated) { return; }

        reasonManager.update(existing.id, updated);
        codeLensProvider.refresh();
        explorerProvider.refresh();
        vscode.window.showInformationMessage('✅ Code Reason updated.');
    });

    // ── Command: Generate Report ─────────────────────────────────────────────
    const generateReport = vscode.commands.registerCommand('codereason.generateReport', async () => {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders) {
            vscode.window.showErrorMessage('Please open a workspace to generate a report.');
            return;
        }

        const all = reasonManager.getAll();
        if (all.length === 0) {
            vscode.window.showInformationMessage('No Code Reasons recorded yet.');
            return;
        }

        let report = '# Project CodeReason Report\n\n';
        report += `Generated on: ${ReasonManager.today()}\n\n`;

        // Group by file
        const byFile = new Map<string, typeof all>();
        for (const r of all) {
            const list = byFile.get(r.fileUri) ?? [];
            list.push(r);
            byFile.set(r.fileUri, list);
        }

        for (const [uri, reasons] of byFile.entries()) {
            const rel = vscode.workspace.asRelativePath(vscode.Uri.parse(uri));
            report += `## File: ${rel}\n\n`;
            for (const r of reasons) {
                report += `### Decision ${r.id} (Line ${r.line + 1})\n`;
                report += `- **Author**: ${r.author}\n`;
                report += `- **Date**: ${r.date}\n`;
                report += `- **Explanation**: ${r.explanation}\n\n`;
            }
        }

        const reportUri = vscode.Uri.joinPath(workspaceFolders[0].uri, 'codereason-report.md');
        await vscode.workspace.fs.writeFile(reportUri, Buffer.from(report, 'utf8'));
        const doc = await vscode.workspace.openTextDocument(reportUri);
        await vscode.window.showTextDocument(doc);
        vscode.window.showInformationMessage('📊 CodeReason Report generated successfully.');
    });

    // ── Command: Show Reasons (navigation from Explorer) ────────────────────
    const showReasons = vscode.commands.registerCommand('codereason.showReasons', (line: number) => {
        const editor = vscode.window.activeTextEditor;
        if (editor) {
            const range = new vscode.Range(line, 0, line, 0);
            editor.selection = new vscode.Selection(line, 0, line, 0);
            editor.revealRange(range, vscode.TextEditorRevealType.InCenter);
        }
    });

    // ── Silo Detection on Save ───────────────────────────────────────────────
    context.subscriptions.push(
        vscode.workspace.onDidSaveTextDocument(document => {
            if (!vscode.workspace.getConfiguration('codereason').get('siloDetection')) { return; }

            const lines = document.getText().split('\n');
            let funcStart = -1;

            for (let i = 0; i < lines.length; i++) {
                const line = lines[i].trim();
                if (funcStart === -1 && line.match(/(function|const|let|async|class)\s+\w+/) && line.includes('{')) {
                    funcStart = i;
                }
                if (funcStart !== -1 && line.includes('}')) {
                    const length = i - funcStart;
                    if (length > 20) {
                        const fileUri = document.uri.toString();
                        const reasons = reasonManager.getForFile(fileUri);
                        const covered = reasons.some(r => r.line >= funcStart && r.line <= i);
                        if (!covered) {
                            vscode.window.showWarningMessage(
                                `⚠️ Potential knowledge silo at line ${funcStart + 1}. Consider documenting the reasoning for this large function.`
                            );
                        }
                    }
                    funcStart = -1;
                }
            }
        })
    );

    context.subscriptions.push(addReason, viewReason, updateDecision, generateReport, showReasons);
}

export function deactivate() {}
