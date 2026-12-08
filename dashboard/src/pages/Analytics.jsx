import { useEffect, useState } from "react";
import { api } from "../api.js";
import { Bars, ErrorBox, Stat, Timeline } from "../components/ui.jsx";
import { pct } from "../util.js";

export default function Analytics() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    const load = () => api.analytics(days).then((d) => live && (setData(d), setError("")), (e) => live && setError(e.message));
    load();
    const t = setInterval(load, 15000);
    return () => { live = false; clearInterval(t); };
  }, [days]);

  const t = data?.totals;
  return (
    <>
      <h1>Analytics</h1>
      <p className="sub">What gets flagged, where it comes from, and why.</p>
      <div className="tabs" role="group" aria-label="Time range">
        {[7, 30, 90].map((d) => <button key={d} aria-pressed={days === d} onClick={() => setDays(d)}>Last {d} days</button>)}
      </div>
      <ErrorBox error={error} />
      {data && (
        <>
          <div className="stats">
            <Stat label="Links analyzed" value={t.analyzed} />
            <Stat label="Flagged" value={t.flagged} sub={`${pct(t.flag_rate, 1)} of links`} />
            <Stat label="Still to review" value={t.open} />
            <Stat label="Overridden" value={t.overridden} sub={`${pct(t.override_rate, 1)} of flags`} />
            <Stat label="False positive rate" value={pct(data.feedback.false_positive_rate, 1)}
                  sub={data.feedback.reviewed ? `from ${data.feedback.counts.correct + data.feedback.counts.wrong} reviewed flags` : "give feedback to measure"} />
          </div>

          <section className="panel">
            <h2>Per day</h2>
            <Timeline data={data.timeline} />
          </section>

          <div className="two-col">
            <section className="panel">
              <h2>Why links were flagged</h2>
              <Bars rows={data.by_category.map((c) => ({ label: c.label, value: c.count }))}
                    empty="No flags in this period." />
            </section>
            <section className="panel">
              <h2>Where the evidence came from</h2>
              <Bars rows={data.by_source.map((s) => ({ label: s.label, value: s.count }))}
                    empty="No model-based flags in this period." />
            </section>
          </div>

          <div className="two-col">
            <section className="panel">
              <h2>Flag rate by platform</h2>
              <Bars rows={data.by_platform.map((p) => ({ label: p.platform, value: p.flag_rate,
                       title: `${p.platform}: ${p.flagged} of ${p.analyzed} flagged` }))}
                    max={1} format={(v) => pct(v)} empty="No clicks in this period." />
              {data.by_platform.length > 0 && (
                <p className="hint">{data.by_platform.map((p) => `${p.platform}: ${p.flagged} of ${p.analyzed}`).join(" · ")}</p>
              )}
            </section>
            <section className="panel">
              <h2>Most-flagged domains</h2>
              <Bars rows={data.top_hosts.map((h) => ({ label: h.host, value: h.count }))} empty="No flagged domains." />
            </section>
          </div>
        </>
      )}
    </>
  );
}
