// Views Back for X — background service worker.
// Only job: open the welcome page once, right after the FIRST install.
// reason === "install" is false for updates and browser restarts, so it never opens again.
chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'install') {
    chrome.tabs.create({ url: chrome.runtime.getURL('welcome/welcome.html') });
  }
});
