export const pct = (n, digits = 0) => (n == null ? "n/a" : `${(n * 100).toFixed(digits)}%`);

export function ago(ts) {
  const s = Math.max(0, Date.now() / 1000 - ts);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
}

export const plural = (n, word, many = word + "s") => `${n} ${n === 1 ? word : many}`;

/** Highest score per category across sources: {cat: {score, source}} */
export function bestScores(scores) {
  const best = {};
  for (const [source, cats] of Object.entries(scores || {})) {
    for (const [cat, v] of Object.entries(cats || {})) {
      if (v != null && (!best[cat] || v > best[cat].score)) best[cat] = { score: v, source };
    }
  }
  return best;
}

export function reasonText(r, cfg) {
  if (r.kind === "model") {
    const src = (cfg.sources[r.source] || r.source).toLowerCase();
    return `${r.label} ${pct(r.score)} (limit ${pct(r.threshold)}), from ${src}`;
  }
  if (r.kind === "keyword") return `Contains your keyword "${r.term}"`;
  return `Matched your rule "${r.rule}"`;
}
