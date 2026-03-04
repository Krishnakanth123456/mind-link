"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateExplanation = generateExplanation;
exports.getSuggestedExplanation = getSuggestedExplanation;
function generateExplanation(code) {
    const trimmedCode = code.trim().toLowerCase();
    // Rule: if code contains "for" or "while"
    if (trimmedCode.includes('for') || trimmedCode.includes('while')) {
        return 'This code iterates through a collection using a loop.';
    }
    // Rule: if code contains "if"
    if (trimmedCode.includes('if')) {
        return 'This code checks a condition and executes logic based on the result.';
    }
    // Rule: if code contains "function" or "def"
    if (trimmedCode.includes('function') || trimmedCode.includes('def')) {
        return 'This block defines a reusable function.';
    }
    // Rule: if code contains "class"
    if (trimmedCode.includes('class')) {
        return 'This code defines a class structure for organizing related data and methods.';
    }
    // Rule: if code contains "import"
    if (trimmedCode.includes('import')) {
        return 'This line imports functionality from another module.';
    }
    // Fallback
    return 'This code implements part of the application logic.';
}
// Keep the previous function for compatibility if needed, but the user specifically asked for generateExplanation
async function getSuggestedExplanation(code) {
    return generateExplanation(code);
}
//# sourceMappingURL=aiSuggestion.js.map