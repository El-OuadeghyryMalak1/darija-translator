import config from './config';

const TIMEOUT_MS = 40000;
const UNREACHABLE = 'Serveur injoignable : vérifie que WildFly tourne.';
const ERROR_MESSAGES = {
    400: 'Texte vide ou trop long.',
    401: 'Identifiants invalides.',
    429: 'Quota Gemini dépassé, réessaie dans une minute.',
    502: 'Le service de traduction est indisponible, réessaie.',
    503: 'Le service de traduction est indisponible, réessaie.',
    504: 'Le service de traduction est indisponible, réessaie.',
};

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
    if (!response.ok) {
        throw new Error(ERROR_MESSAGES[response.status] ?? `Erreur inattendue (HTTP ${response.status}).`);
    }
    return response.json();
}