<div align="center">

<h1>🛡️ LinkGuard</h1>

<p><b>A browser extension that checks the links you click on YouTube, Reddit, Twitter/X and Prime Video,<br>and warns you before you open a harmful one again.</b></p>

<p>
<img src="https://img.shields.io/badge/runs-100%25%20on%20your%20computer-2E6B57" alt="Runs locally">
<img src="https://img.shields.io/badge/Chrome%20·%20Edge%20·%20Firefox-supported-4285F4" alt="Browsers">
<img src="https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white" alt="Python">
<img src="https://img.shields.io/badge/React-dashboard-61DAFB?logo=react&logoColor=black" alt="React">
</p>

<p>
<a href="#-what-it-does">What it does</a> •
<a href="#-why-we-built-it">Why</a> •
<a href="#-how-it-works">How it works</a> •
<a href="#-setup">Setup</a> •
<a href="#-good-to-know">Good to know</a>
</p>

</div>

<br>

## 🔍 What it does

If a link leads to something harmful, like **hate speech, threats, explicit images or graphic violence**, LinkGuard flags it. The next time you try to open it, LinkGuard warns you first.

> [!NOTE]
> Everything runs on your own computer. Your browsing history never leaves your machine.

<br>

## 💡 Why we built it

Apps like YouTube decide what to recommend based on what you click and how long you watch. So if you click one bad video, even by accident or out of curiosity, the app thinks you liked it and shows you more of the same.

<div align="center">
<table>
<tr>
<td align="center">🖱️<br><b>You click one<br>bad video</b></td>
<td align="center">➡️</td>
<td align="center">🤖<br><b>The app thinks<br>you liked it</b></td>
<td align="center">➡️</td>
<td align="center">📺<br><b>It recommends<br>more of it</b></td>
<td align="center">➡️</td>
<td align="center">🔁<br><b>You click<br>again</b></td>
</tr>
</table>
</div>

LinkGuard helps break that cycle. It tells you which links are harmful and why, and stops you before you open them again. **Fewer clicks on bad content means the app has less reason to recommend more of it.**

<br>

## ⚙️ How it works

<table>
<tr><td align="center"><h3>1</h3></td><td><b>You click a link.</b><br>The extension notices and sends it to a small program running on your computer.</td></tr>
<tr><td align="center"><h3>2</h3></td><td><b>LinkGuard checks it.</b><br>It looks at the <b>title and description</b>, the <b>text on the page</b>, the <b>images</b> on the page and, for videos, <b>what is said</b> in the video (from captions, or by listening to the audio).</td></tr>
<tr><td align="center"><h3>3</h3></td><td><b>It gives each link a score</b><br>for things like toxicity, threats, hate speech, explicit images and violence.</td></tr>
<tr><td align="center"><h3>4</h3></td><td><b>If a score is too high, the link is flagged.</b><br>You can see every flagged link in the dashboard, along with the exact sentence or image that caused it.</td></tr>
<tr><td align="center"><h3>5</h3></td><td><b>Next time, you get a warning</b><br>before the flagged link opens, with a choice to go back or open it anyway.</td></tr>
</table>

<br>

## 🎛️ You're in control

<table>
<tr>
<td width="25%" align="center">🗂️<br><b>Profiles</b><br><sub>Casual (balanced), Work (strict) or Research (only severe content)</sub></td>
<td width="25%" align="center">🎚️<br><b>Sliders</b><br><sub>Make each category stricter or more relaxed</sub></td>
<td width="25%" align="center">📝<br><b>Keywords and rules</b><br><sub>Flag certain words, or always allow sites you trust</sub></td>
<td width="25%" align="center">👍<br><b>Feedback</b><br><sub>Mark flags right or wrong and get better settings suggested</sub></td>
</tr>
</table>

The dashboard also shows charts of what got flagged, how accurate LinkGuard has been for you, and a check for whether the model is unfair to certain groups of people.

<br>

## 🚀 Setup

You need **Python 3.10+**, **Node.js 18+** and **Chrome, Edge or Firefox**.

**1. Download the project**

```
git clone https://github.com/<your-username>/linkguard.git
cd linkguard
```

**2. Start the backend** <sub>(the part that checks links)</sub>

```
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
pip install -r requirements-media.txt
playwright install chromium
uvicorn main:app --port 8000
```

The second install adds page, image and video checking. You can skip it, and LinkGuard will check titles and descriptions only. The first run downloads the AI models (about 1 GB), so it takes a while.

**3. Start the dashboard** <sub>(in a new terminal)</sub>

```
cd dashboard
npm install
npm run dev
```

Then open http://localhost:5173.

**4. Add the extension**

<details>
<summary><b>Chrome / Edge</b></summary>
<br>

Go to `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and choose the `extension` folder.

</details>

<details>
<summary><b>Firefox</b></summary>
<br>

Copy `manifest.firefox.json` over `manifest.json`, go to `about:debugging` → **This Firefox** → **Load Temporary Add-on**, and choose `manifest.json`.

</details>

<br>

That's it. Browse normally, and check the dashboard to see what LinkGuard found. ✅

<br>

## 🧰 Built with

<table>
<tr>
<td align="center"><b>Detoxify</b><br><sub>spots toxic text</sub></td>
<td align="center"><b>CLIP</b><br><sub>checks images</sub></td>
<td align="center"><b>Whisper</b><br><sub>turns video speech into text</sub></td>
<td align="center"><b>FastAPI</b><br><sub>backend</sub></td>
<td align="center"><b>React</b><br><sub>dashboard</sub></td>
</tr>
</table>

<br>

## ⚠️ Good to know

- The **first time** you click a new link, it opens while LinkGuard checks it. The warning protects you on **later** clicks.
- It doesn't watch the video itself, only the thumbnail, page and speech.
- Image checking can sometimes flag harmless things like swimwear or medical pictures. Use the sliders to adjust.
- It can't tell whether something is true or false (misinformation).

<br>

---

<div align="center">

Made by **Agastya Singal**, guided by **Dr. Preeti Narooka**<br>


</div>
