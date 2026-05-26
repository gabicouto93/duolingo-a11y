// Duolingo A11y - background.js
// Service Worker do Manifest V3

chrome.runtime.onInstalled.addListener(function(details) {
    if (details.reason === 'install' || details.reason === 'update') {
        chrome.tabs.create({
            url: chrome.runtime.getURL('novidades.html')
        });
    }
});
