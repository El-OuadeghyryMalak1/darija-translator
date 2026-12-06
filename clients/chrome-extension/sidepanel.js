const DEFAULT_API_URL = 'http://localhost:8080/darija-translator/api';
const TIMEOUT_MS = 40000;

// Same wording in every client (Python, PHP, extension, mobile).
const ERROR_MESSAGES = {
    400: 'Texte vide ou trop long.',
    401: 'Identifiants invalides.',
    429: 'Quota Gemini dépassé, réessaie dans une minute.',
};
const UNAVAILABLE = 'Le service de traduction est indisponible, réessaie.'; // any 5xx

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

    if (response.status >= 500) {
        throw new Error(UNAVAILABLE);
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

let latestRequest = 0;
let lastText = ''; // text of the latest request, to skip duplicate selections

async function translateCurrentText() {
    const requestId = ++latestRequest;
    lastText = sourceText.value.trim();
    translateButton.disabled = true;
    result.hidden = true;
    showMessage('Traduction en cours…');
    try {
        const data = await requestTranslation(lastText);
        if (requestId !== latestRequest) return; // a newer selection replaced this one
        translation.textContent = data.translation;
        transliteration.textContent = data.transliteration;
        result.hidden = false;
        showMessage('');
    } catch (error) {
        if (requestId !== latestRequest) return;
        lastText = ''; // so selecting the same text again retries
        showMessage(error.message, true);
    } finally {
        if (requestId === latestRequest) translateButton.disabled = false;
    }
}

// Same text as the last one (re-selected, or right-click after the automatic translation): no new Gemini call.
function translateSelection(text) {
    if (text === lastText) return;
    sourceText.value = text;
    translateCurrentText();
}

translateButton.addEventListener('click', translateCurrentText);
loadSettings();

async function translatePendingSelection() {
    const { pendingText } = await chrome.storage.session.get('pendingText');
    if (!pendingText) return;
    await chrome.storage.session.remove('pendingText');
    translateSelection(pendingText);
}

chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'session' && changes.pendingText?.newValue) {
        translatePendingSelection();
    }
});

translatePendingSelection();

// Text selected on the page, sent by content.js (only received while this panel is open).
chrome.runtime.onMessage.addListener((request) => {
    if (request.type === 'selection') translateSelection(request.text);
});

// --- Voice: read the translation aloud, and translate what the user says ---
const speakButton = document.getElementById('speak-button');
const micButton = document.getElementById('mic-button');
const speechLang = document.getElementById('speech-lang');
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const LISTENING = 'Je t\'écoute…';
let recognition = null;

speechSynthesis.getVoices(); // Chrome loads the voice list lazily: ask early so it is ready on click.

function speakTranslation() {
    const voice = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith('ar'));
    if (!voice) {
        showMessage('Aucune voix arabe sur cet ordinateur (Windows : Paramètres > Heure et langue > Voix).', true);
        return;
    }
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(translation.textContent);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    speechSynthesis.speak(utterance);
}

function listen() {
    if (recognition) {
        recognition.stop(); // second click: stop listening
        return;
    }
    recognition = new SpeechRecognition();
    recognition.lang = speechLang.value;
    recognition.onresult = async (event) => {
        const spoken = event.results[0][0].transcript.trim();
        if (!spoken) return;
        sourceText.value = spoken;
        await translateCurrentText();
        if (!result.hidden && lastText === spoken) speakTranslation(); // voice-to-voice
    };
    recognition.onerror = (event) => {
        if (event.error === 'not-allowed') {
            // The side panel cannot show Chrome's microphone prompt: a small window can (asked only once).
            showMessage('Autorise le micro dans la petite fenêtre, puis clique à nouveau sur « Parler ».', true);
            chrome.windows.create({ url: 'permission.html', type: 'popup', width: 460, height: 320 });
        } else if (event.error === 'no-speech') {
            showMessage('Je n\'ai rien entendu, réessaie.', true);
        } else if (event.error !== 'aborted') {
            showMessage(`Reconnaissance vocale impossible (${event.error}).`, true);
        }
    };
    recognition.onend = () => {
        recognition = null;
        micButton.classList.remove('listening');
        if (message.textContent === LISTENING) showMessage('');
    };
    micButton.classList.add('listening');
    showMessage(LISTENING);
    recognition.start();
}

speakButton.addEventListener('click', speakTranslation);
micButton.addEventListener('click', listen);
micButton.hidden = !SpeechRecognition;