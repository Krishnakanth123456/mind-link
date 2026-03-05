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

import * as vscode from 'vscode';
import * as os from 'os';

// ── Data shape ────────────────────────────────────────────────────────────────

export interface CodeReason {
    /** 0-based line where the opening  /*  of the block sits */
    blockStartLine: number;
    /** 0-based line where the closing  */  of the block sits */
    blockEndLine: number;
    /** 0-based line of the code that follows the block */
    codeLine: number;
    author: string;
    date: string;
    explanation: string;
}

// ── Comment delimiters ────────────────────────────────────────────────────────

const OPEN  = '/*';
const CLOSE = '*/';
const TAG   = 'CodeReason';

// ── Parsing ───────────────────────────────────────────────────────────────────

/**
 * Scan a document and return every CodeReason block found in it.
 */
export function parseReasons(document: vscode.TextDocument): CodeReason[] {
    const results: CodeReason[] = [];
    const lineCount = document.lineCount;

    for (let i = 0; i < lineCount; i++) {
        const text = document.lineAt(i).text.trim();

        // Detect opening of a CodeReason block
        if (!text.startsWith(OPEN)) { continue; }

        // Scan ahead for the TAG line
        let j = i + 1;
        let foundTag = false;
        while (j < lineCount) {
            const inner = document.lineAt(j).text.trim().replace(/^\*\s*/, '');
            if (inner === TAG) { foundTag = true; }
            if (document.lineAt(j).text.trim().startsWith(CLOSE)) { break; }
            j++;
        }
        if (!foundTag) { continue; }  // not our block

        const closeLineIdx = j;

        // Parse fields from the lines between open and close
        let author = '';
        let date = '';
        let explanation = '';

        for (let k = i + 1; k < closeLineIdx; k++) {
            const raw = document.lineAt(k).text.trim().replace(/^\*\s*/, '');
            if (raw.startsWith('Author:'))      { author      = raw.slice('Author:'.length).trim(); }
            if (raw.startsWith('Date:'))        { date        = raw.slice('Date:'.length).trim(); }
            if (raw.startsWith('Explanation:')) { explanation = raw.slice('Explanation:'.length).trim(); }
        }

        results.push({
            blockStartLine: i,
            blockEndLine:   closeLineIdx,
            codeLine:       closeLineIdx + 1,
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
export function findReasonAtLine(reasons: CodeReason[], targetLine: number): CodeReason | undefined {
    return reasons.find(r =>
        r.codeLine === targetLine ||
        (targetLine >= r.blockStartLine && targetLine <= r.blockEndLine)
    );
}

// ── Insertion ─────────────────────────────────────────────────────────────────

/**
 * Insert a CodeReason comment block above `insertLine` in the editor.
 * Returns true on success.
 */
export async function insertReasonBlock(
    editor: vscode.TextEditor,
    insertLine: number,
    author: string,
    explanation: string,
): Promise<boolean> {
    const date   = today();
    const indent = editor.document.lineAt(insertLine).text.match(/^(\s*)/)?.[1] ?? '';

    const block = [
        `${indent}/*`,
        `${indent} * ${TAG}`,
        `${indent} * Author: ${author}`,
        `${indent} * Date: ${date}`,
        `${indent} * Explanation: ${explanation}`,
        `${indent} */`,
        '',  // blank separator line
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
export async function deleteReasonBlock(
    editor: vscode.TextEditor,
    reason: CodeReason,
): Promise<boolean> {
    const doc = editor.document;

    // Determine how far down to delete:
    // blockEndLine  = the closing */
    // +1 might be a blank separator line – remove that too if it's empty
    let endDeleteLine = reason.blockEndLine;
    if (endDeleteLine + 1 < doc.lineCount) {
        const nextLine = doc.lineAt(endDeleteLine + 1).text.trim();
        if (nextLine === '') { endDeleteLine += 1; }
    }

    const startPos = new vscode.Position(reason.blockStartLine, 0);
    const endPos   = new vscode.Position(endDeleteLine + 1, 0);

    return editor.edit(eb => {
        eb.delete(new vscode.Range(startPos, endPos));
    });
}

// ── Utilities ─────────────────────────────────────────────────────────────────

export function getSystemAuthor(): string {
    return os.userInfo().username || 'Developer';
}

export function today(): string {
    return new Date().toISOString().split('T')[0];
}
