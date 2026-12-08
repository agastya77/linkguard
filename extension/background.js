// Service worker. It can be shut down at any time, so the queue lives in
// chrome.storage.local and every wake-up simply drains whatever is waiting.
const API = "http://localhost:8000";
const MAX_QUEUE = 200;

let running = false;
let lock = Promise.resolve();
const withLock = (fn) => { const run = lock.then(fn); lock = run.catch(() => {}); return run; };

const getQueue = async () => (await chrome.storage.local.get("queue")).queue || [];

function enqueue(item) {
  return withLock(async () => {
    const queue = await getQueue();
    if (queue.some((q) => q.url === item.url)) return;
    queue.push(item);
    await chrome.storage.local.set({ queue: queue.slice(-MAX_QUEUE) });
  });
}

function setBadge(n) {
  chrome.action.setBadgeText({ text: n ? String(n > 99 ? "99+" : n) : "" });
  chrome.action.setBadgeBackgroundColor({ color: "#C2301A" });
}

// The backend is the source of truth: deep (image/audio) analysis can flag a
// link minutes after the click, so the badge and the warning list are pulled from it.
async function sync() {
  try {
    const [stats, flagged] = await Promise.all([
      fetch(`${API}/stats`).then((r) => r.json()),
      fetch(`${API}/flagged-urls`).then((r) => r.json()),
    ]);
    const map = {};
    for (const f of flagged) map[f.url] = f.why || "flagged";
    await chrome.storage.local.set({ flagged: map, stats, online: true });
    setBadge(stats.unseen);
  } catch {
    await chrome.storage.local.set({ online: false });
  }
}

async function processQueue() {
  if (running) return;
  running = true;
  let any = false;
  try {
    for (;;) {
      const [item] = await getQueue();
      if (!item) break;

      let res;
      try {
        res = await fetch(`${API}/analyze`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: item.url, text: item.text, platform: item.platform }),
        });
      } catch { break; }              // backend offline: keep the queue, retry on the alarm
      if (res.status >= 500) break;   // backend broken: keep the queue
      // 4xx: the link can't be analyzed, drop it
      await withLock(async () => {
        const q = await getQueue();
        await chrome.storage.local.set({ queue: q.filter((x) => x.url !== item.url) });
      });
      any = true;
    }
  } finally { running = false; }
  if (any) await sync();
}

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (msg?.type === "LINK_CLICK") {
    enqueue({ url: msg.url, text: msg.text, platform: msg.platform, at: Date.now() }).then(processQueue);
  } else if (msg?.type === "SYNC") {
    sync().then(() => reply({ ok: true }));
    return true;
  }
});

async function tick() {
  await processQueue();
  await sync();
}
chrome.alarms.create("tick", { periodInMinutes: 1 });
chrome.alarms.onAlarm.addListener(tick);
chrome.runtime.onStartup.addListener(tick);
chrome.runtime.onInstalled.addListener(tick);
tick();
