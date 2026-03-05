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
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const reasonManager_1 = require("./reasonManager");
const explorerProvider_1 = require("./explorerProvider");
const codeLensProvider_1 = require("./codeLensProvider");
const aiSuggestion_1 = require("./aiSuggestion");
const hoverProvider_1 = require("./hoverProvider");
function activate(context) {
    // Shared in-memory store
    const reasonManager = new reasonManager_1.ReasonManager();
    // Sidebar tree provider
    const explorerProvider = new explorerProvider_1.CodeReasonProvider(reasonManager);
    vscode.window.registerTreeDataProvider('codereason-sidebar', explorerProvider);
    // CodeLens provider – shows "💡 View Code Reason" above annotated lines
    const codeLensProvider = new codeLensProvider_1.CodeReasonCodeLensProvider(reasonManager);
    context.subscriptions.push(vscode.languages.registerCodeLensProvider({ scheme: 'file' }, codeLensProvider), (0, hoverProvider_1.registerHoverProvider)(reasonManager));
    // ── Command: Add Code Reason ─────────────────────────────────────────────
    const addReason = vscode.commands.registerCommand('codereason.addReason', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            return;
        }
        const selection = editor.selection;
        if (selection.isEmpty) {
            vscode.window.showWarningMessage('Please select the code block you want to explain.');
            return;
        }
        const code = editor.document.getText(selection);
        const suggestion = await (0, aiSuggestion_1.generateExplanation)(code);
        const explanation = await vscode.window.showInputBox({
            prompt: 'Edit the explanation if needed',
            value: suggestion,
            placeHolder: 'Enter reasoning here...'
        });
        if (!explanation) {
            return;
        }
        const reason = {
            id: reasonManager_1.ReasonManager.generateId(),
            author: reasonManager_1.ReasonManager.getAuthor(),
            date: reasonManager_1.ReasonManager.today(),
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
    const viewReason = vscode.commands.registerCommand('codereason.viewReason', async (reasonId, rawCode) => {
        let id;
        let author;
        let date;
        let explanation;
        let autoLabel = '';
        if (reasonId) {
            // Stored reason path
            const reason = reasonManager.getAll().find(r => r.id === reasonId);
            if (!reason) {
                vscode.window.showWarningMessage('Code Reason not found.');
                return;
            }
            id = reason.id;
            author = reason.author;
            date = reason.date;
            explanation = reason.explanation;
        }
        else {
            // Auto-generate path (no stored reason for this line)
            const code = rawCode ?? '';
            explanation = await (0, aiSuggestion_1.generateExplanation)(code);
            id = '(auto-generated)';
            author = reasonManager_1.ReasonManager.getAuthor();
            date = reasonManager_1.ReasonManager.today();
            autoLabel = '\n\nTip: Run "Add Code Reason" to save a custom explanation.';
        }
        vscode.window.showInformationMessage([
            '💡 Code Reason',
            '',
            `Decision ID : ${id}`,
            `Author      : ${author}`,
            `Date        : ${date}`,
            '',
            `Explanation : ${explanation}`,
            autoLabel,
        ].join('\n'), { modal: true });
    });
    // ── Command: Update Decision ─────────────────────────────────────────────
    const updateDecision = vscode.commands.registerCommand('codereason.updateDecision', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            return;
        }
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
        if (!updated) {
            return;
        }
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
        report += `Generated on: ${reasonManager_1.ReasonManager.today()}\n\n`;
        // Group by file
        const byFile = new Map();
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
    const showReasons = vscode.commands.registerCommand('codereason.showReasons', (line) => {
        const editor = vscode.window.activeTextEditor;
        if (editor) {
            const range = new vscode.Range(line, 0, line, 0);
            editor.selection = new vscode.Selection(line, 0, line, 0);
            editor.revealRange(range, vscode.TextEditorRevealType.InCenter);
        }
    });
    // ── Silo Detection on Save ───────────────────────────────────────────────
    context.subscriptions.push(vscode.workspace.onDidSaveTextDocument(document => {
        if (!vscode.workspace.getConfiguration('codereason').get('siloDetection')) {
            return;
        }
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
                        vscode.window.showWarningMessage(`⚠️ Potential knowledge silo at line ${funcStart + 1}. Consider documenting the reasoning for this large function.`);
                    }
                }
                funcStart = -1;
            }
        }
    }));
    context.subscriptions.push(addReason, viewReason, updateDecision, generateReport, showReasons);
}
function deactivate() { }
//# sourceMappingURL=extension.js.map