import { useState } from "react";
import { api } from "../api.js";

export default function Report() {
  const [days, setDays] = useState(30);
  const [pub, setPub] = useState(false);
  const [nonce, setNonce] = useState(0);
  const params = { days, public: pub || undefined };

  return (
    <>
      <h1>Transparency report</h1>
      <p className="sub">What LinkGuard flagged, how accurate it was, which filters were in use, and what the bias audit found.
        The public version shares aggregates only: no links, titles or rule names, and domains only once they have 3+ flags.</p>
      <div className="toolbar">
        <div className="tabs" role="group" aria-label="Period">
          {[7, 30, 90, 365].map((d) => <button key={d} aria-pressed={days === d} onClick={() => setDays(d)}>{d === 365 ? "Year" : `${d} days`}</button>)}
        </div>
        <label className="check"><input type="checkbox" checked={pub} onChange={(e) => setPub(e.target.checked)} /> Public version</label>
      </div>
      <div className="actions">
        <a className="btn primary" href={api.reportUrl({ ...params, format: "html", download: true })}>Download HTML</a>
        <a className="btn" href={api.reportUrl({ ...params, format: "md", download: true })}>Download Markdown</a>
        <a className="btn" href={api.reportUrl({ ...params, format: "json", download: true })}>Download JSON</a>
        <button className="btn ghost" onClick={() => setNonce(nonce + 1)}>Refresh preview</button>
      </div>
      <iframe key={`${days}-${pub}-${nonce}`} className="report-frame" title="Report preview"
              src={api.reportUrl({ ...params, format: "html" })} />
    </>
  );
}
