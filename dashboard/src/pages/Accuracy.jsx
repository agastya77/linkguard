import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";
import { ErrorBox, Stat } from "../components/ui.jsx";
import { pct } from "../util.js";

const thr = (v) => (v == null ? "Off" : pct(v));

export default function Accuracy({ refreshShell }) {
  const [data, setData] = useState(null);
  const [tune, setTune] = useState(null);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    try {
      const [a, t] = await Promise.all([api.analytics(90), api.tuning()]);
      setData(a); setTune(t); setError("");
    } catch (e) { setError(e.message); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const apply = async (c) => {
    try {
      const r = await api.applyTuning(c.category, c.suggested);
      setMsg(`${c.label} limit set to ${thr(c.suggested)}. ${r.changed} link verdict${r.changed === 1 ? "" : "s"} changed.`);
      await load(); refreshShell();
    } catch (e) { setError(e.message); }
  };

  const fb = data?.feedback;
  return (
    <>
      <h1>Accuracy</h1>
      <p className="sub">Measured from your feedback on the Review page (last 90 days). Mark flags as good or wrong, and unflagged links as fine or missed.</p>
      <ErrorBox error={error} />
      {msg && <div className="note" role="status">{msg}</div>}
      {fb && (
        <>
          <div className="stats">
            <Stat label="False positive rate" value={pct(fb.false_positive_rate, 1)} sub="flags you marked wrong" />
            <Stat label="Precision" value={pct(fb.precision, 1)} sub="flags you marked good" />
            <Stat label="False negative rate" value={pct(fb.false_negative_rate, 1)} sub="unflagged links you said were risky" />
            <Stat label="Links reviewed" value={fb.reviewed} />
          </div>
          <section className="panel">
            <h2>Feedback by week</h2>
            {data.feedback_weekly.length ? (
              <table className="data">
                <thead><tr><th>Week of</th><th>Good</th><th>Wrong</th><th>Missed</th><th>Fine</th><th>False positive rate</th></tr></thead>
                <tbody>
                  {data.feedback_weekly.map((w) => (
                    <tr key={w.week}>
                      <td>{new Date(w.week + "T00:00:00").toLocaleDateString(undefined, { day: "numeric", month: "short" })}</td>
                      <td>{w.counts.correct}</td><td>{w.counts.wrong}</td><td>{w.counts.missed}</td><td>{w.counts.fine}</td>
                      <td>{pct(w.false_positive_rate, 1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <p className="empty small">No feedback yet.</p>}
          </section>
        </>
      )}

      {tune && (
        <section className="panel">
          <h2>Tune limits from feedback</h2>
          {!tune.ready ? (
            <p className="hint">Not enough feedback yet: {tune.labeled} reviewed ({tune.positive} risky, {tune.negative} fine). {tune.needs}</p>
          ) : (
            <>
              <p className="hint">
                For each category, the limit that best matches your {tune.labeled} reviewed links (by F1 score), with
                everything else in the {tune.profile} profile unchanged. Overall now: precision {pct(tune.current.precision)},
                recall {pct(tune.current.recall)}.
              </p>
              <table className="data">
                <thead><tr><th>Category</th><th>Current</th><th>F1 now</th><th>Suggested</th><th>F1 then</th><th></th></tr></thead>
                <tbody>
                  {tune.categories.map((c) => (
                    <tr key={c.category}>
                      <td>{c.label}<small className="muted"> ({c.scored_links} scored)</small></td>
                      <td>{thr(c.current)}</td>
                      <td>{c.current_metrics.f1.toFixed(2)}</td>
                      <td>{c.worth_changing ? <strong>{thr(c.suggested)}</strong> : thr(c.suggested)}</td>
                      <td>{c.suggested_metrics.f1.toFixed(2)}</td>
                      <td>{c.worth_changing ? <button className="btn small" onClick={() => apply(c)}>Apply</button>
                        : <span className="muted">Keep</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </section>
      )}
    </>
  );
}
