import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../api.js";
import { ErrorBox } from "../components/ui.jsx";
import { pct, plural } from "../util.js";

function Sliders({ profile, cfg, onSaved, setError }) {
  const [draft, setDraft] = useState(profile.thresholds);
  const [preview, setPreview] = useState(null);
  const dirty = JSON.stringify(draft) !== JSON.stringify(profile.thresholds);
  const timer = useRef();

  useEffect(() => { setDraft(profile.thresholds); }, [profile.id, JSON.stringify(profile.thresholds)]);

  useEffect(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try { setPreview(await api.preview(profile.id, draft)); } catch (e) { setError(e.message); }
    }, 300);
    return () => clearTimeout(timer.current);
  }, [JSON.stringify(draft), profile.id]);

  const save = async () => {
    try { await api.updateProfile(profile.id, { thresholds: draft }); onSaved(); } catch (e) { setError(e.message); }
  };

  const groups = [["text", "Text, page body and audio transcripts"], ["image", "Screenshots and images"]];

  return (
    <section className="panel">
      <h2>Limits per category</h2>
      <p className="hint">A link is flagged when any category scores at or above its limit. Lower means stricter.</p>
      {groups.map(([modality, title]) => (
        <fieldset key={modality} className="sliders">
          <legend>{title}</legend>
          {Object.entries(cfg.categories).filter(([, c]) => c.modality === modality).map(([k, c]) => {
            const v = draft[k];
            const on = v != null;
            return (
              <div className={"slider" + (on ? "" : " off")} key={k}>
                <label className="switch">
                  <input type="checkbox" checked={on}
                         onChange={(e) => setDraft({ ...draft, [k]: e.target.checked ? c.default : null })} />
                  <span>{c.label}</span>
                </label>
                <input type="range" min="0.05" max="0.95" step="0.05" value={on ? v : c.default} disabled={!on}
                       aria-label={`${c.label} limit`}
                       onChange={(e) => setDraft({ ...draft, [k]: Number(e.target.value) })} />
                <output>{on ? pct(v) : "Off"}</output>
              </div>
            );
          })}
        </fieldset>
      ))}
      <div className="preview-line" aria-live="polite">
        {preview && (dirty
          ? <>These limits would flag <strong>{plural(preview.would_flag, "link")}</strong> (now {preview.currently_flagged}).
              {preview.newly_flagged.length > 0 && <> Newly flagged: {preview.newly_flagged.map((l) => l.host).join(", ")}.</>}
              {preview.cleared.length > 0 && <> Cleared: {preview.cleared.map((l) => l.host).join(", ")}.</>}</>
          : profile.is_active ? <>{plural(preview.would_flag, "link")} currently flagged with these limits.</>
          : <>Switching to this profile would flag {plural(preview.would_flag, "link")} (now {preview.currently_flagged}).</>)}
      </div>
      <div className="actions">
        <button className="btn primary" disabled={!dirty} onClick={save}>Save limits</button>
        <button className="btn" disabled={!dirty} onClick={() => setDraft(profile.thresholds)}>Discard changes</button>
      </div>
    </section>
  );
}

function Keywords({ profile, onSaved, setError }) {
  const [term, setTerm] = useState("");
  const [whole, setWhole] = useState(true);
  const add = async (e) => {
    e.preventDefault();
    if (!term.trim()) return;
    try { await api.addKeyword(profile.id, { term, whole_word: whole }); setTerm(""); onSaved(); }
    catch (err) { setError(err.message); }
  };
  return (
    <section className="panel">
      <h2>Custom keywords</h2>
      <p className="hint">Flag any link whose title, page text or transcript contains one of these. Not case sensitive.</p>
      {profile.keywords.length > 0 ? (
        <ul className="chips">
          {profile.keywords.map((k) => (
            <li key={k.id}>{k.term}{!k.whole_word && <small> (anywhere)</small>}
              <button aria-label={`Remove keyword ${k.term}`}
                      onClick={() => api.deleteKeyword(k.id).then(onSaved, (e) => setError(e.message))}>×</button></li>
          ))}
        </ul>
      ) : <p className="empty small">No keywords in this profile.</p>}
      <form className="inline-form" onSubmit={add}>
        <label className="sr-only" htmlFor="kw">Keyword</label>
        <input id="kw" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="e.g. giveaway" maxLength={120} />
        <label className="check"><input type="checkbox" checked={whole} onChange={(e) => setWhole(e.target.checked)} /> Whole word only</label>
        <button className="btn">Add keyword</button>
      </form>
    </section>
  );
}

