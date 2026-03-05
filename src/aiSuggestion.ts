/**
 * aiSuggestion.ts
 *
 * Rule-based explanation generator.
 * Works fully offline.
 * Structured so an OpenAI / local-model call can replace `localAnalyze` later
 * without touching any other file.
 */

// ── Types ─────────────────────────────────────────────────────────────────────

interface AnalysisResult {
    functionName?: string;
    params: string[];
    hasReturn: boolean;
    hasLoop: boolean;
    hasCondition: boolean;
    hasAwait: boolean;
    hasTryCatch: boolean;
    hasApiCall: boolean;
    hasClassDef: boolean;
    hasImport: boolean;
    hasThrow: boolean;
    hasMath: boolean;
    hasArrayOp: boolean;
    hasStringOp: boolean;
    hasMapOrFilter: boolean;
    hasSort: boolean;
    lineCount: number;
}

// ── Core analyser ────────────────────────────────────────────────────────────

function analyzeCode(code: string): AnalysisResult {
    const lines = code.split('\n');

    // Extract function name and params from common signatures
    const funcPatterns = [
        // JS/TS: function foo(a, b)  |  async function foo(a, b)
        /(?:async\s+)?function\s+(\w+)\s*\(([^)]*)\)/,
        // Arrow / const: const foo = (a, b) =>  |  const foo = async (a, b) =>
        /(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s*)?\(([^)]*)\)\s*=>/,
        // Method: foo(a, b) {  |  async foo(a, b) {
        /(?:async\s+)?(\w+)\s*\(([^)]*)\)\s*\{/,
        // Python: def foo(a, b):
        /def\s+(\w+)\s*\(([^)]*)\)/,
    ];

    let functionName: string | undefined;
    let params: string[] = [];

    for (const pat of funcPatterns) {
        const m = code.match(pat);
        if (m) {
            functionName = m[1];
            params = m[2]
                ? m[2].split(',').map(p => p.trim().split(':')[0].trim().split('=')[0].trim()).filter(Boolean)
                : [];
            break;
        }
    }

    const lower = code.toLowerCase();

    return {
        functionName,
        params,
        hasReturn: /\breturn\b/.test(code),
        hasLoop: /\b(for|while|forEach|do)\b/.test(lower),
        hasCondition: /\b(if|else|switch|case|ternary|\?)\b/.test(lower),
        hasAwait: /\bawait\b/.test(lower),
        hasTryCatch: /\b(try|catch|finally)\b/.test(lower),
        hasApiCall: /\b(fetch|axios|http|request|api|endpoint|xhr|got|superagent)\b/.test(lower),
        hasClassDef: /\bclass\s+\w+/.test(code),
        hasImport: /\b(import|require)\b/.test(lower),
        hasThrow: /\bthrow\b/.test(lower),
        hasMath: /[\+\-\*\/\%]|\b(math\.|sum|multiply|divide|subtract|add|calculate|compute)\b/.test(lower),
        hasArrayOp: /\b(push|pop|shift|unshift|splice|slice|concat|join|indexOf|includes|find|some|every|flat)\b/.test(lower),
        hasStringOp: /\b(split|replace|trim|toUpperCase|toLowerCase|substring|indexOf|match|search|padStart|padEnd)\b/.test(lower),
        hasMapOrFilter: /\.(map|filter|reduce)\s*\(/.test(lower),
        hasSort: /\.sort\s*\(/.test(lower),
        lineCount: lines.length,
    };
}

// ── Readable name splitter (camelCase / snake_case / PascalCase) ──────────────

function humanizeName(name: string): string {
    // snake_case
    if (name.includes('_')) {
        return name.split('_').join(' ');
    }
    // camelCase / PascalCase
    return name
        .replace(/([A-Z])/g, ' $1')
        .toLowerCase()
        .trim();
}

// ── Verb-aware description builder ───────────────────────────────────────────

const VERB_MAP: Record<string, string> = {
    get: 'retrieves',
    fetch: 'fetches',
    load: 'loads',
    read: 'reads',
    set: 'sets',
    save: 'saves',
    write: 'writes',
    update: 'updates',
    create: 'creates',
    build: 'builds',
    make: 'builds',
    delete: 'deletes',
    remove: 'removes',
    clear: 'clears',
    reset: 'resets',
    init: 'initialises',
    initialize: 'initialises',
    start: 'starts',
    stop: 'stops',
    run: 'runs',
    execute: 'executes',
    process: 'processes',
    parse: 'parses',
    format: 'formats',
    render: 'renders',
    display: 'displays',
    show: 'shows',
    hide: 'hides',
    toggle: 'toggles',
    validate: 'validates',
    check: 'checks',
    verify: 'verifies',
    is: 'checks whether',
    has: 'checks whether the target has',
    can: 'determines whether',
    handle: 'handles',
    on: 'responds to',
    calculate: 'calculates',
    compute: 'computes',
    convert: 'converts',
    transform: 'transforms',
    map: 'maps',
    filter: 'filters',
    sort: 'sorts',
    search: 'searches',
    find: 'finds',
    send: 'sends',
    submit: 'submits',
    post: 'posts',
    upload: 'uploads',
    download: 'downloads',
    import: 'imports',
    export: 'exports',
    log: 'logs',
    notify: 'notifies',
    emit: 'emits',
    dispatch: 'dispatches',
    multiply: 'multiplies',
    divide: 'divides',
    add: 'adds',
    subtract: 'subtracts',
    sum: 'sums',
    count: 'counts',
    increment: 'increments',
    decrement: 'decrements',
    merge: 'merges',
    split: 'splits',
    join: 'joins',
    flatten: 'flattens',
    clone: 'clones',
    copy: 'copies',
    compare: 'compares',
    diff: 'computes the difference between',
    retry: 'retries',
    debounce: 'debounces',
    throttle: 'throttles',
    cache: 'caches',
    compress: 'compresses',
    encrypt: 'encrypts',
    decrypt: 'decrypts',
    hash: 'hashes',
    sign: 'signs',
    authenticate: 'authenticates',
    authorize: 'authorises',
    redirect: 'redirects',
    navigate: 'navigates',
    open: 'opens',
    close: 'closes',
    connect: 'connects',
    disconnect: 'disconnects',
    subscribe: 'subscribes to',
    unsubscribe: 'unsubscribes from',
    register: 'registers',
    unregister: 'unregisters',
    enable: 'enables',
    disable: 'disables',
    lock: 'locks',
    unlock: 'unlocks',
    pause: 'pauses',
    resume: 'resumes',
    resolve: 'resolves',
    reject: 'rejects',
    throw: 'throws',
};

function verbFromName(name: string): string | undefined {
    const lower = name.toLowerCase();
    for (const [key, value] of Object.entries(VERB_MAP)) {
        if (lower.startsWith(key)) {
            return value;
        }
    }
    return undefined;
}

// ── Param description ─────────────────────────────────────────────────────────

function describeParams(params: string[]): string {
    if (params.length === 0) { return ''; }
    if (params.length === 1) { return ` for the given \`${params[0]}\``; }
    if (params.length === 2) { return ` using \`${params[0]}\` and \`${params[1]}\``; }
    return ` using ${params.slice(0, -1).map(p => `\`${p}\``).join(', ')} and \`${params[params.length - 1]}\``;
}

