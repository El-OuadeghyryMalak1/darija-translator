import config from './config';

const TIMEOUT_MS = 40000;
const UNREACHABLE = 'Server unreachable: check that WildFly is running.';
const ERROR_MESSAGES = {
    400: 'Empty or too long text.',
    401: 'Invalid username or password.',
    429: 'Gemini quota exceeded, try again in a minute.',
};
const UNAVAILABLE = 'The translation service is unavailable, try again.'; // any 5xx

export async function translate(text) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    let response;
    try {
        response = await fetch(`${config.apiUrl}/translator/translate`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: 'Basic ' + btoa(`${config.apiUser}:${config.apiPassword}`),
            },
            body: JSON.stringify({ text }),
            signal: controller.signal,
        });
    } catch {
        throw new Error(UNREACHABLE);
    } finally {
        clearTimeout(timer);
    }
    if (response.status >= 500) {
        throw new Error(UNAVAILABLE);
    }
    if (!response.ok) {
        throw new Error(ERROR_MESSAGES[response.status] ?? `Unexpected error (HTTP ${response.status}).`);
    }
    return response.json();
}