import { useState } from "react";
import { pct } from "../util.js";

export function Meter({ label, score, limit, note }) {
  const off = limit == null;
  const over = !off && score >= limit;
  return (
    <div className={"meter" + (over ? " over" : "")}>
      <div className="meter-head">
        <span>{label}</span>
        <span>{pct(score)}</span>
      </div>
      <div className="track" role="meter" aria-label={`${label}${off ? ", category off" : `, limit ${pct(limit)}`}`}
           aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(score * 100)}>
        <div className="fill" style={{ width: pct(score) }} />
        {!off && <div className="limit" style={{ left: pct(limit) }} title={`Limit ${pct(limit)}`} />}
      </div>
      {note && <div className="meter-note">{note}</div>}
    </div>
  );
}

export function Stat({ label, value, sub }) {
  return (
    <div className="stat">
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

/** Horizontal bars, one series. rows = [{label, value, title?}] */
export function Bars({ rows, format = (v) => v, max, empty = "Nothing yet." }) {
  if (!rows.length) return <p className="empty small">{empty}</p>;
  const top = max ?? Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="bars">
      {rows.map((r) => (
        <li key={r.label} title={r.title || `${r.label}: ${format(r.value)}`}>
          <span className="bar-label">{r.label}</span>
          <span className="bar-track"><span className="bar-fill" style={{ width: `${(r.value / top) * 100}%` }} /></span>
          <span className="bar-value">{format(r.value)}</span>
        </li>
      ))}
    </ul>
  );
}

/** Daily bars: analyzed (neutral) with the flagged share drawn inside it. */
export function Timeline({ data }) {
  const [hover, setHover] = useState(null);
  const W = 720, H = 180, padL = 30, padB = 22, padT = 10;
  const max = Math.max(4, ...data.map((d) => d.analyzed));
  const step = (W - padL) / data.length;
  const bw = Math.max(2, Math.min(18, step - 2));
  const y = (v) => padT + (H - padT - padB) * (1 - v / max);
  const ticks = [0, Math.round(max / 2), max];
  const label = (d) => new Date(d + "T00:00:00").toLocaleDateString(undefined, { day: "numeric", month: "short" });
  const every = Math.ceil(data.length / 8);
  const h = hover != null ? data[hover] : null;

  return (
    <figure className="timeline">
      <div className="legend" aria-hidden="true">
        <span><i className="sw sw-neutral" />Analyzed</span>
        <span><i className="sw sw-risk" />Flagged</span>
      </div>
      <div className="chart-wrap">
        <svg viewBox={`0 0 ${W} ${H}`} role="img"
             aria-label={`Links analyzed and flagged per day over ${data.length} days`}
             onMouseLeave={() => setHover(null)}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={padL} x2={W} y1={y(t)} y2={y(t)} className="grid" />
              <text x={padL - 6} y={y(t) + 4} className="axis" textAnchor="end">{t}</text>
            </g>
          ))}
          {data.map((d, i) => {
            const x = padL + i * step + (step - bw) / 2;
            return (
              <g key={d.day} onMouseEnter={() => setHover(i)}>
                <rect x={padL + i * step} y={padT} width={step} height={H - padT - padB} fill="transparent" />
                {d.analyzed > 0 && <rect x={x} y={y(d.analyzed)} width={bw} height={y(0) - y(d.analyzed)} rx="2" className="bar-neutral" />}
                {d.flagged > 0 && <rect x={x} y={y(d.flagged)} width={bw} height={y(0) - y(d.flagged)} rx="2" className="bar-risk" />}
                {i % every === 0 && <text x={x + bw / 2} y={H - 6} className="axis" textAnchor="middle">{label(d.day)}</text>}
                {hover === i && <rect x={x - 2} y={padT} width={bw + 4} height={H - padT - padB} className="hover-band" />}
              </g>
            );
          })}
        </svg>
        {h && (
          <div className="tip" style={{ left: `${((padL + hover * step + step / 2) / W) * 100}%` }}>
            <strong>{label(h.day)}</strong>
            <span>{h.analyzed} analyzed</span>
            <span>{h.flagged} flagged</span>
          </div>
        )}
      </div>
      <details className="table-view">
        <summary>Show as table</summary>
        <table><thead><tr><th>Day</th><th>Analyzed</th><th>Flagged</th></tr></thead>
          <tbody>{data.filter((d) => d.analyzed).map((d) => (
            <tr key={d.day}><td>{label(d.day)}</td><td>{d.analyzed}</td><td>{d.flagged}</td></tr>))}</tbody>
        </table>
      </details>
    </figure>
  );
}

export function ErrorBox({ error }) {
  return error ? <div className="error" role="alert">{error}</div> : null;
}
