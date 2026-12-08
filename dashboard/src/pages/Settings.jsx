import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";
import { ErrorBox } from "../components/ui.jsx";

const NAMES = { text: "Text (Detoxify)", render: "Page renderer (Playwright)", image: "Image screening (CLIP)", audio: "Audio (captions / Whisper)" };
const STATE = { ready: "Ready", available: "Installed, loads on first use", loading: "Loading", missing: "Not installed", off: "Turned off", error: "Failed to load" };

export default function Settings({ refreshShell }) {
  const [sys, setSys] = useState(null);
  const [trusted, setTrusted] = useState([]);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    try { const [s, w] = await Promise.all([api.system(), api.whitelist()]); setSys(s); setTrusted(w); setError(""); }
    catch (e) { setError(e.message); }
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 5000); return () => clearInterval(t); }, [load]);
  const act = (p) => p.then(() => { load(); refreshShell(); }, (e) => setError(e.message));

  return (
    <>
      <h1>Settings</h1>
      <ErrorBox error={error} />
      {sys && (
        <section className="panel">
          <h2>Analyzers</h2>
          <table className="data left">
            <thead><tr><th>Analyzer</th><th>Status</th><th>Detail</th></tr></thead>
            <tbody>
              {Object.entries(sys.models).map(([k, m]) => (
                <tr key={k}><td>{NAMES[k]}</td><td><span className={`state ${m.state}`}>{STATE[m.state] || m.state}</span></td>
                  <td><code>{m.model || m.detail || ""}</code></td></tr>
              ))}
            </tbody>
          </table>
          <p className="hint">Database: {sys.database}. Cache: {sys.cache.backend}, {sys.cache.items ?? "?"} items,
            {" "}{sys.cache.hits} hits / {sys.cache.misses} misses since start. Waiting for deep analysis: {sys.media_queue}.</p>
          <button className="btn" onClick={() => act(api.clearCache())}>Clear cache</button>
        </section>
      )}
      <section className="panel">
        <h2>Whitelisted domains</h2>
        <p className="hint">Links to these domains (and their subdomains) are never flagged.</p>
        {trusted.length ? (
          <ul className="chips">
            {trusted.map((h) => (
              <li key={h}>{h}<button aria-label={`Remove ${h} from whitelist`} onClick={() => act(api.untrust(h))}>×</button></li>
            ))}
          </ul>
        ) : <p className="empty small">No whitelisted domains. Use “Whitelist” on a flagged link to add one.</p>}
      </section>
    </>
  );
}
