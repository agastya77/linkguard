const API = "http://localhost:8000";
const $ = (id) => document.getElementById(id);
const NAMES = { text: "Text", render: "Page render", image: "Images", audio: "Audio" };
const STATE = { ready: "ready", available: "ready", loading: "loading", missing: "not installed", off: "off", error: "error" };

async function getJSON(path, opts) {
  const r = await fetch(API + path, opts);
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}

(async () => {
  const { queue = [] } = await chrome.storage.local.get("queue");
  $("queue").textContent = queue.length ? `${queue.length} waiting to be analyzed` : "No links waiting";

  try {
    const [health, stats, profiles] = await Promise.all([getJSON("/health"), getJSON("/stats"), getJSON("/profiles")]);
    $("status").textContent = "Analyzer connected";
    $("status").className = "ok";
    const n = stats.unseen;
    $("flags").textContent = n ? `${n} new flagged link${n === 1 ? "" : "s"}` :
      `${stats.flagged_open} flagged link${stats.flagged_open === 1 ? "" : "s"} to review`;
    $("flags").className = n ? "has" : "";

    $("models").innerHTML = "";
    for (const [k, m] of Object.entries(health.models || {})) {
      const li = document.createElement("li");
      li.innerHTML = `<b></b>: <span></span>`;
      li.querySelector("b").textContent = NAMES[k] || k;
      li.querySelector("span").textContent = STATE[m.state] || m.state;
      $("models").appendChild(li);
    }

    const sel = $("profile");
    sel.innerHTML = "";
    for (const p of profiles) {
      const o = document.createElement("option");
      o.value = p.id; o.textContent = p.name; o.selected = p.is_active;
      sel.appendChild(o);
    }
    $("profile-wrap").hidden = false;
    sel.onchange = async () => {
      sel.disabled = true;
      try { await getJSON(`/profiles/${sel.value}/activate`, { method: "POST" }); } catch { /* shown next open */ }
      await chrome.runtime.sendMessage({ type: "SYNC" });
      sel.disabled = false;
    };

    await getJSON("/links/seen", { method: "POST" });
    chrome.action.setBadgeText({ text: "" });
  } catch {
    $("status").textContent = "Analyzer offline. Start the backend on port 8000.";
    $("status").className = "bad";
  }
})();
