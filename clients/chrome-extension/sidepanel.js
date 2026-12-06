const DEFAULT_API_URL = 'http://localhost:8080/darija-translator/api';
const TIMEOUT_MS = 40000;

const ERROR_MESSAGES = {
    400: 'Empty or too long text.',
    401: 'Invalid username or password.',
    429: 'Gemini quota exceeded, try again in a minute.',
};
const UNAVAILABLE = 'The translation service is unavailable, try again.';

const sourceText = document.getElementById('source-text');
const translateButton = document.getElementById('translate-button');
const message = document.getElementById('message');
const result = document.getElementById('result');
const translationEl = document.getElementById('translation');
const transliterationEl = document.getElementById('transliteration');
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
    showMessage('Settings saved.');
});

async function requestTranslation(text) {
    const settings = await chrome.storage.local.get(['apiUrl', 'apiUser', 'apiPassword']);
    if (!settings.apiUser || !settings.apiPassword) {
        throw new Error('Enter your username and password in Connection settings.');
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
        throw new Error('Server unreachable: check that WildFly is running.');
    }

    if (response.status >= 500) {
        throw new Error(UNAVAILABLE);
    }
    if (!response.ok) {
        throw new Error(ERROR_MESSAGES[response.status] ?? `Unexpected error (HTTP ${response.status}).`);
    }
    return response.json();
}

function showMessage(text, isError = false) {
    message.textContent = text;
    message.classList.toggle('error', isError);
}

let latestRequest = 0;
let lastText = '';

async function translateCurrentText() {
    const requestId = ++latestRequest;
    lastText = sourceText.value.trim();
    translateButton.disabled = true;
    result.hidden = true;
    showMessage('Translating…');
    try {
        const data = await requestTranslation(lastText);
        if (requestId !== latestRequest) return;
        translationEl.textContent = data.translation;
        transliterationEl.textContent = data.transliteration;
        result.hidden = false;
        showMessage('');
    } catch (error) {
        if (requestId !== latestRequest) return;
        lastText = '';
        showMessage(error.message, true);
    } finally {
        if (requestId === latestRequest) translateButton.disabled = false;
    }
}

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

const speakButton = document.getElementById('speak-button');
const micButton = document.getElementById('mic-button');
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const LISTENING = 'Listening…';
let recognition = null;

speechSynthesis.getVoices();

function speakTranslation() {
    const voice = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith('ar'));
    if (!voice) {
        showMessage('No Arabic voice on this computer (Windows: Settings > Time & language > Speech).', true);
        return;
    }
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(translationEl.textContent);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    speechSynthesis.speak(utterance);
}

function toggleListening() {
    if (recognition) {
        recognition.stop(); // second click: stop listening
        return;
    }
    recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.onresult = async (event) => {
        const spoken = event.results[0][0].transcript.trim();
        if (!spoken) return;
        sourceText.value = spoken;
        await translateCurrentText();
        if (!result.hidden && lastText === spoken) speakTranslation();
    };
    recognition.onerror = (event) => {
        if (event.error === 'not-allowed') {
            showMessage('Allow the microphone in the small window, then click "Speak" again.', true);
            chrome.windows.create({ url: 'permission.html', type: 'popup', width: 460, height: 320 });
        } else if (event.error === 'no-speech') {
            showMessage('Nothing heard, try again.', true);
        } else if (event.error !== 'aborted') {
            showMessage(`Speech recognition failed (${event.error}).`, true);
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
micButton.addEventListener('click', toggleListening);
micButton.hidden = !SpeechRecognition;