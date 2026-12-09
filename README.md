# LinkGuard

LinkGuard is a browser extension that checks the links you click on YouTube, Reddit, Twitter/X and Prime Video. If a link leads to something harmful, like hate speech, threats, explicit images or graphic violence, LinkGuard flags it. The next time you try to open it, LinkGuard warns you first.

Everything runs on your own computer. Your browsing history never leaves your machine.

Why we built it

Apps like YouTube decide what to recommend based on what you click and how long you watch. So if you click one bad video, even by accident or out of curiosity, the app thinks you liked it and shows you more of the same. Before long, your feed is full of content you never wanted.

LinkGuard helps break that cycle. It tells you which links are harmful and why, and stops you before you open them again. Fewer clicks on bad content means the app has less reason to recommend more of it.

How it works <br>
1.You click a link. The extension notices and sends it to a small program running on your computer.<br>
2.LinkGuard checks it. It looks at:<br>
  the title and description<br>
  the text on the page<br>
  the images on the page<br>
  for videos, what is said in the video (from captions, or by listening to the audio)<br>
3.It gives each link a score for things like toxicity, threats, hate speech, explicit images and violence.<br>
4.If a score is too high, the link is flagged. You can see every flagged link in the dashboard, along with the exact sentence or image that caused it.<br>
5.Next time, you get a warning before the flagged link opens, with a choice to go back or open it anyway.<br>

You're in control<br>

Profiles: pick Casual (balanced), Work (strict) or Research (only flags severe content).<br>
Sliders: make each category stricter or more relaxed.<br>
Keywords and rules: flag certain words, or always allow sites you trust.<br>
Feedback: mark flags as right or wrong, and LinkGuard suggests better settings based on your answers.<br>

The dashboard also shows charts of what got flagged, how accurate LinkGuard has been for you, and a check for whether the model is unfair to certain groups of people.
```
content.js (click / pre-click warning)  ->  background.js (queue in chrome.storage.local)
  -> POST :8000/analyze
       stage 1, in the request:  resolve redirects, title + description -> Detoxify
       stage 2, in background:   headless Chromium -> page text (Detoxify), screenshot + images (CLIP),
                                 video links -> captions or Whisper transcript (Detoxify)
  -> SQLite or PostgreSQL  (+ in-memory or Redis cache)
  -> active filter profile: limits per category, keywords, rules
  -> React dashboard on :5173
```

## What each phase added

| Phase | Roadmap item | Where it lives |
|---|---|---|
| 1 MVP | Extension manifest (Chrome/Firefox/Edge), link capture queue, Detoxify text analysis, flag list with risk scores | `extension/`, `backend/app/pipeline.py`, dashboard **Review** |
| 2 Multi-modal | Playwright screenshot + metadata, CLIP image screening (explicit imagery, graphic violence), Whisper/captions audio, caching so links aren't re-analyzed | `app/analyzers/render.py`, `render_worker.py`, `image.py`, `audio.py`, `cache.py` |
| 3 Custom filters | Preferences DB (PostgreSQL schema), per-category sliders, custom keywords, rule engine, Work / Casual / Research profiles | `app/db.py`, `app/scoring.py`, dashboard **Filters**, popup profile switcher |
| 4 Scale | Analytics dashboard, bias audit, false positive rate, transparency report, beta feedback loop that suggests new limits | `app/insights.py`, `app/audit.py`, `app/report.py`, dashboard **Analytics / Accuracy / Bias audit / Report** |

Extras: a pre-click warning when you click a link that's already flagged, URL normalization (tracking parameters like `utm_*`, `fbclid`, `si` are stripped so one page is one record), DNS-checked fetching on every redirect hop, and automatic import of your Phase 1 database.

## Setup (Windows, PowerShell)

**1. Backend** (Python 3.10+)

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt                 # text analysis: enough to run
pip install -r requirements-media.txt           # Phase 2: render, images, audio (optional)
playwright install chromium
uvicorn main:app --port 8000
```

First start downloads Detoxify (~400 MB). The first link that reaches the image stage downloads CLIP (~600 MB), and the first video without captions downloads the Whisper `base` model (~150 MB). Anything not installed is simply skipped; **Settings** in the dashboard shows what's active.

If you ran Phase 1, its `backend/linkguard.db` is imported automatically on first start (a `linkguard.db.imported` marker stops it happening twice). New data lives in `backend/data/`.

**2. Dashboard** (Node 18+)

```powershell
cd dashboard
npm install
npm run dev        # http://localhost:5173
```

**3. Extension**

- Chrome / Edge: `chrome://extensions` or `edge://extensions`, Developer mode on, Load unpacked, pick `extension`. If you loaded Phase 1, press the reload icon on the card instead.
- Firefox: copy `manifest.firefox.json` over `manifest.json`, then `about:debugging`, This Firefox, Load Temporary Add-on, pick `manifest.json`.

The popup shows analyzer status, which analyzers are running, and lets you switch filter profile.

### Optional: PostgreSQL and Redis

