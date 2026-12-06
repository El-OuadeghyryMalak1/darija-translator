// Sends the text selected on the page to the side panel once the user has finished selecting.
const SELECTION_DELAY_MS = 500;
let selectionTimer;

function sendSelection() {
    const text = window.getSelection().toString().trim();
    if (!text) return;
    // Rejected when the side panel is closed (nobody listens): nothing to do then.
    chrome.runtime.sendMessage({ type: 'selection', text }).catch(() => {});
}

// Wait for the end of the selection (mouse released, Shift+arrows done) before sending.
function onSelectionEnd() {
    clearTimeout(selectionTimer);
    selectionTimer = setTimeout(sendSelection, SELECTION_DELAY_MS);
}

document.addEventListener('mouseup', onSelectionEnd);
document.addEventListener('keyup', onSelectionEnd);
