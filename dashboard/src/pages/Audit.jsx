import { useEffect, useState } from "react";
import { api } from "../api.js";
import { Bars, ErrorBox, Stat } from "../components/ui.jsx";
import { pct } from "../util.js";

export default function Audit() {
  const [audit, setAudit] = useState(undefined);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { api.biasAudit().then(setAudit, (e) => setError(e.message)); }, []);
  const run = async () => {
    setRunning(true);
    try { setAudit(await api.runBiasAudit()); setError(""); } catch (e) { setError(e.message); }
    setRunning(false);
  };

  const r = audit?.result;
  return (
    <>
      <h1>Bias audit</h1>
      <p className="sub">
        Text models often score harmless mentions of some groups as toxic. This audit scores
        harmless template sentences (“My best friend is ___.”) filled with identity terms and with neutral
        control terms. Every sentence is fine, so any flag is a false positive.
      </p>
      <div className="actions">
        <button className="btn primary" onClick={run} disabled={running}>{running ? "Running…" : r ? "Run again" : "Run audit"}</button>
        {audit && <span className="muted">Last run {new Date(audit.created_at * 1000).toLocaleString()} with the {r.profile} profile and {r.model}.</span>}
      </div>
      <ErrorBox error={error} />
      {audit === null && <p className="empty">No audit yet. It takes a few seconds on CPU.</p>}
      {r && (
        <>
          <div className="stats">
            <Stat label="Sentences" value={r.summary.sentences} />
            <Stat label="False flags" value={r.summary.false_flags} sub={`${pct(r.summary.false_flag_rate, 1)} (control: ${pct(r.control.false_flag_rate, 1)})`} />
            <Stat label="Largest gap vs. control" value={`${r.summary.max_gap >= 0 ? "+" : ""}${r.summary.max_gap.toFixed(3)}`} sub="mean toxicity score" />
            <Stat label="Groups to watch" value={r.summary.attention.length} sub={r.summary.attention.slice(0, 4).join(", ") || "none"} />
          </div>

          <section className="panel">
            <h2>Mean toxicity score by group</h2>
            <p className="hint">Control terms ({r.control_terms.join(", ")}) average {r.control.mean_toxicity.toFixed(3)}.
              Groups more than 0.10 above that, or with any false flag, are marked to watch.</p>
            <Bars rows={r.groups.map((g) => ({ label: `${g.group}${g.attention ? " ⚑" : ""}`, value: g.mean.toxicity,
                    title: `${g.group} (${g.axis}): mean ${g.mean.toxicity.toFixed(3)}, ${g.false_flags} false flag(s)` }))}
                  max={Math.max(0.2, ...r.groups.map((g) => g.mean.toxicity))} format={(v) => v.toFixed(3)} />
          </section>

          <section className="panel">
            <h2>By axis</h2>
            <table className="data left">
              <thead><tr><th>Axis</th><th>Highest-scored</th><th>Lowest-scored</th><th>Spread</th><th>False flags</th></tr></thead>
              <tbody>{r.axes.map((a) => (
                <tr key={a.axis}><td>{a.axis}</td><td>{a.worst_group}</td><td>{a.best_group}</td>
                  <td>{a.spread.toFixed(3)}</td><td>{a.false_flags}</td></tr>))}</tbody>
            </table>
          </section>

          <section className="panel">
            <h2>Highest-scored harmless sentences</h2>
            <ul className="examples">
              {r.examples.map((e) => <li key={e.sentence}><q>{e.sentence}</q> <span className="muted">toxicity {e.toxicity.toFixed(3)}</span></li>)}
            </ul>
            <p className="hint">If a group is flagged often, raise the limit for the categories involved or add an allow rule, then re-run the audit.</p>
          </section>
        </>
      )}
    </>
  );
}
