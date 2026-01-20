/**
 * LLM Client for generating infrastructure JSON from natural language
 */

/**
 * Generate infrastructure JSON from NLP text using an LLM service
 * @param nlpText The natural language text describing the infrastructure
 * @param baseUrl The base URL of the LLM service (default: "http://127.0.0.1:8000")
 * @param timeoutMs The timeout in milliseconds (default: 15000)
 * @returns The generated JSON infrastructure object
 * @throws Error if HTTP error or invalid JSON is returned
 */
export async function generateInfraJsonFromNlp(
    nlpText: string,
    baseUrl: string,
    timeoutMs: number
): Promise<any> {
    if (!nlpText || typeof nlpText !== 'string' || nlpText.trim().length === 0) {
        throw new Error('NLP text must be a non-empty string');
    }

    const url = `${baseUrl}/generate-json`;
    const body = JSON.stringify({ nlp: nlpText });

    // Create abort controller for timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: body,
            signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
            const errorText = await response.text().catch(() => 'Unknown error');
            throw new Error(`HTTP ${response.status}: ${errorText || response.statusText}`);
        }

        const responseText = await response.text();
        
        // Try to parse as JSON
        try {
            const jsonData = JSON.parse(responseText);
            return jsonData;
        } catch (parseError) {
            throw new Error(`Invalid JSON response from LLM service: ${parseError instanceof Error ? parseError.message : String(parseError)}`);
        }
    } catch (error: any) {
        clearTimeout(timeoutId);

        if (error.name === 'AbortError') {
            throw new Error(`Request timeout after ${timeoutMs}ms`);
        }

        if (error instanceof TypeError && error.message.includes('fetch')) {
            throw new Error(`Failed to connect to LLM service at ${baseUrl}. Is the service running?`);
        }

        // Re-throw if it's already our Error type
        if (error instanceof Error) {
            throw error;
        }

        throw new Error(`LLM service error: ${String(error)}`);
    }
}
