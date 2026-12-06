# DevStudy Workspace

A local-first study and project workspace for developers and students, with a full Arabic (RTL) interface. Study plans with due dates, a Kanban project board, a code-snippet library, and a focus timer with weekly stats, all in one fast app that works offline and installs like a native app.

**[Live demo](https://e555592.github.io/devstudy-workspace/)** · **[Open the app](https://e555592.github.io/devstudy-workspace/app.html)**

![Landing page](screenshots/landing.png)

## Screenshots

| Study plan | Kanban board |
|---|---|
| ![Study plan](screenshots/app-study.png) | ![Kanban board](screenshots/app-kanban.png) |

| Code snippets | Focus timer and weekly stats |
|---|---|
| ![Code snippets](screenshots/app-snippets.png) | ![Focus timer](screenshots/app-focus.png) |

<p align="center"><img src="screenshots/app-mobile.png" alt="Mobile view" width="280" /></p>

## Features

- **Study plan:** add, edit, filter, and complete tasks with category, estimated time, and due date. Overdue tasks are highlighted and listed first, with a banner and an "overdue" filter.
- **Kanban board:** three columns with drag and drop (and move buttons for touch screens), plus edit and delete.
- **Snippet library:** save code with language and description, search instantly, copy in one click.
- **Focus timer:** 5, 25, or 50 minute sessions. Link a session to a study task and the minutes are added to that task. A chart shows the last 7 days.
- **Timer that stays accurate:** based on an end timestamp rather than ticking counters, so it is correct even when the tab is in the background. Sound and notification when a session ends.
- **Your data is yours:** export and import everything as JSON. Imports are validated and sanitized, and need confirmation before replacing data.
- **Offline and installable (PWA):** service worker, web manifest, and icons.
- **Polish:** dark and light themes, command palette (`Ctrl + K`), keyboard shortcuts (`1`-`4`, `T`, `?`), confirmation dialogs for destructive actions, first-visit welcome dialog.
- **Landing page extras:** signup and feedback forms via [Web3Forms](https://web3forms.com), privacy policy, custom 404 page, Open Graph tags, sitemap.

## Technical decisions

- **No framework and no build step.** Plain HTML, CSS, and JavaScript. The app is small enough that a framework would add weight without benefit, files are served as-is by GitHub Pages, and it stays easy to read.
- **Local-first with `localStorage`.** No account and no server, so it opens instantly and keeps user data private. The trade-off is no sync between devices, which is why export and import exist.
- **Service worker strategy.** Network-first for the app's own files so new deployments show up immediately, with the cache as an offline fallback. Google Fonts use stale-while-revalidate.
- **Safe rendering.** User text is written with `textContent` and DOM APIs, never injected as HTML. Imported JSON is validated field by field.
- **RTL from the start.** Logical CSS properties (`inline-start`/`inline-end`) and Cairo for Arabic text.
- **Design tokens.** Colors and spacing are CSS variables, so dark and light themes share the same components.
- **Accessibility basics.** Semantic elements, `aria-*` labels, and dialogs that close with Escape. A full audit (focus styles, screen readers, contrast) is still on the to-do list.

## Project structure

```
index.html            landing page
styles.css            landing page and shared styles
script.js             landing page behavior, signup and feedback forms
app.html              the application
app.css               application styles
app.js                application logic and storage
sw.js                 service worker
manifest.webmanifest  PWA manifest
privacy.html          privacy policy
404.html              custom error page
```

## Run locally

No install needed. Serve the folder with any static server (the service worker requires `http://localhost` or HTTPS, so opening the file directly will not register it):

```bash
python3 -m http.server 4173
# then open http://localhost:4173/app.html
```

## Deploy

Push to GitHub, then **Settings → Pages → Deploy from a branch → `main` / root**. The site is available at `https://<username>.github.io/<repo>/`. Paths are relative, so no configuration is needed. If you use the forms, replace the Web3Forms access key in `script.js` with your own.

## Roadmap

- Real accounts and sync across devices
- Syntax highlighting and tags for snippets
- Reminders as push notifications
- Automated tests for the storage, import, and date logic
- Full accessibility audit

## Privacy

App data stays in the browser. Only the email and chosen track from the signup form, and the text of the feedback form, are sent (through Web3Forms) to the site owner. See [privacy.html](privacy.html).

---

## نبذة بالعربي

**DevStudy Workspace** مساحة عمل للمطورين والطلاب بواجهة عربية كاملة: خطة مذاكرة بمواعيد تسليم، لوحة مشاريع Kanban، مكتبة مقتطفات أكواد، ومؤقت تركيز بإحصائيات أسبوعية.

يعمل مباشرة من المتصفح بدون حساب، وتُحفظ بياناتك على جهازك فقط، ويمكنك تصديرها واستيرادها كملف JSON. يعمل بدون إنترنت ويُثبَّت كتطبيق على الكمبيوتر والموبايل.
