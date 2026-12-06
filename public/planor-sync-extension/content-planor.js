/* global chrome */
chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.type === "PLANOR_SYNC_TRACK" && msg.track) {
    window.postMessage({ type: "PLANOR_SYNC_TRACK", track: msg.track }, "*");
  }
});

chrome.runtime.sendMessage({ type: "GET_LATEST_TRACK" }, (res) => {
  if (res?.track) {
    window.postMessage({ type: "PLANOR_SYNC_TRACK", track: res.track }, "*");
  }
});
