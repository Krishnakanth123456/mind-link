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
exports.CodeReasonProvider = void 0;
const vscode = __importStar(require("vscode"));
const reasonManager_1 = require("./reasonManager");
class CodeReasonProvider {
    constructor() {
        this._onDidChangeTreeData = new vscode.EventEmitter();
        this.onDidChangeTreeData = this._onDidChangeTreeData.event;
    }
    refresh() {
        this._onDidChangeTreeData.fire();
    }
    getTreeItem(element) {
        return element;
    }
    async getChildren(_element) {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            return [];
        }
        const reasons = reasonManager_1.ReasonManager.parseReasons(editor.document);
        return reasons.map(r => new CodeReasonItem(`Line ${r.line + 1} - ${r.explanation.substring(0, 30)}...`, r.explanation, r.line, vscode.TreeItemCollapsibleState.None, {
            command: 'codereason.showReasons',
            title: 'Go to reason',
            arguments: [r.line]
        }));
    }
}
exports.CodeReasonProvider = CodeReasonProvider;
class CodeReasonItem extends vscode.TreeItem {
    constructor(label, tooltip, line, collapsibleState, command) {
        super(label, collapsibleState);
        this.label = label;
        this.tooltip = tooltip;
        this.line = line;
        this.collapsibleState = collapsibleState;
        this.command = command;
        this.tooltip = `${this.tooltip}`;
        this.description = `L${line + 1}`;
        this.contextValue = 'reason';
        this.iconPath = new vscode.ThemeIcon('info');
    }
}
//# sourceMappingURL=explorerProvider.js.map