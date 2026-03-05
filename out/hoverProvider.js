"use strict";
/**
 * hoverProvider.ts
 *
 * Displays a clean informational tooltip card when the developer hovers over
 * a line that has a stored CodeReason.
 *
 * Design rules:
 *  - No warning icons, no error styling.
 *  - Uses a horizontal rule to separate the metadata from the explanation.
 *  - Rendered as a Markdown card – VS Code paints it in the theme's neutral
 *    tooltip colour, so it looks informational, not alarming.
 */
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
exports.registerHoverProvider = registerHoverProvider;
const vscode = __importStar(require("vscode"));
const reasonManager_1 = require("./reasonManager");
const aiSuggestion_1 = require("./aiSuggestion");
function registerHoverProvider(reasonManager) {
    return vscode.languages.registerHoverProvider({ scheme: 'file' }, {
        provideHover(document, position) {
            const fileUri = document.uri.toString();
            const reasons = reasonManager.getForFile(fileUri);
            // Try stored reason first; fall back to auto-generating from the
            // line text so developers always see something useful.
            const stored = reasons.find(r => r.line === position.line);
            let explanation;
            let author;
            let date;
            let decisionId;
            let isAuto = false;
            if (stored) {
                explanation = stored.explanation;
                author = stored.author;
                date = stored.date;
                decisionId = stored.id;
            }
            else {
                // Auto-generate from the current line's text (synchronous)
                const lineText = document.lineAt(position.line).text;
                if (!lineText.trim()) {
                    return null;
                }
                explanation = (0, aiSuggestion_1.generateExplanationSync)(lineText);
                author = reasonManager_1.ReasonManager.getAuthor();
                date = reasonManager_1.ReasonManager.today();
                decisionId = '(auto)';
                isAuto = true;
            }
            // ── Build the Markdown card ──────────────────────────────────────
            const md = new vscode.MarkdownString('', true);
            md.isTrusted = true;
            // Header – plain text, no warning/error icons
            md.appendMarkdown(`### 💡 Code Reason\n\n`);
            // Metadata table-style rows
            md.appendMarkdown(`| | |\n`);
            md.appendMarkdown(`|---|---|\n`);
            md.appendMarkdown(`| **Author** | ${escMd(author)} |\n`);
            md.appendMarkdown(`| **Decision ID** | \`${escMd(decisionId)}\` |\n`);
            md.appendMarkdown(`| **Date** | ${escMd(date)} |\n`);
            md.appendMarkdown(`\n---\n\n`);
            // Explanation body
            md.appendMarkdown(`**Explanation**\n\n`);
            md.appendMarkdown(`${escMd(explanation)}\n`);
            if (isAuto) {
                md.appendMarkdown(`\n\n*Auto-generated — run **Add Code Reason** to save a custom note.*`);
            }
            return new vscode.Hover(md);
        }
    });
}
/** Escape pipe characters and other Markdown-sensitive chars in cell values. */
function escMd(text) {
    return text.replace(/\|/g, '\\|').replace(/\n/g, ' ');
}
//# sourceMappingURL=hoverProvider.js.map