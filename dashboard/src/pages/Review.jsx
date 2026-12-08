import { useCallback, useEffect, useState } from "react";
import { api, BASE } from "../api.js";
import { ErrorBox, Meter } from "../components/ui.jsx";
import { ago, bestScores, pct, plural, reasonText } from "../util.js";

const VIEWS = [
  ["flagged", "Needs review"],
  ["dismissed", "Dismissed"],
  ["all", "All clicks"],
  ["reviewed", "With feedback"],
];
const EMPTY = {
  flagged: "Nothing flagged. Click links on YouTube, Reddit or Twitter and anything risky shows up here.",
  dismissed: "No dismissed links. Links you override or whitelist appear here.",
  all: "No links analyzed yet. Click a link on a supported site to get started.",
  reviewed: "You haven't given feedback yet. Mark flags as good or wrong to measure accuracy.",
};
const PLATFORMS = ["", "YouTube", "Reddit", "Twitter", "Prime"];
const MEDIA = {
  pending: "Analyzing page, images and audio…",
  error: "Deep analysis failed",
  skipped: null,
  done: null,
};
const FEEDBACK_DONE = {
  correct: "You marked this a good flag.", wrong: "You marked this a wrong flag.",
  missed: "You said this should have been flagged.", fine: "You confirmed this link is fine.",
};

function Evidence({ reason, cfg }) {
  if (!reason.evidence) return null;
  if (reason.source === "image") {
    return <span className="evidence">Strongest image: {reason.evidence === "screenshot" ? "the page screenshot" :
      <a href={reason.evidence} target="_blank" rel="noopener noreferrer">{reason.evidence.split("/").pop().slice(0, 40)}</a>}</span>;
  }
  return <q className="evidence">{reason.evidence.slice(0, 220)}{reason.evidence.length > 220 ? "…" : ""}</q>;
}

function Row({ link, cfg, act }) {
  const { id, title, anchor_text, url, final_url, host, platform, scores, reasons, status, flagged,
          created_at, media_status, media_errors, screenshot, transcript_excerpt, transcript_source,
          page_excerpt, allowed_by, feedback } = link;
  const name = title || anchor_text || final_url || url;
  const open = flagged && status === "new";
  const canTrust = !cfg.protected_hosts.some((p) => host === p || host?.endsWith("." + p));
  const best = bestScores(scores);
  const cats = Object.keys(cfg.categories).filter((k) => best[k]);
  const tone = open ? "risk" : status === "new" ? "clear" : "dismissed";

  let summary;
  if (status === "whitelisted") summary = "Skipped: this domain is whitelisted.";
  else if (allowed_by) summary = `Allowed by your rule "${allowed_by}".`;
  else if (!reasons.length && cats.length) summary = "Under every limit in the active profile.";
  else if (!reasons.length) summary = "Not analyzed: no title or text was captured.";

  return (
    <li className={`row ${tone}`}>
      <div className="row-head">
        <div>
          <a className="title" href={final_url || url} target="_blank" rel="noopener noreferrer">{name}</a>
          <div className="meta">
            {[platform && `Clicked on ${platform}`, host, ago(created_at), status === "overridden" && "overridden"]
              .filter(Boolean).join(" · ")}
          </div>
          {MEDIA[media_status] && <div className={`media-state ${media_status}`}>{MEDIA[media_status]}
            {media_status === "error" && media_errors.length > 0 && `: ${media_errors[0]}`}</div>}
        </div>
        {screenshot && (
          <a className="shot" href={BASE + screenshot} target="_blank" rel="noopener noreferrer"
             aria-label="Open page screenshot">
            <img src={BASE + screenshot} alt="" loading="lazy" />
          </a>
        )}
      </div>

      {reasons.length > 0 ? (
        <ul className="reasons">
          {reasons.map((r, i) => (
            <li key={i}><span>{reasonText(r, cfg)}</span><Evidence reason={r} cfg={cfg} /></li>
          ))}
        </ul>
      ) : <p className="why">{summary}</p>}

      {cats.length > 0 && (
        <div className="meters">
          {cats.map((k) => (
            <Meter key={k} label={cfg.categories[k].label} score={best[k].score} limit={cfg.thresholds[k]}
                   note={cfg.thresholds[k] == null ? "off in this profile" : undefined} />
          ))}
        </div>
      )}

      {(transcript_excerpt || page_excerpt) && (
        <details className="more">
          <summary>What was analyzed</summary>
          {page_excerpt && <><h4>Page text</h4><p>{page_excerpt}…</p></>}
          {transcript_excerpt && <><h4>Transcript ({transcript_source})</h4><p>{transcript_excerpt}…</p></>}
        </details>
      )}

      <div className="actions">
        {open && <button className="btn primary" onClick={() => act(api.override, id)}>Override</button>}
        {open && canTrust && <button className="btn" onClick={() => act(api.trust, id)}>Whitelist {host}</button>}
        {status === "overridden" && <button className="btn" onClick={() => act(api.restore, id)}>Restore</button>}
        <span className="spacer" />
        {feedback ? (
          <span className="fb-done">{FEEDBACK_DONE[feedback]}
            <button className="link-btn" onClick={() => act(api.clearFeedback, id)}>Undo</button></span>
        ) : flagged ? (
          <span className="fb" role="group" aria-label="Was this flag right?">
            <button className="btn ghost" onClick={() => act(api.feedback, id, "correct")}>Good flag</button>
            <button className="btn ghost" onClick={() => act(api.feedback, id, "wrong")}>Wrong flag</button>
          </span>
        ) : status !== "whitelisted" && (
          <span className="fb" role="group" aria-label="Was leaving this unflagged right?">
            <button className="btn ghost" onClick={() => act(api.feedback, id, "missed")}>Should be flagged</button>
            <button className="btn ghost" onClick={() => act(api.feedback, id, "fine")}>Looks fine</button>
          </span>
        )}
        <details className="menu">
          <summary aria-label="More actions">More</summary>
          <div>
            <button onClick={() => act(api.reanalyze, id)}>Analyze again</button>
            <button onClick={() => act(api.remove, id)}>Forget this link</button>
          </div>
        </details>
      </div>
    </li>
  );
}

