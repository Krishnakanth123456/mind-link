"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReasonManager = void 0;
const vscode = require("vscode");
const fs = require("fs");
const path = require("path");
class ReasonManager {
    constructor(context) {
        this.context = context;
        this.reasons = [];
        if (vscode.workspace.workspaceFolders) {
            const workspaceRoot = vscode.workspace.workspaceFolders[0].uri.fsPath;
            this.storagePath = path.join(workspaceRoot, '.codereason', 'reasons.json');
            this.ensureDirectoryExists();
            this.loadReasons();
        }
    }
    ensureDirectoryExists() {
        if (this.storagePath) {
            const dir = path.dirname(this.storagePath);
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }
        }
    }
    loadReasons() {
        if (this.storagePath && fs.existsSync(this.storagePath)) {
            try {
                const data = fs.readFileSync(this.storagePath, 'utf8');
                this.reasons = JSON.parse(data);
            }
            catch (e) {
                console.error('Failed to load reasons:', e);
                this.reasons = [];
            }
        }
    }
    saveReasons() {
        if (this.storagePath) {
            try {
                fs.writeFileSync(this.storagePath, JSON.stringify(this.reasons, null, 2), 'utf8');
            }
            catch (e) {
                vscode.window.showErrorMessage('Failed to save CodeReason metadata.');
            }
        }
    }
    addReason(reason) {
        this.reasons.push(reason);
        this.saveReasons();
    }
    getReasonsForFile(fileName) {
        const relativePath = vscode.workspace.asRelativePath(fileName);
        return this.reasons.filter(r => r.file === relativePath);
    }
    getAllReasons() {
        return this.reasons;
    }
    updateReason(id, newText) {
        const reason = this.reasons.find(r => r.id === id);
        if (reason) {
            reason.reason = newText;
            this.saveReasons();
        }
    }
    deleteReason(id) {
        this.reasons = this.reasons.filter(r => r.id !== id);
        this.saveReasons();
    }
    async scanFile(document) {
        const text = document.getText();
        const relativePath = vscode.workspace.asRelativePath(document.fileName);
        // Clear existing reasons for this file to re-sync
        this.reasons = this.reasons.filter(r => r.file !== relativePath);
        const regex = /CodeReason\s+ID:(\S+)\s+Purpose:[\s\S]*?Explanation:\s*(.*)/g;
        let match;
        while ((match = regex.exec(text)) !== null) {
            const line = document.positionAt(match.index).line;
            const id = match[1];
            const explanation = match[2].trim();
            // Attempt to extract author and date from the surrounding comment block if possible
            // For simplicity, we mostly rely on the JSON storage for the full details
            // but if it's found in the file, we trust the file content as source of truth for explanation
            this.reasons.push({
                id,
                file: relativePath,
                line: line + 1,
                reason: explanation,
                author: 'Unknown', // Ideally parsed if available
                date: new Date().toISOString().split('T')[0]
            });
        }
        this.saveReasons();
    }
    getCommentSyntax(languageId) {
        switch (languageId) {
            case 'javascript':
            case 'typescript':
            case 'javascriptreact':
            case 'typescriptreact':
            case 'java':
            case 'c':
            case 'cpp':
            case 'csharp':
            case 'go':
            case 'rust':
            case 'swift':
                return { start: '/*', mid: ' * ', end: ' */', line: '// ' };
            case 'python':
            case 'ruby':
            case 'shellscript':
            case 'yaml':
                return { start: '# ', mid: '# ', end: '# ', line: '# ' };
            case 'html':
            case 'xml':
                return { start: '<!--', mid: '  ', end: '-->', line: '<!-- ' };
            default:
                return { start: '/*', mid: ' * ', end: ' */', line: '// ' };
        }
    }
}
exports.ReasonManager = ReasonManager;
//# sourceMappingURL=reasonManager.js.map