// Spotify OAuth 2.0 PKCE helper (no Client Secret required)
const STORAGE_TOKEN_KEY = "planor-spotify-token";
const STORAGE_VERIFIER_KEY = "planor-spotify-verifier";
const STORAGE_CLIENT_ID_KEY = "planor-spotify-client-id";

export function getSpotifyClientId() {
  return (
    import.meta.env.VITE_SPOTIFY_CLIENT_ID ||
    localStorage.getItem(STORAGE_CLIENT_ID_KEY) ||
    ""
  ).trim();
}

export function setSpotifyClientId(id) {
  if (id) localStorage.setItem(STORAGE_CLIENT_ID_KEY, id.trim());
  else localStorage.removeItem(STORAGE_CLIENT_ID_KEY);
}

export function getSpotifyToken() {
  try {
    const raw = localStorage.getItem(STORAGE_TOKEN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed.access_token || Date.now() >= parsed.expires_at) {
      localStorage.removeItem(STORAGE_TOKEN_KEY);
      return null;
    }
    return parsed.access_token;
  } catch {
    return null;
  }
}

export function logoutSpotify() {
  localStorage.removeItem(STORAGE_TOKEN_KEY);
  localStorage.removeItem(STORAGE_VERIFIER_KEY);
}

function base64UrlEncode(buffer) {
  return btoa(String.fromCharCode(...new Uint8Array(buffer)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

async function generateCodeChallenge(verifier) {
  const data = new TextEncoder().encode(verifier);
  const digest = await window.crypto.subtle.digest("SHA-256", data);
  return base64UrlEncode(digest);
}

export async function startSpotifyLogin(clientId) {
  if (!clientId) throw new Error("Spotify Client ID가 필요합니다.");
  const array = new Uint8Array(64);
  window.crypto.getRandomValues(array);
  const verifier = base64UrlEncode(array);
  const challenge = await generateCodeChallenge(verifier);
  localStorage.setItem(STORAGE_VERIFIER_KEY, verifier);
  localStorage.setItem(STORAGE_CLIENT_ID_KEY, clientId);

  const redirectUri = window.location.origin + window.location.pathname;
  const params = new URLSearchParams({
    client_id: clientId,
    response_type: "code",
    redirect_uri: redirectUri,
    code_challenge_method: "S256",
    code_challenge: challenge,
    scope: "user-read-currently-playing user-read-playback-state",
  });

  window.location.href = `https://accounts.spotify.com/authorize?${params.toString()}`;
}

export async function handleSpotifyCallback() {
  const params = new URLSearchParams(window.location.search);
  const code = params.get("code");
  if (!code) return false;

  const clientId = getSpotifyClientId();
  const verifier = localStorage.getItem(STORAGE_VERIFIER_KEY);
  if (!clientId || !verifier) return false;

  const redirectUri = window.location.origin + window.location.pathname;
  const body = new URLSearchParams({
    client_id: clientId,
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
    code_verifier: verifier,
  });

  try {
    const res = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    if (!res.ok) return false;
    const data = await res.json();
    if (data.access_token) {
      localStorage.setItem(
        STORAGE_TOKEN_KEY,
        JSON.stringify({
          access_token: data.access_token,
          expires_at: Date.now() + (data.expires_in || 3600) * 1000 - 30000,
        })
      );
      localStorage.removeItem(STORAGE_VERIFIER_KEY);
      window.history.replaceState({}, document.title, window.location.pathname);
      return true;
    }
  } catch (err) {
    console.warn("Spotify token exchange error:", err);
  }
  return false;
}

export async function fetchSpotifyCurrentlyPlaying() {
  const token = getSpotifyToken();
  if (!token) return null;

  try {
    const res = await fetch("https://api.spotify.com/v1/me/player/currently-playing", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 204) return null;
    if (res.status === 401) {
      logoutSpotify();
      return { unauthorized: true };
    }
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.item) return null;

    return {
      title: data.item.name,
      artist: (data.item.artists || []).map((a) => a.name).join(", ") || "Spotify",
      duration: Math.round((data.item.duration_ms || 240000) / 1000),
      progressSec: Math.round((data.progress_ms || 0) / 1000),
      isPlaying: Boolean(data.is_playing),
      url: data.item.external_urls?.spotify || "",
    };
  } catch {
    return null;
  }
}