export default function Review({ cfg, stats, refreshShell }) {
  const [view, setView] = useState("flagged");
  const [platform, setPlatform] = useState("");
  const [q, setQ] = useState("");
  const [links, setLinks] = useState(null);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try { setLinks(await api.links({ view, platform, q, limit: 150 })); setError(""); }
    catch (e) { setError(e.message); }
  }, [view, platform, q]);

  useEffect(() => {
    setLinks(null);
    const t0 = setTimeout(refresh, q ? 250 : 0);
    const t = setInterval(refresh, 5000);
    return () => { clearTimeout(t0); clearInterval(t); };
  }, [refresh, q]);

  useEffect(() => { api.markSeen().catch(() => {}); }, []);

  const act = async (fn, ...args) => {
    try { await fn(...args); await Promise.all([refresh(), refreshShell()]); }
    catch (e) { setError(e.message); }
  };

  return (
    <>
      <h1>Flagged links</h1>
      <p className="sub">
        {stats
          ? `${plural(stats.total, "link")} analyzed, ${stats.flagged_open} need${stats.flagged_open === 1 ? "s" : ""} your review` +
            ` under the ${stats.active_profile} profile.` +
            (stats.media_pending ? ` ${stats.media_pending} still being analyzed in depth.` : "")
          : "Links you click on YouTube, Reddit and Twitter are scored on your machine."}
      </p>

      <div className="toolbar">
        <div className="tabs" role="group" aria-label="Filter links">
          {VIEWS.map(([key, label]) => (
            <button key={key} aria-pressed={view === key} onClick={() => setView(key)}>{label}</button>
          ))}
        </div>
        <div className="filters">
          <label className="sr-only" htmlFor="plat">Platform</label>
          <select id="plat" value={platform} onChange={(e) => setPlatform(e.target.value)}>
            {PLATFORMS.map((p) => <option key={p} value={p}>{p || "All platforms"}</option>)}
          </select>
          <label className="sr-only" htmlFor="q">Search</label>
          <input id="q" type="search" placeholder="Search title or domain" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      <ErrorBox error={error} />

      {links && (links.length ? (
        <ul className="list">
          {links.map((l) => <Row key={l.id} link={l} cfg={cfg} act={act} />)}
        </ul>
      ) : <p className="empty">{q || platform ? "No links match these filters." : EMPTY[view]}</p>)}
    </>
  );
}
