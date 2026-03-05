"use strict";
/**
 * reasonManager.ts
 *
 * Responsible for:
 *  1. Inserting a CodeReason comment block above a selection in the source file.
 *  2. Parsing existing CodeReason blocks out of a document.
 *  3. Deleting a CodeReason block from the source file.
 *
 * All state lives in the source file itself – no separate in-memory store.
 * The comment format is:
 *
 *   /*
 *    * CodeReason
 *    * Author: <name>
 *    * Date: YYYY-MM-DD
 *    * Explanation: <text>
 *    *\/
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
exports.parseReasons = parseReasons;
exports.findReasonAtLine = findReasonAtLine;
exports.insertReasonBlock = insertReasonBlock;
exports.deleteReasonBlock = deleteReasonBlock;
exports.getSystemAuthor = getSystemAuthor;
exports.today = today;
const vscode = __importStar(require("vscode"));
const os = __importStar(require("os"));
/** 0-based line where the closing  */ of;
the;
block;
sits * /;
blockEndLine: number;
/** 0-based line of the code that follows the block */
codeLine: number;
author: string;
date: string;
explanation: string;
// ── Comment delimiters ────────────────────────────────────────────────────────
const OPEN = '/*';
const CLOSE = '*/';
const TAG = 'CodeReason';
// ── Parsing ───────────────────────────────────────────────────────────────────
/**
 * Scan a document and return every CodeReason block found in it.
 */
function parseReasons(document) {
    const results = [];
    const lineCount = document.lineCount;
    for (let i = 0; i < lineCount; i++) {
        const text = document.lineAt(i).text.trim();
        // Detect opening of a CodeReason block
        if (!text.startsWith(OPEN)) {
            continue;
        }
        // Scan ahead for the TAG line
        let j = i + 1;
        let foundTag = false;
        while (j < lineCount) {
            const inner = document.lineAt(j).text.trim().replace(/^\*\s*/, '');
            if (inner === TAG) {
                foundTag = true;
            }
            if (document.lineAt(j).text.trim().startsWith(CLOSE)) {
                break;
            }
            j++;
        }
        if (!foundTag) {
            continue;
        } // not our block
        const closeLineIdx = j;
        // Parse fields from the lines between open and close
        let author = '';
        let date = '';
        let explanation = '';
        for (let k = i + 1; k < closeLineIdx; k++) {
            const raw = document.lineAt(k).text.trim().replace(/^\*\s*/, '');
            if (raw.startsWith('Author:')) {
                author = raw.slice('Author:'.length).trim();
            }
            if (raw.startsWith('Date:')) {
                date = raw.slice('Date:'.length).trim();
            }
            if (raw.startsWith('Explanation:')) {
                explanation = raw.slice('Explanation:'.length).trim();
            }
        }
        results.push({
            blockStartLine: i,
            blockEndLine: closeLineIdx,
            codeLine: closeLineIdx + 1,
            author,
            date,
            explanation,
        });
        i = closeLineIdx; // skip past this block
    }
    return results;
}
/**
 * Find the CodeReason block that covers a given 0-based line number
 * (i.e. the block whose codeLine === targetLine, or whose block itself
 * is on targetLine).
 */
function findReasonAtLine(reasons, targetLine) {
    return reasons.find(r => r.codeLine === targetLine ||
        (targetLine >= r.blockStartLine && targetLine <= r.blockEndLine));
}
// ── Insertion ─────────────────────────────────────────────────────────────────
/**
 * Insert a CodeReason comment block above `insertLine` in the editor.
 * Returns true on success.
 */
async function insertReasonBlock(editor, insertLine, author, explanation) {
    const date = today();
    const indent = editor.document.lineAt(insertLine).text.match(/^(\s*)/)?.[1] ?? '';
    const block = [
        `${indent}/*`,
        `${indent} * ${TAG}`,
        `${indent} * Author: ${author}`,
        `${indent} * Date: ${date}`,
        `${indent} * Explanation: ${explanation}`,
        `${indent} */`,
        '', // blank separator line
    ].join('\n');
    return editor.edit(eb => {
        eb.insert(new vscode.Position(insertLine, 0), block + '\n');
    });
}
// ── Deletion ──────────────────────────────────────────────────────────────────
/**
 * Delete the CodeReason block (including the trailing blank line, if any)
 * from the editor.
 */
async function deleteReasonBlock(editor, reason) {
    const doc = editor.document;
    // Determine how far down to delete:
    // blockEndLine  = the closing */
    // +1 might be a blank separator line – remove that too if it's empty
    let endDeleteLine = reason.blockEndLine;
    if (endDeleteLine + 1 < doc.lineCount) {
        const nextLine = doc.lineAt(endDeleteLine + 1).text.trim();
        if (nextLine === '') {
            endDeleteLine += 1;
        }
    }
    const startPos = new vscode.Position(reason.blockStartLine, 0);
    const endPos = new vscode.Position(endDeleteLine + 1, 0);
    return editor.edit(eb => {
        eb.delete(new vscode.Range(startPos, endPos));
    });
}
// ── Utilities ─────────────────────────────────────────────────────────────────
function getSystemAuthor() {
    return os.userInfo().username || 'Developer';
}
function today() {
    return new Date().toISOString().split('T')[0];
}
//# sourceMappingURL=reasonManager.js.map