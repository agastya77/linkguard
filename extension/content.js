// Runs on the supported sites. Reports clicked links to the background worker,
// and warns before opening a link LinkGuard has already flagged.
(() => {
  const PLATFORMS = [
    ["youtube.com", "YouTube"], ["reddit.com", "Reddit"], ["twitter.com", "Twitter"],
    ["x.com", "Twitter"], ["primevideo.com", "Prime"],
  ];
  const TRACKING = new Set(["fbclid", "gclid", "dclid", "msclkid", "igshid", "mc_cid", "mc_eid", "si",
    "ref_src", "ref_url", "feature", "pp", "share_id", "utm_name", "_ga", "yclid"]);
  const host = location.hostname.replace(/^www\./, "");
  const platform = (PLATFORMS.find(([d]) => host === d || host.endsWith("." + d)) || [null, ""])[1];

  let flagged = {};
  const bypass = new Set();
  chrome.storage.local.get("flagged").then((d) => { flagged = d.flagged || {}; }).catch(() => {});
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.flagged) flagged = changes.flagged.newValue || {};
  });

  // Mirrors normalize_url() in the backend.
  function normalize(u) {
    const n = new URL(u.href);
    n.hash = "";
    const kept = [...n.searchParams].filter(([k]) => !k.toLowerCase().startsWith("utm_") && !TRACKING.has(k.toLowerCase()));
    n.search = new URLSearchParams(kept).toString();
    return n.href;
  }

  function warn(url, why, openInNewTab) {
    const hostEl = document.createElement("div");
    hostEl.style.cssText = "position:fixed;inset:0;z-index:2147483647";
    const root = hostEl.attachShadow({ mode: "closed" });
    root.innerHTML = `
      <style>
        .back{position:fixed;inset:0;background:rgba(20,32,28,.55);display:grid;place-items:center;font:15px/1.5 "Segoe UI",system-ui,sans-serif}
        .box{background:#DDE4E0;color:#14201C;max-width:440px;margin:16px;padding:22px 22px 18px;border-radius:6px;border-left:6px solid #C2301A;box-shadow:0 20px 50px rgba(0,0,0,.3)}
        h2{margin:0 0 6px;font-size:19px}
        p{margin:0 0 6px;overflow-wrap:anywhere}
        .why{color:#C2301A;font-weight:600}
        .url{color:#52625C;font-size:13px}
        .row{display:flex;gap:8px;justify-content:flex-end;margin-top:14px;flex-wrap:wrap}
        button{font:600 14px "Segoe UI",system-ui,sans-serif;padding:8px 14px;border-radius:4px;border:1.5px solid #14201C;cursor:pointer;background:transparent;color:#14201C}
        button.primary{background:#14201C;color:#DDE4E0}
        button:focus-visible{outline:3px solid #1F4FD8;outline-offset:2px}
      </style>
      <div class="back"><div class="box" role="alertdialog" aria-modal="true" aria-labelledby="t" aria-describedby="d">
        <h2 id="t">LinkGuard flagged this link</h2>
        <p id="d" class="why"></p>
        <p class="url"></p>
        <div class="row"><button class="go">Open anyway</button><button class="primary stay">Go back</button></div>
      </div></div>`;
    root.querySelector(".why").textContent = why;
    root.querySelector(".url").textContent = url;
    const close = () => { hostEl.remove(); document.removeEventListener("keydown", onKey, true); };
    const onKey = (e) => { if (e.key === "Escape") { e.stopPropagation(); close(); } };
    document.addEventListener("keydown", onKey, true);
    root.querySelector(".stay").onclick = close;
    root.querySelector(".go").onclick = () => {
      close();
      bypass.add(url);
      if (openInNewTab) window.open(url, "_blank", "noopener");
      else location.assign(url);
    };
    document.documentElement.appendChild(hostEl);
    root.querySelector(".stay").focus();
  }

  function onClick(e) {
    if (e.type === "click" && e.button !== 0) return;
    if (e.type === "auxclick" && e.button !== 1) return; // middle click opens a new tab

    // composedPath sees through shadow DOM (new Reddit renders links inside it)
    const a = e.composedPath().find((n) => n instanceof HTMLAnchorElement && n.href);
    if (!a) return;

    let url;
    try { url = new URL(a.href, location.href); } catch { return; }
    if (!/^https?:$/.test(url.protocol)) return;

    const here = new URL(location.href); here.hash = "";
    const target = new URL(url.href); target.hash = "";
    if (target.href === here.href) return; // same-page anchor

    const key = normalize(url);
    const why = flagged[key] || flagged[target.href];
    if (why && !bypass.has(url.href)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      const newTab = e.type === "auxclick" || e.ctrlKey || e.metaKey || e.shiftKey || a.target === "_blank";
      warn(url.href, `Flagged before for: ${why}.`, newTab);
      return;
    }

    const text = (a.getAttribute("aria-label") || a.title || a.innerText || a.textContent || "")
      .replace(/\s+/g, " ").trim().slice(0, 300);

    try {
      const p = chrome.runtime.sendMessage({ type: "LINK_CLICK", url: url.href, text, platform });
      if (p && p.catch) p.catch(() => {});
    } catch { /* extension was reloaded; ignore until the page refreshes */ }
  }

  document.addEventListener("click", onClick, true);
  document.addEventListener("auxclick", onClick, true);
})();
