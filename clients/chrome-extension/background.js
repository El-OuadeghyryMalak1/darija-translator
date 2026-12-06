chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });

chrome.runtime.onInstalled.addListener(() => {
    chrome.contextMenus.create({
        id: 'translate-selection',
        title: 'Translate to Darija',
        contexts: ['selection'],
    });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId !== 'translate-selection') return;
    chrome.sidePanel.open({ tabId: tab.id });
    chrome.storage.session.set({ pendingText: info.selectionText });
});