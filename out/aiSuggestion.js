"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSuggestedExplanation = getSuggestedExplanation;
async function getSuggestedExplanation(code) {
    // Simple heuristic-based suggestion (Mock AI)
    // This can be expanded to call OpenAI/Anthropic/Local LLM APIs in the future.
    const trimmedCode = code.trim().toLowerCase();
    if (trimmedCode.includes('retry') || trimmedCode.includes('catch') || trimmedCode.includes('try')) {
        return 'This logic handles retries or error recovery for potentially unstable operations.';
    }
    if (trimmedCode.includes('cache') || trimmedCode.includes('memo') || trimmedCode.includes('storage')) {
        return 'This implements a caching mechanism to improve performance by reducing redundant computations or network calls.';
    }
    if (trimmedCode.includes('fetch') || trimmedCode.includes('axios') || trimmedCode.includes('http') || trimmedCode.includes('api')) {
        return 'This function performs network requests to an external API or service to retrieve or send data.';
    }
    if (trimmedCode.includes('auth') || trimmedCode.includes('login') || trimmedCode.includes('token') || trimmedCode.includes('jwt')) {
        return 'This code manages user authentication, authorization, or security token handling.';
    }
    if (trimmedCode.includes('validate') || trimmedCode.includes('check') || trimmedCode.includes('regex')) {
        return 'This logic validates input data to ensure it meets the required format and constraints.';
    }
    if (trimmedCode.includes('map') || trimmedCode.includes('filter') || trimmedCode.includes('reduce')) {
        return 'This performs data transformation or filtering on a collection of items.';
    }
    return 'This function implements core business logic for the application.';
}
//# sourceMappingURL=aiSuggestion.js.map