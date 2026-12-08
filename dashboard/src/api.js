export const BASE = import.meta.env.VITE_API ?? "http://localhost:8000";

async function req(path, method = "GET", body) {
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error(`Can't reach the analyzer at ${BASE}. Start it with: uvicorn main:app --port 8000`);
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const detail = Array.isArray(data.detail) ? data.detail.map((d) => d.msg).join("; ") : data.detail;
    throw new Error(detail || `Request failed (${res.status}).`);
  }
  return res.json();
}

const qs = (o) => new URLSearchParams(Object.entries(o).filter(([, v]) => v !== "" && v != null)).toString();
const tz = new Date().getTimezoneOffset();

export const api = {
  config: () => req("/config"),
  system: () => req("/system"),
  clearCache: () => req("/cache/clear", "POST"),
  stats: () => req("/stats"),
  links: (params) => req(`/links?${qs(params)}`),
  link: (id) => req(`/links/${id}`),
  remove: (id) => req(`/links/${id}`, "DELETE"),
  reanalyze: (id) => req(`/links/${id}/reanalyze`, "POST"),
  override: (id) => req(`/links/${id}/override`, "POST"),
  restore: (id) => req(`/links/${id}/restore`, "POST"),
  trust: (id) => req(`/links/${id}/whitelist`, "POST"),
  feedback: (id, label) => req(`/links/${id}/feedback`, "PUT", { label }),
  clearFeedback: (id) => req(`/links/${id}/feedback`, "DELETE"),
  whitelist: () => req("/whitelist"),
  untrust: (host) => req(`/whitelist/${encodeURIComponent(host)}`, "DELETE"),
  markSeen: () => req("/links/seen", "POST"),

  profiles: () => req("/profiles"),
  createProfile: (body) => req("/profiles", "POST", body),
  updateProfile: (id, body) => req(`/profiles/${id}`, "PUT", body),
  deleteProfile: (id) => req(`/profiles/${id}`, "DELETE"),
  activate: (id) => req(`/profiles/${id}/activate`, "POST"),
  preview: (id, thresholds) => req(`/profiles/${id}/preview`, "POST", { thresholds }),
  addKeyword: (id, body) => req(`/profiles/${id}/keywords`, "POST", body),
  deleteKeyword: (kid) => req(`/keywords/${kid}`, "DELETE"),
  addRule: (id, body) => req(`/profiles/${id}/rules`, "POST", body),
  updateRule: (rid, body) => req(`/rules/${rid}`, "PUT", body),
  moveRule: (rid, direction) => req(`/rules/${rid}/move?direction=${direction}`, "POST"),
  deleteRule: (rid) => req(`/rules/${rid}`, "DELETE"),

  analytics: (days) => req(`/analytics?${qs({ days, tz })}`),
  tuning: () => req("/tuning"),
  applyTuning: (category, threshold) => req("/tuning/apply", "POST", { category, threshold }),
  biasAudit: () => req("/audit/bias"),
  runBiasAudit: () => req("/audit/bias", "POST"),
  reportUrl: (o) => `${BASE}/report?${qs({ ...o, tz })}`,
};
