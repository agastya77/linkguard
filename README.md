<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>LinkGuard</title>
<style>
  :root {
    --ink: #14201C;
    --muted: #52625C;
    --bg: #F4F6F5;
    --card: #FFFFFF;
    --line: #DDE4E0;
    --accent: #2E6B57;
    --accent-soft: #E3EFEA;
    --warn: #C2301A;
    --code-bg: #14201C;
    --code-ink: #DDE4E0;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: var(--bg);
    color: var(--ink);
    font: 17px/1.65 "Segoe UI", system-ui, -apple-system, sans-serif;
  }
  .wrap { max-width: 760px; margin: 0 auto; padding: 0 20px 64px; }

  header {
    background: var(--ink);
    color: #F4F6F5;
    padding: 56px 20px 48px;
    text-align: center;
  }
  header .logo { font-size: 48px; line-height: 1; }
  header h1 { margin: 12px 0 10px; font-size: 40px; letter-spacing: -0.5px; }
  header p { margin: 0 auto; max-width: 600px; color: #C9D3CE; font-size: 18px; }
  .pill {
    display: inline-block; margin-top: 20px; padding: 6px 14px;
    border: 1px solid #3C4E47; border-radius: 999px; font-size: 14px; color: #C9D3CE;
  }

  section { margin-top: 44px; }
  h2 { font-size: 26px; margin: 0 0 14px; letter-spacing: -0.3px; }
  h3 { font-size: 18px; margin: 26px 0 8px; }
  p { margin: 0 0 14px; }
  strong { font-weight: 600; }

  .card {
    background: var(--card); border: 1px solid var(--line); border-radius: 10px;
    padding: 22px 24px; margin-top: 16px;
  }
  .note {
    background: var(--accent-soft); border-left: 4px solid var(--accent);
    border-radius: 6px; padding: 14px 18px; margin: 18px 0 0;
  }

  .loop {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: center;
    gap: 8px; margin: 18px 0 6px; font-size: 15px;
  }
  .loop span {
    background: var(--card); border: 1px solid var(--line); border-radius: 8px; padding: 8px 12px;
  }
  .loop .arrow { border: none; background: none; padding: 0; color: var(--muted); }
  .loop .bad { border-color: #E8B4AA; background: #FBEDEA; }

  ol.steps { list-style: none; padding: 0; margin: 0; counter-reset: s; }
  ol.steps > li {
    counter-increment: s; position: relative; padding: 0 0 18px 52px;
  }
  ol.steps > li::before {
    content: counter(s); position: absolute; left: 0; top: 0;
    width: 34px; height: 34px; border-radius: 50%;
    background: var(--ink); color: #F4F6F5; font-weight: 600;
    display: grid; place-items: center; font-size: 15px;
  }
  ol.steps ul { margin: 6px 0 0; padding-left: 20px; }

  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 12px; margin-top: 16px; }
  .grid .card { margin: 0; padding: 18px 20px; }
  .grid h3 { margin: 0 0 6px; font-size: 17px; }
  .grid p { margin: 0; color: var(--muted); font-size: 15px; }

  pre {
    background: var(--code-bg); color: var(--code-ink); border-radius: 8px;
    padding: 14px 18px; overflow-x: auto; font: 14px/1.6 Consolas, "Cascadia Mono", monospace; margin: 8px 0 14px;
  }
  code { font-family: Consolas, "Cascadia Mono", monospace; font-size: 0.9em; background: var(--line); padding: 1px 6px; border-radius: 4px; }
  pre code { background: none; padding: 0; font-size: inherit; }

  ul.plain { padding-left: 20px; margin: 0; }
  ul.plain li { margin-bottom: 8px; }
  ul.warn li::marker { color: var(--warn); }

  a { color: var(--accent); }
  footer { margin-top: 56px; padding-top: 22px; border-top: 1px solid var(--line); color: var(--muted); font-size: 15px; text-align: center; }
</style>
</head>
<body>

<header>
  <div class="logo">🛡️</div>
  <h1>LinkGuard</h1>
  <p>A browser extension that checks the links you click on YouTube, Reddit, Twitter/X and Prime Video, and warns you before you open a harmful one again.</p>
  <div class="pill">Runs 100% on your own computer</div>
</header>

<div class="wrap">

  <section>
    <h2>What it does</h2>
    <p>If a link leads to something harmful, like <strong>hate speech, threats, explicit images or graphic violence</strong>, LinkGuard flags it. The next time you try to open it, LinkGuard warns you first.</p>
    <div class="note">Everything runs on your own computer. Your browsing history never leaves your machine.</div>
  </section>

  <section>
    <h2>Why we built it</h2>
    <p>Apps like YouTube decide what to recommend based on what you click and how long you watch. So if you click one bad video, even by accident or out of curiosity, the app thinks you liked it and shows you more of the same.</p>
    <div class="loop">
      <span class="bad">You click one bad video</span><span class="arrow">→</span>
      <span>The app thinks you liked it</span><span class="arrow">→</span>
      <span class="bad">It recommends more</span><span class="arrow">→</span>
      <span>You click again</span>
    </div>
    <p>LinkGuard helps break that cycle. It tells you which links are harmful and why, and stops you before you open them again. <strong>Fewer clicks on bad content means the app has less reason to recommend more of it.</strong></p>
  </section>

  <section>
    <h2>How it works</h2>
    <div class="card">
      <ol class="steps">
        <li><strong>You click a link.</strong> The extension notices and sends it to a small program running on your computer.</li>
        <li><strong>LinkGuard checks it.</strong> It looks at:
          <ul>
            <li>the title and description</li>
            <li>the text on the page</li>
            <li>the images on the page</li>
            <li>for videos, what is said in the video (from captions, or by listening to the audio)</li>
          </ul>
        </li>
        <li><strong>It gives each link a score</strong> for things like toxicity, threats, hate speech, explicit images and violence.</li>
        <li><strong>If a score is too high, the link is flagged.</strong> You can see every flagged link in the dashboard, along with the exact sentence or image that caused it.</li>
        <li style="padding-bottom:0"><strong>Next time, you get a warning</strong> before the flagged link opens, with a choice to go back or open it anyway.</li>
      </ol>
    </div>
  </section>

  <section>
    <h2>You're in control</h2>
    <div class="grid">
      <div class="card"><h3>Profiles</h3><p>Pick Casual (balanced), Work (strict) or Research (only flags severe content).</p></div>
      <div class="card"><h3>Sliders</h3><p>Make each category stricter or more relaxed.</p></div>
      <div class="card"><h3>Keywords and rules</h3><p>Flag certain words, or always allow sites you trust.</p></div>
      <div class="card"><h3>Feedback</h3><p>Mark flags as right or wrong, and LinkGuard suggests better settings based on your answers.</p></div>
    </div>
    <p style="margin-top:16px">The dashboard also shows charts of what got flagged, how accurate LinkGuard has been for you, and a check for whether the model is unfair to certain groups of people.</p>
  </section>

  <section>
    <h2>Setup</h2>
    <p>You need <strong>Python 3.10+</strong>, <strong>Node.js 18+</strong> and <strong>Chrome, Edge or Firefox</strong>.</p>

    <h3>1. Download the project</h3>
<pre><code>git clone https://github.com/&lt;your-username&gt;/linkguard.git
cd linkguard</code></pre>

    <h3>2. Start the backend <span style="font-weight:400;color:var(--muted)">(the part that checks links)</span></h3>
<pre><code>cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
pip install -r requirements-media.txt
playwright install chromium
uvicorn main:app --port 8000</code></pre>
    <p>The second install adds page, image and video checking. You can skip it, and LinkGuard will check titles and descriptions only. The first run downloads the AI models (about 1 GB), so it takes a while.</p>

    <h3>3. Start the dashboard <span style="font-weight:400;color:var(--muted)">(in a new terminal)</span></h3>
<pre><code>cd dashboard
npm install
npm run dev</code></pre>
    <p>Then open <a href="http://localhost:5173">http://localhost:5173</a>.</p>

    <h3>4. Add the extension</h3>
    <ul class="plain">
      <li><strong>Chrome / Edge:</strong> go to <code>chrome://extensions</code>, turn on <strong>Developer mode</strong>, click <strong>Load unpacked</strong> and choose the <code>extension</code> folder.</li>
      <li><strong>Firefox:</strong> copy <code>manifest.firefox.json</code> over <code>manifest.json</code>, go to <code>about:debugging</code> → <strong>This Firefox</strong> → <strong>Load Temporary Add-on</strong>, and choose <code>manifest.json</code>.</li>
    </ul>
    <div class="note">That's it. Browse normally, and check the dashboard to see what LinkGuard found.</div>
  </section>

  <section>
    <h2>Built with</h2>
    <div class="grid">
      <div class="card"><h3>Detoxify</h3><p>Spots toxic text</p></div>
      <div class="card"><h3>CLIP</h3><p>Checks images</p></div>
      <div class="card"><h3>Whisper</h3><p>Turns video speech into text</p></div>
      <div class="card"><h3>FastAPI + React</h3><p>Backend and dashboard</p></div>
    </div>
  </section>

  <section>
    <h2>Good to know</h2>
    <ul class="plain warn">
      <li>The <strong>first time</strong> you click a new link, it opens while LinkGuard checks it. The warning protects you on <strong>later</strong> clicks.</li>
      <li>It doesn't watch the video itself, only the thumbnail, page and speech.</li>
      <li>Image checking can sometimes flag harmless things like swimwear or medical pictures. Use the sliders to adjust.</li>
      <li>It can't tell whether something is true or false (misinformation).</li>
    </ul>
  </section>

  <footer>
    Made by <strong>Agastya Singal</strong> and <strong>Suhail Hassan</strong>, guided by <strong>Dr. Preeti Narooka</strong>,<br>
    as our PBL-III project at Manipal University Jaipur.
  </footer>

</div>
</body>
</html>
