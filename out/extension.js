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
const codeLensProvider_1 = require("./codeLensProvider");
const hoverProvider_1 = require("./hoverProvider");
// ── Explorer sidebar (best-effort – skip if removed) ─────────────────────────
let explorerProvider;
try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { CodeReasonProvider } = require('./explorerProvider');
    explorerProvider = new CodeReasonProvider();
    vscode.window.registerTreeDataProvider('codereason-sidebar', explorerProvider);
}
catch {
    // explorerProvider not available – continue without it
}
// ── Helpers ───────────────────────────────────────────────────────────────────
function refreshAll(lensProvider) {
    lensProvider.refresh();
    explorerProvider?.refresh();
}
// ── Activate ──────────────────────────────────────────────────────────────────
function activate(context) {
    const lensProvider = new codeLensProvider_1.CodeReasonCodeLensProvider();
    context.subscriptions.push(vscode.languages.registerCodeLensProvider({ scheme: 'file' }, lensProvider), (0, hoverProvider_1.registerHoverProvider)());
    // Refresh lenses whenever the active document changes or is edited
    context.subscriptions.push(vscode.window.onDidChangeActiveTextEditor(() => lensProvider.refresh()), vscode.workspace.onDidChangeTextDocument(() => lensProvider.refresh()));
    // ── 1. Add Code Reason ────────────────────────────────────────────────────
    context.subscriptions.push(vscode.commands.registerCommand('codereason.addReason', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            return;
        }
        const insertLine = editor.selection.start.line;
        // Prevent duplicate blocks on the same code line
        const existing = (0, reasonManager_1.parseReasons)(editor.document);
        if ((0, reasonManager_1.findReasonAtLine)(existing, insertLine)) {
            vscode.window.showWarningMessage('A Code Reason already exists here. Use "Remove Code Reason" first to replace it.');
            return;
        }
        // Collect author
        const defaultAuthor = (0, reasonManager_1.getSystemAuthor)();
        const author = await vscode.window.showInputBox({
            prompt: 'Enter Author Name',
            value: defaultAuthor,
            placeHolder: 'e.g. Jane Smith',
        });
        if (author === undefined) {
            return;
        } // cancelled
        // Collect explanation
        const explanation = await vscode.window.showInputBox({
            prompt: 'Enter Code Reason Explanation',
            placeHolder: 'e.g. This function retries API calls on network failure.',
        });
        if (!explanation) {
            return;
        } // cancelled or empty
        const ok = await (0, reasonManager_1.insertReasonBlock)(editor, insertLine, author.trim() || defaultAuthor, explanation.trim());
        if (ok) {
            refreshAll(lensProvider);
            vscode.window.showInformationMessage('✅ Code Reason added.');
        }
    }));
    // ── 2. View Code Reason (also triggered by CodeLens click) ───────────────
    context.subscriptions.push(vscode.commands.registerCommand('codereason.viewReason', async (codeLine) => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            return;
        }
        const targetLine = codeLine ?? editor.selection.start.line;
        const reasons = (0, reasonManager_1.parseReasons)(editor.document);
        const reason = (0, reasonManager_1.findReasonAtLine)(reasons, targetLine);
        if (!reason) {
            vscode.window.showWarningMessage('No Code Reason found on this line.');
            return;
        }
        const detail = [
            '💡 Code Reason',
            '',
            `Author:      ${reason.author}`,
            `Date:        ${reason.date}`,
            '',
            `Explanation: ${reason.explanation}`,
        ].join('\n');
        const pick = await vscode.window.showInformationMessage(detail, { modal: true }, '🔊 Speak Explanation');
        if (pick === '🔊 Speak Explanation') {
            // Trigger the speak command (handled below)
            vscode.commands.executeCommand('codereason.speakReason', reason.explanation);
        }
    }));
    // ── 3. Remove Code Reason ─────────────────────────────────────────────────
    context.subscriptions.push(vscode.commands.registerCommand('codereason.removeReason', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            return;
        }
        const targetLine = editor.selection.start.line;
        const reasons = (0, reasonManager_1.parseReasons)(editor.document);
        const reason = (0, reasonManager_1.findReasonAtLine)(reasons, targetLine);
        if (!reason) {
            vscode.window.showWarningMessage('No Code Reason found on the selected line.');
            return;
        }
        const confirm = await vscode.window.showWarningMessage(`Remove the Code Reason by "${reason.author}"?`, { modal: true }, 'Remove');
        if (confirm !== 'Remove') {
            return;
        }
        const ok = await (0, reasonManager_1.deleteReasonBlock)(editor, reason);
        if (ok) {
            refreshAll(lensProvider);
            vscode.window.showInformationMessage('🗑 Code Reason removed.');
        }
    }));
    // ── 4. Speak Code Reason ──────────────────────────────────────────────────
    // VS Code extensions run in Node.js, not a browser context, so the Web
    // Speech API is unavailable directly.  We use VS Code's built-in terminal
    // to call a cross-platform TTS command as a safe fallback, or open a tiny
    // webview that calls speechSynthesis in a browser context.
    context.subscriptions.push(vscode.commands.registerCommand('codereason.speakReason', async (explanationArg) => {
        const editor = vscode.window.activeTextEditor;
        let text = explanationArg;
        if (!text) {
            // Called from the command palette – find reason at cursor
            if (!editor) {
                vscode.window.showWarningMessage('Open a file and place the cursor on a Code Reason line first.');
                return;
            }
            const targetLine = editor.selection.start.line;
            const reasons = (0, reasonManager_1.parseReasons)(editor.document);
            const reason = (0, reasonManager_1.findReasonAtLine)(reasons, targetLine);
            if (!reason) {
                vscode.window.showWarningMessage('No Code Reason found on the selected line.');
                return;
            }
            text = reason.explanation;
        }
        // Use a webview panel to run speechSynthesis in a browser context
        const panel = vscode.window.createWebviewPanel('codeReasonSpeak', '🔊 Speaking…', vscode.ViewColumn.Beside, { enableScripts: true });
        const safeText = text.replace(/'/g, "\\'");
        panel.webview.html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>Speak</title></head>
<body style="font-family:sans-serif;padding:24px;background:#1e1e1e;color:#d4d4d4;">
  <h3 style="color:#9cdcfe;">🔊 Code Reason</h3>
  <p style="font-size:14px;line-height:1.6;">${escapeHtml(text)}</p>
  <p style="margin-top:16px;font-size:12px;color:#6a9955;">Speaking aloud…</p>
  <script>
    const msg = new SpeechSynthesisUtterance('${safeText}');
    msg.rate  = 0.9;
    msg.pitch = 1;
    window.speechSynthesis.speak(msg);
    msg.onend = () => {
      document.querySelector('p:last-of-type').textContent = '✅ Done speaking.';
    };
  </script>
</body>
</html>`;
    }));
    // ── Keep a stale-lens guard: re-parse on document open ───────────────────
    context.subscriptions.push(vscode.workspace.onDidOpenTextDocument(() => lensProvider.refresh()));
}
function deactivate() { }
// ── HTML escape helper (for webview content) ──────────────────────────────────
function escapeHtml(s) {
    return s
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}
//# sourceMappingURL=extension.js.map