const blankRule = () => ({ name: "", action: "flag", match: "all", enabled: true,
  conditions: [{ field: "host", op: "domain", value: "" }] });

function RuleEditor({ cfg, initial, onSubmit, onCancel }) {
  const [rule, setRule] = useState(initial);
  const set = (patch) => setRule({ ...rule, ...patch });
  const setCond = (i, patch) => set({ conditions: rule.conditions.map((c, j) => (i === j ? { ...c, ...patch } : c)) });
  const opsFor = (field) => (cfg.rule_fields[field].type === "number" ? cfg.num_ops : cfg.text_ops);

  return (
    <form className="rule-editor" onSubmit={(e) => { e.preventDefault(); onSubmit(rule); }}>
      <div className="grid2">
        <label>Rule name<input required value={rule.name} maxLength={120} onChange={(e) => set({ name: e.target.value })}
                               placeholder="e.g. Trust my university forum" /></label>
        <label>When it matches
          <select value={rule.action} onChange={(e) => set({ action: e.target.value })}>
            <option value="flag">Flag the link</option>
            <option value="allow">Never flag the link</option>
          </select>
        </label>
      </div>
      <label className="match">Match
        <select value={rule.match} onChange={(e) => set({ match: e.target.value })}>
          <option value="all">all conditions</option>
          <option value="any">any condition</option>
        </select>
      </label>
      {rule.conditions.map((c, i) => (
        <div className="cond" key={i}>
          <select aria-label="Field" value={c.field} onChange={(e) => {
            const field = e.target.value;
            const num = cfg.rule_fields[field].type === "number";
            setCond(i, { field, op: num ? "gte" : "contains", value: num ? "0.5" : "" });
          }}>
            {Object.entries(cfg.rule_fields).map(([k, f]) => <option key={k} value={k}>{f.label}</option>)}
          </select>
          <select aria-label="Operator" value={c.op} onChange={(e) => setCond(i, { op: e.target.value })}>
            {Object.entries(opsFor(c.field)).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          {cfg.rule_fields[c.field].type === "number"
            ? <input aria-label="Value" type="number" min="0" max="1" step="0.05" required value={c.value}
                     onChange={(e) => setCond(i, { value: e.target.value })} />
            : <input aria-label="Value" required value={c.value} maxLength={300}
                     onChange={(e) => setCond(i, { value: e.target.value })} />}
          <button type="button" className="link-btn" disabled={rule.conditions.length === 1}
                  onClick={() => set({ conditions: rule.conditions.filter((_, j) => j !== i) })}>Remove</button>
        </div>
      ))}
      <div className="actions">
        <button type="button" className="btn ghost" disabled={rule.conditions.length >= 12}
                onClick={() => set({ conditions: [...rule.conditions, { field: "content", op: "contains", value: "" }] })}>
          Add condition</button>
        <span className="spacer" />
        <button type="button" className="btn" onClick={onCancel}>Cancel</button>
        <button className="btn primary">Save rule</button>
      </div>
    </form>
  );
}

function describe(c, cfg) {
  const f = cfg.rule_fields[c.field];
  const op = (f.type === "number" ? cfg.num_ops : cfg.text_ops)[c.op];
  return `${f.label} ${op} ${f.type === "number" ? pct(Number(c.value)) : `"${c.value}"`}`;
}

function Rules({ profile, cfg, onSaved, setError }) {
  const [editing, setEditing] = useState(null); // null | "new" | rule id
  const run = (p) => p.then(() => { setEditing(null); onSaved(); }, (e) => setError(e.message));
  const toBody = (r) => ({ name: r.name, action: r.action, match: r.match, enabled: r.enabled,
    conditions: r.conditions.map((c) => ({ ...c, value: String(c.value) })) });

  return (
    <section className="panel">
      <h2>Rules</h2>
      <p className="hint">Checked top to bottom after the limits and keywords. A matching “never flag” rule clears every other reason.</p>
      {profile.rules.length > 0 ? (
        <ol className="rules">
          {profile.rules.map((r, i) => editing === r.id ? (
            <li key={r.id}><RuleEditor cfg={cfg} initial={r} onCancel={() => setEditing(null)}
                                       onSubmit={(nr) => run(api.updateRule(r.id, toBody(nr)))} /></li>
          ) : (
            <li key={r.id} className={r.enabled ? "" : "disabled"}>
              <div className="rule-main">
                <strong>{r.name}</strong>
                <span className={`tag ${r.action}`}>{r.action === "allow" ? "Never flag" : "Flag"}</span>
                <p>{r.match === "all" ? "If all of: " : "If any of: "}{r.conditions.map((c) => describe(c, cfg)).join("; ")}</p>
              </div>
              <div className="rule-actions">
                <label className="check"><input type="checkbox" checked={r.enabled}
                  onChange={(e) => run(api.updateRule(r.id, toBody({ ...r, enabled: e.target.checked })))} /> On</label>
                <button className="link-btn" disabled={i === 0} aria-label={`Move ${r.name} up`} onClick={() => run(api.moveRule(r.id, "up"))}>Up</button>
                <button className="link-btn" disabled={i === profile.rules.length - 1} aria-label={`Move ${r.name} down`} onClick={() => run(api.moveRule(r.id, "down"))}>Down</button>
                <button className="link-btn" onClick={() => setEditing(r.id)}>Edit</button>
                <button className="link-btn" onClick={() => run(api.deleteRule(r.id))}>Delete</button>
              </div>
            </li>
          ))}
        </ol>
      ) : <p className="empty small">No rules in this profile.</p>}
      {editing === "new"
        ? <RuleEditor cfg={cfg} initial={blankRule()} onCancel={() => setEditing(null)}
                      onSubmit={(r) => run(api.addRule(profile.id, toBody(r)))} />
        : <button className="btn" onClick={() => setEditing("new")}>New rule</button>}
    </section>
  );
}

export default function Filters({ cfg, profiles, refreshShell }) {
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");
  const [newName, setNewName] = useState("");
  const profile = useMemo(
    () => profiles.find((p) => p.id === selected) || profiles.find((p) => p.is_active) || profiles[0],
    [profiles, selected]);

  const saved = () => { setError(""); refreshShell(); };
  const create = async (e) => {
    e.preventDefault();
    try {
      const p = await api.createProfile({ name: newName, copy_from: profile?.id });
      setNewName(""); setSelected(p.id); saved();
    } catch (err) { setError(err.message); }
  };

  if (!profile) return null;
  return (
    <>
      <h1>Filters</h1>
      <p className="sub">Profiles bundle limits, keywords and rules. Switch profiles to match what you're doing; every link is re-checked instantly without re-running the models.</p>
      <ErrorBox error={error} />

      <div className="profile-cards" role="list">
        {profiles.map((p) => (
          <div role="listitem" key={p.id} className={"pcard" + (p.id === profile.id ? " selected" : "")}>
            <button className="pcard-main" onClick={() => setSelected(p.id)} aria-pressed={p.id === profile.id}>
              <strong>{p.name}</strong>
              <span>{p.description || `${plural(p.keywords.length, "keyword")}, ${plural(p.rules.length, "rule")}`}</span>
            </button>
            {p.is_active ? <span className="tag active">Active</span>
              : <button className="btn small" onClick={() => api.activate(p.id).then(saved, (e) => setError(e.message))}>Use</button>}
          </div>
        ))}
        <form className="pcard new" onSubmit={create}>
          <label htmlFor="np">New profile, copied from {profile.name}</label>
          <div className="inline-form">
            <input id="np" required value={newName} maxLength={60} onChange={(e) => setNewName(e.target.value)} placeholder="Name" />
            <button className="btn small">Create</button>
          </div>
        </form>
      </div>

      <div className="editor-head">
        <h2 className="big">{profile.name}{profile.is_active && <span className="tag active">Active</span>}</h2>
        {!profile.is_active && (
          <button className="link-btn" onClick={() => api.deleteProfile(profile.id)
            .then(() => { setSelected(null); saved(); }, (e) => setError(e.message))}>Delete profile</button>
        )}
      </div>
      <Sliders profile={profile} cfg={cfg} onSaved={saved} setError={setError} />
      <Keywords profile={profile} onSaved={saved} setError={setError} />
      <Rules profile={profile} cfg={cfg} onSaved={saved} setError={setError} />
    </>
  );
}