// ── Context suffix ────────────────────────────────────────────────────────────

function contextSuffix(r: AnalysisResult): string {
    if (r.hasTryCatch && r.hasApiCall) { return ' It includes error handling for network failures.'; }
    if (r.hasTryCatch) { return ' It handles errors using try/catch.'; }
    if (r.hasAwait && r.hasApiCall) { return ' It performs an asynchronous network request.'; }
    if (r.hasAwait) { return ' It runs asynchronously and waits for a promise to resolve.'; }
    if (r.hasLoop && r.hasMapOrFilter) { return ' It uses iteration to transform a collection.'; }
    if (r.hasLoop) { return ' It iterates over a collection or range.'; }
    if (r.hasSort) { return ' It sorts the resulting collection.'; }
    if (r.hasCondition) { return ' It applies conditional logic to determine the outcome.'; }
    if (r.hasMath) { return ' It performs a mathematical computation.'; }
    return '';
}

// ── Local (offline) engine ────────────────────────────────────────────────────

function localAnalyze(code: string): string {
    const r = analyzeCode(code);

    // Class definition
    if (r.hasClassDef) {
        const nameMatch = code.match(/class\s+(\w+)/);
        const name = nameMatch ? ` \`${nameMatch[1]}\`` : '';
        return `Defines the${name} class, encapsulating related data and behaviour.`;
    }

    // Import / module reference
    if (r.hasImport && r.lineCount <= 3) {
        return 'Imports external modules or dependencies required by this file.';
    }

    // Named function – build a verb-based sentence
    if (r.functionName && r.functionName !== 'anonymous') {
        const verb = verbFromName(r.functionName);
        const readable = humanizeName(r.functionName);
        const paramStr = describeParams(r.params);
        const suffix = contextSuffix(r);

        if (verb) {
            const subject = r.hasReturn ? 'and returns the result' : '';
            const core = `This function ${verb} ${readable.replace(verb.split(' ')[0], '').trim() || 'the target'}${paramStr}`;
            const trail = subject ? ` ${subject}.` : '.';
            return (core + trail + suffix).replace(/\s{2,}/g, ' ').trim();
        }

        // No recognised verb – describe by behaviour
        if (r.hasApiCall && r.hasAwait) {
            return `This function (\`${r.functionName}\`) sends an asynchronous request${paramStr} and processes the response.${suffix}`;
        }
        if (r.hasMapOrFilter) {
            return `This function (\`${r.functionName}\`) transforms or filters a collection${paramStr}.${suffix}`;
        }
        if (r.hasReturn && r.hasMath) {
            return `This function (\`${r.functionName}\`) computes a value${paramStr} and returns the result.${suffix}`;
        }
        if (r.hasReturn) {
            return `This function (\`${r.functionName}\`) processes its inputs${paramStr} and returns a result.${suffix}`;
        }
        return `This function (\`${r.functionName}\`) performs an operation${paramStr}.${suffix}`;
    }

    // No named function – describe by dominant pattern
    if (r.hasApiCall && r.hasAwait) {
        return `This code sends an asynchronous network request and handles the response.${contextSuffix(r)}`;
    }
    if (r.hasMapOrFilter) {
        return `This code transforms or filters a collection using higher-order functions.`;
    }
    if (r.hasLoop) {
        return `This code iterates through a collection or range to process each element.`;
    }
    if (r.hasCondition) {
        return `This code evaluates a condition and executes different logic based on the result.`;
    }
    if (r.hasMath) {
        return `This code performs a mathematical or numerical computation.`;
    }
    if (r.hasThrow) {
        return `This code validates a precondition and throws an error when the check fails.`;
    }
    if (r.hasStringOp) {
        return `This code processes or transforms a string value.`;
    }
    if (r.hasArrayOp) {
        return `This code manipulates an array or list structure.`;
    }

    return 'This code implements part of the application logic.';
}

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Generates a short (1–2 sentence) plain-English explanation of the supplied code.
 *
 * Plug-in point: replace the `localAnalyze` call below with an OpenAI /
 * Anthropic / local-LLM call and make the function async when you're ready
 * to add a real AI backend.
 */
export async function generateExplanation(code: string): Promise<string> {
    // Future: return await openAiExplain(code);
    return localAnalyze(code);
}

/** Synchronous convenience wrapper (used where async is not available). */
export function generateExplanationSync(code: string): string {
    return localAnalyze(code);
}
