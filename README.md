# Yuqin Li · 李昱嵚

[Academic homepage](https://liyuqin606-del.github.io/) and [清枫玉林](https://liyuqin606-del.github.io/blog/), a collection of Chinese essays. The site uses HTML, CSS, JavaScript and WebGL 2. The browser loads the fonts, papers and artwork from this site.

## Local preview

Use Node.js 22 and run these commands in the repository root.

```sh
npm ci --ignore-scripts
npm test
npm run build
python3 -m http.server 4180 --bind 127.0.0.1 --directory _site
```

Open [the preview](http://127.0.0.1:4180/). Append `?lang=zh` for Chinese or `?lang=en` for English. Language and theme selections persist in browser storage where available.

## Editing the homepage

- Edit both language versions in `index.html`. The build fills the `published essays` marker with the latest four published essays.
- `app.js` handles navigation, language and theme switching, the Figure 1 example, and the controls for six AI-inspired kinetic works.
- `form.js` draws the WebGL scenes. Static alternatives live in `assets/art/`. Select a figure title to read the artist’s note. The fourth work uses the 75 edges and transition counts from AuditFlow. Timing and placement are illustrative. Drag to rotate, double-click to reset, and use the expand control to open the gallery.
- `signature.js`, `motion.js` and `studies.js` control the signatures, glass surfaces and research illustrations. The diagrams illustrate research questions. The operating system’s reduced-motion setting disables automatic animation.
- `style.css`, `motion.css`, `kinetic.css` and `reading.css` cover layout, interaction, the gallery and typography. Font licenses are included alongside the font files. The essays can use the locally hosted Noto Serif SC segments for characters beyond the homepage font subset.
- The two CVs, extended paper and technical appendix live in `assets/docs/`.

## AuditFlow

The [3D paper demo](https://liyuqin606-del.github.io/auditflow/) is in `auditflow/index.html`. It includes its own nine-page paper, workflow scenes, analysis and guided walkthrough. The homepage retains the extended paper and technical appendix. Opening the demo from Figure 1 passes the current budget, workflow order and language. The 54-second 1080p video is requested only on playback.

## 清枫玉林

See [WRITING.md](WRITING.md) for the writing and preview workflow. Save Markdown posts with YAML front matter in `content/posts/`. Only posts with `published: true` appear in the public build. Keep private drafts in the ignored `content/drafts/` directory.

`tools/build.mjs` renders Markdown, KaTeX, numbered headings, tables of contents and footnotes at build time. It also generates the article list, RSS feed and sitemap. KaTeX fonts and license ship with the generated site.

## Deployment

Pushes to `main` trigger [the Pages workflow](.github/workflows/pages.yml). It installs locked dependencies, tests the blog, builds the site and publishes `_site/` to GitHub Pages. The deployment artifact excludes Markdown sources, drafts, tools and dependencies used only at build time.
