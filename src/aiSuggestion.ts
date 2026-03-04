export async function getSuggestedExplanation(code: string): Promise<string> {
    // Simple heuristic-based suggestion (Mock AI)
    const trimmedCode = code.trim();
    
    if (trimmedCode.includes('retry') || trimmedCode.includes('catch')) {
        return 'This logic handles retries or error recovery for potentially unstable operations.';
    }
    
    if (trimmedCode.includes('cache') || trimmedCode.includes('memo')) {
        return 'This implements a caching mechanism to improve performance by reducing redundant computations.';
    }
    
    if (trimmedCode.includes('fetch') || trimmedCode.includes('axios') || trimmedCode.includes('http')) {
        return 'This function performs network requests to an external API or service.';
    }

    if (trimmedCode.includes('auth') || trimmedCode.includes('login') || trimmedCode.includes('token')) {
        return 'This code manages user authentication or security token handling.';
    }

    return 'This function implements core business logic for the application.';
}
