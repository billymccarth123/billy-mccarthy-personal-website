# Billy McCarthy: personal site

A single-page, scroll-driven timeline of my life. Plain HTML, CSS and JavaScript with no build step and no dependencies.

## Run it locally

```bash
cd "PERSONAL WEBSITE"
npm start
```

Then open http://localhost:3000. (Needs Node, which you already have. Opening `index.html` directly also works. The preview server in `tools/` is local only and is not deployed.)

## Edit the content

Everything is in **`data.js`**: hero lines, stats, chapters and colours, every timeline entry, contact links and the Now section. Save the file and refresh.

- **Add an entry:** copy any `{ ... }` block in `entries`, change the fields, and keep it in date order inside its chapter.
- **Tags:** `Life`, `Education`, `Sport`, `Business` or `Societies`. These drive the filter buttons.
- **Dates:** `"2024"`, `"2024-09"` or `"2024-09-01"`. Add `approx: true` to show "c." (circa).
- **Placeholders:** write `[TBC]` or `[TBC: note]` in any text. It shows on the page in the accent colour with a dashed underline, so nothing unfinished slips through.
- **Counters:** `special: { type: "counter", value: 613, label: "points", confetti: true }`.
- **Chapter colourway:** `chapters[].mood.accent` sets the small swatch on each chapter heading.
- **Hero spec sheet:** `person.spec` is a list of `[label, value]` pairs.
- **Theme:** the site is light mode only. To bring back dark, change `data-theme="light"` to `"dark"` in `index.html`.

## Add photos

1. Put the image in `photos/` (for example `photos/results-day.jpg`; landscape, under ~400 KB).
2. On the entry in `data.js`, set `photo: "photos/results-day.jpg"`.
3. The photo appears when someone opens that card.

## Deploy free on Vercel

**Option A: drag and drop (no Git)**
1. Install the CLI: `npm i -g vercel`
2. In this folder, run `vercel` and sign in when it asks.
3. Accept the defaults (framework: **Other**, no build command, output directory `./`).
4. Run `vercel --prod` to publish. You get a `*.vercel.app` URL.

**Option B: via GitHub (auto deploys on every push)**
1. Create a new GitHub repo and push this folder to it.
2. Go to vercel.com → **Add New → Project** → import the repo.
3. Framework preset: **Other**. Leave Build Command and Output Directory empty → **Deploy**.
4. Optional: **Settings → Domains** to add a custom domain.

Netlify works too: drag this folder onto app.netlify.com/drop.
