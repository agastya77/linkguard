import { useCallback, useEffect, useState } from "react";
import { api } from "./api.js";
import { ErrorBox } from "./components/ui.jsx";
import Review from "./pages/Review.jsx";
import Filters from "./pages/Filters.jsx";
import Analytics from "./pages/Analytics.jsx";
import Accuracy from "./pages/Accuracy.jsx";
import Audit from "./pages/Audit.jsx";
import Report from "./pages/Report.jsx";
import Settings from "./pages/Settings.jsx";

const PAGES = [
  ["review", "Review", Review],
  ["filters", "Filters", Filters],
  ["analytics", "Analytics", Analytics],
  ["accuracy", "Accuracy", Accuracy],
  ["audit", "Bias audit", Audit],
  ["report", "Report", Report],
  ["settings", "Settings", Settings],
];

const current = () => {
  const h = location.hash.replace("#/", "").replace("#", "");
  return PAGES.some(([k]) => k === h) ? h : "review";
};

export default function App() {
  const [page, setPage] = useState(current);
  const [cfg, setCfg] = useState(null);
  const [profiles, setProfiles] = useState([]);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  const refreshShell = useCallback(async () => {
    try {
      const [c, p, s] = await Promise.all([api.config(), api.profiles(), api.stats()]);
      setCfg(c); setProfiles(p); setStats(s); setError("");
    } catch (e) { setError(e.message); }
  }, []);

  useEffect(() => {
    const onHash = () => setPage(current());
    window.addEventListener("hashchange", onHash);
    refreshShell();
    const t = setInterval(refreshShell, 5000);
    return () => { window.removeEventListener("hashchange", onHash); clearInterval(t); };
  }, [refreshShell]);

  const active = profiles.find((p) => p.is_active);
  const switchProfile = async (id) => {
    try { await api.activate(id); await refreshShell(); } catch (e) { setError(e.message); }
  };

  const Page = PAGES.find(([k]) => k === page)[2];

  return (
    <>
      <header className="top">
        <div className="top-inner">
          <a href="#/review" className="brand">LinkGuard</a>
          <nav aria-label="Sections">
            {PAGES.map(([key, label]) => (
              <a key={key} href={`#/${key}`} aria-current={page === key ? "page" : undefined}>
                {label}
                {key === "review" && stats?.flagged_open > 0 && <span className="count">{stats.flagged_open}</span>}
              </a>
            ))}
          </nav>
          {profiles.length > 0 && (
            <label className="profile-switch">
              <span>Profile</span>
              <select value={active?.id ?? ""} onChange={(e) => switchProfile(Number(e.target.value))}>
                {profiles.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </label>
          )}
        </div>
      </header>
      <main>
        <ErrorBox error={error} />
        {cfg && <Page cfg={cfg} stats={stats} profiles={profiles} refreshShell={refreshShell} />}
      </main>
    </>
  );
}