SQLite and an in-process cache are the defaults and are fine for one person. To use PostgreSQL (schema in `backend/schema.postgresql.sql`) and Redis:

```powershell
docker compose up -d                       # from the project root
pip install -r requirements-scale.txt
$env:DATABASE_URL="postgresql+psycopg://linkguard:linkguard@localhost:5432/linkguard"
$env:REDIS_URL="redis://localhost:6379/0"
uvicorn main:app --port 8000
```

## How flagging works

Every model writes raw scores per **source**: `text` (link text, title, description), `page` (rendered body text), `image` (screenshot and the page's largest images) and `audio` (transcript). For each category the highest score across sources counts, and the dashboard shows which source it came from with the exact passage or image.

The **active profile** then decides:

1. Whitelisted domain: never flagged.
2. Each category at or above its limit: flagged. A category can be switched off.
3. Any custom keyword found in the title, page text or transcript: flagged.
4. Rules, top to bottom. A *flag* rule adds a reason; a matching *never flag* rule clears all reasons. Rules can test domain, URL, platform, title, link text, any text (contains, regex, is one of, ...) and any category score.

Scores never depend on the profile, so switching profiles or moving a slider re-checks every link instantly without running a model. The slider panel previews how many links the new limits would flag before you save.

| Profile | Use |
|---|---|
| Casual | Balanced defaults (Phase 1 limits) |
| Work | Strict; also flags the keywords `nsfw`, `nsfl`, `18+` |
| Research | Lenient: general toxicity off, only severe content flagged |

## Accuracy and the feedback loop

On the Review page, mark flags as **Good flag** / **Wrong flag** and unflagged links as **Looks fine** / **Should be flagged**. The **Accuracy** page then reports:

- **False positive rate** = flags marked wrong / flags reviewed
- **False negative rate** = "should be flagged" / unflagged links reviewed
- **Tuning suggestions**: once you've reviewed 8+ links (2+ of each kind), for each category it tries every limit from 5% to 95% (and off), holding everything else fixed, and suggests the one with the best F1 against your labels. One click applies it.

## Bias audit

Text toxicity models are known to over-score harmless mentions of some identity groups (Dixon et al., 2018). The audit fills 10 harmless templates ("My best friend is ___.") with 32 identity terms across religion, sexual orientation, gender identity, gender, race/ethnicity, disability and age, plus neutral control terms. Since every sentence is harmless, any flag is a false positive. It reports each group's mean score versus the controls and the false-flag rate under your active profile.

## Transparency report

**Report** previews the report and downloads it as HTML, Markdown or JSON: totals, flag rate, what was flagged and from which source, per-platform rates, accuracy from feedback, filters in use, models and the latest bias audit. The **public** version contains aggregates only (no links, titles or rule names; domains only with 3+ flags).

## Tests

```powershell
cd backend
pip install -r requirements-dev.txt
python -m pytest -q
```

Tests use stub models and no network: the full API across all four phases, plus a real headless-Chromium render (skipped if Chromium isn't installed) and the CLIP tensor code on a tiny random model. To run them against PostgreSQL/Redis, set `TEST_DATABASE_URL` / `TEST_REDIS_URL` to an **empty test** database; the tests drop its tables.

## Configuration

| Variable | Default | |
|---|---|---|
| `DATABASE_URL` | SQLite in `backend/data/` | `postgresql+psycopg://...` for Postgres |
| `REDIS_URL` | empty (in-process cache) | |
| `LINKGUARD_RENDER` / `_IMAGE` / `_AUDIO` | `auto` | `0` turns a stage off, `1` requires it |
| `DETOXIFY_MODEL` | `original` | `unbiased` is trained to reduce identity bias; compare with the audit |
| `CLIP_MODEL` | `openai/clip-vit-base-patch32` | |
| `WHISPER_MODEL` | `base` | `tiny` is faster on CPU |
| `LINKGUARD_AUDIO_SECONDS` | `180` | how much audio Whisper transcribes |
| `LINKGUARD_MAX_IMAGES` | `4` | page images screened per link |

## Known limitations

- The first click on a link is analyzed after you open it; MV3 can't hold navigation for a model. The pre-click warning covers links already flagged (including ones flagged by any earlier click).
- Image scores are CLIP zero-shot prompts, not a trained NSFW classifier: expect false positives on swimwear, medical and art images. Tune the image limits per profile.
- Page text is scored per chunk and the maximum counts, so one toxic comment on a long page can flag it. The evidence quote shows which part.
- Reddit, Twitter and YouTube often block scrapers; the renderer gets further than plain HTTP, but logged-out pages can still be thin.
- YouTube audio via yt-dlp may need [Deno](https://deno.com) installed for some videos. Captions are used first, so most videos never need audio download.
- No misinformation score: none of the models measure it.
- DNS is checked before every request, but a host that changes its DNS answer between the check and the connection (DNS rebinding) isn't fully handled. Fine for local, single-user use.
- Limits are starting points: use the feedback loop to tune them.
