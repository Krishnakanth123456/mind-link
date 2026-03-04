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
exports.DecisionHistory = void 0;
const vscode = __importStar(require("vscode"));
const reasonManager_1 = require("./reasonManager");
class DecisionHistory {
    static async updateOrAppend(document, selection, explanation) {
        const text = document.getText();
        const editor = vscode.window.activeTextEditor;
        if (!editor)
            return;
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
            }
            else {
                // Create new history section
                const historyBlock = `\n/*\nCodeDecision History\n--------------------\n${newHistoryEntry}*/\n`;
                await editor.edit(editBuilder => {
                    editBuilder.insert(new vscode.Position(lineBefore + 1, 0), historyBlock);
                });
            }
        }
        else {
            // Create a standard CodeReason block
            const id = Math.random().toString(36).substr(2, 9);
            const author = await reasonManager_1.ReasonManager.getAuthor();
            const date = new Date().toISOString().split('T')[0];
            const block = reasonManager_1.ReasonManager.createReasonBlock(id, author, date, explanation, document.languageId);
            await editor.edit(editBuilder => {
                editBuilder.insert(new vscode.Position(selection.start.line, 0), block);
            });
        }
    }
}
exports.DecisionHistory = DecisionHistory;
//# sourceMappingURL=decisionHistory.js.map