// Opened in a small window by the side panel: only a normal window can show Chrome's microphone prompt.
const message = document.getElementById('message');

async function askMicrophone() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop()); // only the permission is needed
        message.textContent = 'Microphone allowed.';
        setTimeout(() => window.close(), 800);
    } catch {
        message.classList.add('error');
        message.textContent = 'Microphone blocked. To allow it again: chrome://settings/content/microphone';
    }
}

askMicrophone();
