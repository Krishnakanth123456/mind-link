import * as os from 'os';

export interface CodeReason {
    id: string;
    author: string;
    date: string;
    explanation: string;
    /** Zero-based line number the reason is anchored to */
    line: number;
    /** Absolute file URI string, e.g. file:///path/to/file.ts */
    fileUri: string;
}

/**
 * In-memory store keyed by file URI → list of reasons for that file.
 * No text is ever written to the user's source files.
 */
export class ReasonManager {
    private store = new Map<string, CodeReason[]>();

    // ── Reason CRUD ─────────────────────────────────────────────────────────

    add(reason: CodeReason): void {
        const list = this.store.get(reason.fileUri) ?? [];
        list.push(reason);
        this.store.set(reason.fileUri, list);
    }

    getForFile(fileUri: string): CodeReason[] {
        return this.store.get(fileUri) ?? [];
    }

    getAll(): CodeReason[] {
        const all: CodeReason[] = [];
        for (const list of this.store.values()) {
            all.push(...list);
        }
        return all;
    }

    update(id: string, explanation: string): void {
        for (const [uri, list] of this.store.entries()) {
            const idx = list.findIndex(r => r.id === id);
            if (idx !== -1) {
                list[idx] = { ...list[idx], explanation };
                this.store.set(uri, list);
                return;
            }
        }
    }

    remove(id: string): void {
        for (const [uri, list] of this.store.entries()) {
            const filtered = list.filter(r => r.id !== id);
            this.store.set(uri, filtered);
        }
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    static generateId(): string {
        return Math.random().toString(36).substr(2, 9).toUpperCase();
    }

    static getAuthor(): string {
        return os.userInfo().username || 'Unknown Developer';
    }

    static today(): string {
        return new Date().toISOString().split('T')[0];
    }
}
