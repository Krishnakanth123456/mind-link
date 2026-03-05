"use strict";
/**
 * codeLensProvider.ts
 *
 * Scans the active document for:
 *   1. Lines that have a stored CodeReason  → shows "💡 View Code Reason"
 *   2. Function / class definitions that have NO stored reason → shows
 *      "💡 Add Code Reason" so developers can document them in one click.
 *
 * Clicking either lens opens the codereason.viewReason command, which
 * displays the stored (or auto-generated) explanation in an info popup.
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
exports.CodeReasonCodeLensProvider = void 0;
const vscode = __importStar(require("vscode"));
/** Regex patterns that identify the start of a meaningful code block. */
const BLOCK_START_RE = /^\s*(?:export\s+)?(?:async\s+)?(?:function\s+\w+|const\s+\w+\s*=\s*(?:async\s*)?\(|class\s+\w+|def\s+\w+\s*\(|\w+\s*\([^)]*\)\s*\{)/;
class CodeReasonCodeLensProvider {
    constructor(reasonManager) {
        this.reasonManager = reasonManager;
        this._onDidChangeCodeLenses = new vscode.EventEmitter();
        this.onDidChangeCodeLenses = this._onDidChangeCodeLenses.event;
    }
    /** Call this after adding / removing / updating a reason. */
    refresh() {
        this._onDidChangeCodeLenses.fire();
    }
    provideCodeLenses(document) {
        const lenses = [];
        const fileUri = document.uri.toString();
        const reasons = this.reasonManager.getForFile(fileUri);
        const coveredLines = new Set(reasons.map(r => r.line));
        // ── 1. Lens for every stored reason ────────────────────────────────────
        for (const reason of reasons) {
            const line = Math.min(reason.line, document.lineCount - 1);
            const range = new vscode.Range(line, 0, line, 0);
            lenses.push(new vscode.CodeLens(range, {
                title: '💡 View Code Reason',
                command: 'codereason.viewReason',
                arguments: [reason.id, null] // id provided, code not needed
            }));
        }
        // ── 2. Lens for undocumented function / class definitions ───────────────
        for (let i = 0; i < document.lineCount; i++) {
            if (coveredLines.has(i)) {
                continue;
            } // already has a stored reason
            const lineText = document.lineAt(i).text;
            if (BLOCK_START_RE.test(lineText)) {
                const range = new vscode.Range(i, 0, i, 0);
                lenses.push(new vscode.CodeLens(range, {
                    title: '💡 View Code Reason',
                    command: 'codereason.viewReason',
                    arguments: [null, lineText] // no stored id – pass raw code
                }));
            }
        }
        return lenses;
    }
}
exports.CodeReasonCodeLensProvider = CodeReasonCodeLensProvider;
//# sourceMappingURL=codeLensProvider.js.map