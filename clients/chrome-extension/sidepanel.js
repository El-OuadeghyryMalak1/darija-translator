const DEFAULT_API_URL = 'http://localhost:8080/darija-translator/api';
const TIMEOUT_MS = 40000;

// Same wording in every client (Python, PHP, extension, mobile).
const ERROR_MESSAGES = {
    400: 'Texte vide ou trop long.',
    401: 'Identifiants invalides.',
    429: 'Quota Gemini dépassé, réessaie dans une minute.',
    502: 'Le service de traduction est indisponible, réessaie.',
    503: 'Le service de traduction est indisponible, réessaie.',
    504: 'Le service de traduction est indisponible, réessaie.',
};

const sourceText = document.getElementById('source-text');
const translateButton = document.getElementById('translate-button');
const message = document.getElementById('message');
const result = document.getElementById('result');
const translation = document.getElementById('translation');
const transliteration = document.getElementById('transliteration');
const apiUrlInput = document.getElementById('api-url');
const apiUserInput = document.getElementById('api-user');
const apiPasswordInput = document.getElementById('api-password');
const saveButton = document.getElementById('save-settings');

async function loadSettings() {
    const saved = await chrome.storage.local.get(['apiUrl', 'apiUser', 'apiPassword']);
    apiUrlInput.value = saved.apiUrl || DEFAULT_API_URL;
    apiUserInput.value = saved.apiUser || '';
    apiPasswordInput.value = saved.apiPassword || '';
}

saveButton.addEventListener('click', async () => {
    await chrome.storage.local.set({
        apiUrl: apiUrlInput.value.trim(),
        apiUser: apiUserInput.value.trim(),
        apiPassword: apiPasswordInput.value,
    });
    showMessage('Paramètres enregistrés.');
});

async function requestTranslation(text) {
    const settings = await chrome.storage.local.get(['apiUrl', 'apiUser', 'apiPassword']);
    if (!settings.apiUser || !settings.apiPassword) {
        throw new Error('Renseigne ton utilisateur et ton mot de passe dans Paramètres.');
    }

    let response;
    try {
        response = await fetch(`${settings.apiUrl || DEFAULT_API_URL}/translator/translate`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: 'Basic ' + btoa(`${settings.apiUser}:${settings.apiPassword}`),
            },
            body: JSON.stringify({ text }),
            signal: AbortSignal.timeout(TIMEOUT_MS),
            credentials: 'omit',
        });
    } catch {
        throw new Error('Serveur injoignable : vérifie que WildFly tourne.');
    }

    if (!response.ok) {
        throw new Error(ERROR_MESSAGES[response.status] ?? `Erreur inattendue (HTTP ${response.status}).`);
    }
    return response.json();
}

function showMessage(text, isError = false) {
    message.textContent = text;
    message.classList.toggle('error', isError);
}

async function translateCurrentText() {
    translateButton.disabled = true;
    result.hidden = true;
    showMessage('Traduction en cours…');
    try {
        const data = await requestTranslation(sourceText.value.trim());
        translation.textContent = data.translation;
        transliteration.textContent = data.transliteration;
        result.hidden = false;
        showMessage('');
    } catch (error) {
        showMessage(error.message, true);
    } finally {
        translateButton.disabled = false;
    }
}

translateButton.addEventListener('click', translateCurrentText);
loadSettings();

async function translatePendingSelection() {
    const { pendingText } = await chrome.storage.session.get('pendingText');
    if (!pendingText) return;
    await chrome.storage.session.remove('pendingText');
    sourceText.value = pendingText;
    translateCurrentText();
}

chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'session' && changes.pendingText?.newValue) {
        translatePendingSelection();
    }
});

translatePendingSelection();