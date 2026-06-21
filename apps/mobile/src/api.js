import Constants from "expo-constants";
import { Platform } from "react-native";

// L'URL del backend e configurabile da app.json -> expo.extra.apiBaseUrl
// (o variabile EXPO_PUBLIC_API_BASE_URL). Su device fisico "localhost" punta
// al telefono stesso: in sviluppo usiamo l'IP della macchina che serve Metro.
function resolveBaseUrl() {
  const extra = Constants.expoConfig?.extra?.apiBaseUrl;
  const envVar = process.env.EXPO_PUBLIC_API_BASE_URL;
  const fromExtra = (typeof extra === "string" ? extra : "") || (typeof envVar === "string" ? envVar : "");
  if (fromExtra) return fromExtra.replace(/\/$/, "");

  // Fallback in sviluppo: deduci l'host da dove gira Metro.
  const hostUri = Constants.expoConfig?.hostUri || Constants.expoGoConfig?.debuggerHost;
  const host = typeof hostUri === "string" ? hostUri.split(":")[0] : null;
  if (host && host !== "localhost" && host !== "127.0.0.1") return `http://${host}:4000`;

  // Emulatore Android: 10.0.2.2 mappa il localhost dell'host.
  if (Platform.OS === "android") return "http://10.0.2.2:4000";
  return "http://localhost:4000";
}

export const API_BASE_URL = resolveBaseUrl();

// Costruisce l'URL assoluto per i media serviti dal backend.
export function mediaUrl(path) {
  if (!path) return "";
  if (path.startsWith("http")) return path;
  return `${API_BASE_URL}${path}`;
}

let authToken = null;

export function setAuthToken(token) {
  authToken = token;
}

async function request(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (!(options.body instanceof FormData)) headers["Content-Type"] = "application/json";
  if (authToken) headers.Authorization = `Bearer ${authToken}`;
  const response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  const data = response.status === 204 ? null : await response.json();
  if (!response.ok) throw new Error(data?.error || "Errore API");
  return data;
}

export const api = {
  login: (email, password) => request("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  register: (payload) => request("/auth/register", { method: "POST", body: JSON.stringify(payload) }),
  feed: () => request("/feed"),
  save: (id) => request(`/videos/${id}/save`, { method: "POST" }),
  support: (id, amount) => request(`/videos/${id}/support`, { method: "POST", body: JSON.stringify({ amount }) }),
  feedback: (id, type) => request(`/videos/${id}/feedback`, { method: "POST", body: JSON.stringify({ type }) }),
  questions: (id) => request(`/videos/${id}/questions`),
  ask: (id, question) => request(`/videos/${id}/questions`, { method: "POST", body: JSON.stringify({ question }) }),
  upload: (form) => request("/videos/upload", { method: "POST", body: form }),
  requests: () => request("/requests"),
  createRequest: (payload) => request("/requests", { method: "POST", body: JSON.stringify(payload) }),
  voteRequest: (id) => request(`/requests/${id}/vote`, { method: "POST" }),
  answerRequest: (id, video_id) => request(`/requests/${id}/answer-video`, { method: "POST", body: JSON.stringify({ video_id }) }),
  saved: () => request("/videos/saved"),
  profile: (username) => request(`/users/${username}`),
  profileVideos: (username) => request(`/users/${username}/videos`),
  premium: () => request("/premium/status"),
  wallet: () => request("/wallet"),
  topUpWallet: (amount) => request("/wallet/top-up", { method: "POST", body: JSON.stringify({ amount }) }),
  payout: (amount) => request("/wallet/payout", { method: "POST", body: JSON.stringify({ amount }) }),
};
