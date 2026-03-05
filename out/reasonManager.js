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
exports.ReasonManager = void 0;
const os = __importStar(require("os"));
/**
 * In-memory store keyed by file URI → list of reasons for that file.
 * No text is ever written to the user's source files.
 */
class ReasonManager {
    constructor() {
        this.store = new Map();
    }
    // ── Reason CRUD ─────────────────────────────────────────────────────────
    add(reason) {
        const list = this.store.get(reason.fileUri) ?? [];
        list.push(reason);
        this.store.set(reason.fileUri, list);
    }
    getForFile(fileUri) {
        return this.store.get(fileUri) ?? [];
    }
    getAll() {
        const all = [];
        for (const list of this.store.values()) {
            all.push(...list);
        }
        return all;
    }
    update(id, explanation) {
        for (const [uri, list] of this.store.entries()) {
            const idx = list.findIndex(r => r.id === id);
            if (idx !== -1) {
                list[idx] = { ...list[idx], explanation };
                this.store.set(uri, list);
                return;
            }
        }
    }
    remove(id) {
        for (const [uri, list] of this.store.entries()) {
            const filtered = list.filter(r => r.id !== id);
            this.store.set(uri, filtered);
        }
    }
    // ── Helpers ──────────────────────────────────────────────────────────────
    static generateId() {
        return Math.random().toString(36).substr(2, 9).toUpperCase();
    }
    static getAuthor() {
        return os.userInfo().username || 'Unknown Developer';
    }
    static today() {
        return new Date().toISOString().split('T')[0];
    }
}
exports.ReasonManager = ReasonManager;
//# sourceMappingURL=reasonManager.js.map