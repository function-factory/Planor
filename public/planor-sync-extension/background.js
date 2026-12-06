/* global chrome */
let latestTrack = null;

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.type === "MEDIA_TRACK_UPDATE" && msg.track) {
    latestTrack = msg.track;
    chrome.tabs.query({}, (tabs) => {
      for (const tab of tabs) {
        if (tab.id && tab.url && (tab.url.includes("planor") || tab.url.includes("localhost"))) {
          chrome.tabs.sendMessage(tab.id, { type: "PLANOR_SYNC_TRACK", track: latestTrack }).catch(() => {});
        }
      }
    });
    sendResponse({ ok: true });
  } else if (msg?.type === "GET_LATEST_TRACK") {
    sendResponse({ track: latestTrack });
  }
  return true;
});
