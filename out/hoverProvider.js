"use strict";
/**
 * hoverProvider.ts
 *
 * Shows a clean informational Markdown tooltip when the developer hovers over
 * a line that has a CodeReason comment block.
 *
 * Design rules:
 *  - No warning or error icons.
 *  - Uses a Markdown table for metadata (neutral tooltip colours).
 *  - Only activates when a stored CodeReason exists – no auto-generation.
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
function registerHoverProvider() {
    return vscode.languages.registerHoverProvider({ scheme: 'file' }, {
        provideHover(document, position) {
            const reasons = (0, reasonManager_1.parseReasons)(document);
            const reason = (0, reasonManager_1.findReasonAtLine)(reasons, position.line);
            if (!reason) {
                return null;
            }
            const md = new vscode.MarkdownString('', true);
            md.isTrusted = true;
            md.supportHtml = false;
            md.appendMarkdown(`### 💡 Code Reason\n\n`);
            // Metadata rows
            md.appendMarkdown(`| | |\n`);
            md.appendMarkdown(`|---|---|\n`);
            md.appendMarkdown(`| **Author** | ${esc(reason.author)} |\n`);
            md.appendMarkdown(`| **Date** | ${esc(reason.date)} |\n`);
            md.appendMarkdown(`\n---\n\n`);
            md.appendMarkdown(`**Explanation**\n\n`);
            md.appendMarkdown(`${esc(reason.explanation)}\n`);
            return new vscode.Hover(md);
        }
    });
}
/** Escape Markdown table pipe characters and newlines in field values. */
function esc(text) {
    return text.replace(/\|/g, '\\|').replace(/\n/g, ' ');
}
//# sourceMappingURL=hoverProvider.js.map