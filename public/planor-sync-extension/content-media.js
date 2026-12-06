/* global chrome */
// Reads currently playing track from YouTube / YouTube Music / Spotify Web
function extractTrackInfo() {
  const host = location.hostname;
  if (host.includes("youtube.com")) {
    const titleEl =
      document.querySelector("h1.ytd-watch-metadata yt-formatted-string") ||
      document.querySelector("ytmusic-player-bar .title");
    const artistEl =
      document.querySelector("#owner #channel-name a") ||
      document.querySelector("ytmusic-player-bar .byline");
    const title = titleEl?.textContent?.trim() || document.title.replace(/ - YouTube$/, "").trim();
    const artist = artistEl?.textContent?.trim() || "YouTube";
    const videoId = new URLSearchParams(location.search).get("v");
    const videoEl = document.querySelector("video");
    if (!title || title === "YouTube") return null;
    return {
      title,
      artist,
      platform: "youtube",
      url: location.href,
      videoId,
      duration: videoEl && Number.isFinite(videoEl.duration) ? Math.round(videoEl.duration) : 240,
      isPlaying: videoEl ? !videoEl.paused : true,
    };
  }

  if (host.includes("open.spotify.com")) {
    const titleEl = document.querySelector('[data-testid="context-item-info-title"]');
    const artistEl = document.querySelector('[data-testid="context-item-info-subtitles"]');
    const title = titleEl?.textContent?.trim();
    const artist = artistEl?.textContent?.trim() || "Spotify";
    if (!title) return null;
    return {
      title,
      artist,
      platform: "spotify",
      url: location.href,
      duration: 240,
      isPlaying: true,
    };
  }
  return null;
}

let lastKey = "";
setInterval(() => {
  const track = extractTrackInfo();
  if (!track) return;
  const key = `${track.platform}:${track.title}:${track.artist}:${track.isPlaying}`;
  if (key !== lastKey) {
    lastKey = key;
    chrome.runtime.sendMessage({ type: "MEDIA_TRACK_UPDATE", track }).catch(() => {});
  }
}, 2000);
