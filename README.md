# Two-Hour Contributor

**Find an open-source contribution that fits the time you actually have.**

Two-Hour Contributor is a free, no-login web tool for people who want to contribute to open source but are not sure where to start. Answer four short questions about your skills, free time, interests, and goal. The tool returns three realistic contribution paths — such as fixing a broken documentation link, triaging a bug report, translating a few strings, or adding a test — each with a short checklist, an honest time estimate, and a link to find relevant issues on GitHub.

**Live demo:** <https://ajith-h-acharya.github.io/sosc-challenge-2/>

Built for **SOSC Challenge 2**.

---

## The problem

Open source needs more than code. Documentation fixes, bug reproduction, setup testing, translations, accessibility reports, and small CSS changes all move projects forward. Yet many beginners:

- assume contributing means writing a large feature in a codebase they do not know yet;
- do not know how to fit a first contribution into an evening;
- find lists of "good first issues" without knowing which kind of task suits them; and
- open an issue or pull request without reading the project's contributing guide or checking whether someone else is already working on it.

Two-Hour Contributor approaches this from the contributor's side: **what can I do well, in the time I actually have?**

## What it does

1. **Four quick questions**
   - What can you comfortably do? (writing, testing apps, spotting design issues, coding a little, another language, asking good questions, or "not sure yet")
   - How much time do you have? (about 30 minutes, about 2 hours, or a weekend)
   - What sounds interesting? (docs, testing, design, translation, small code fixes, or a mix)
   - What would make this worthwhile? (a quick win, learning, helping a project you use, or building confidence)
2. **Transparent matching** — a small scoring function picks the best **3 of 8 hand-written contribution recipes**.
3. **Actionable results** — every card includes:
   - why it fits your answers;
   - a three-step checklist;
   - a time estimate and a "good to know" caveat;
   - a direct link to a matching GitHub issue search.
4. **Live updates** — change any answer and the matches update instantly.
5. **Copy my plan** — copies a plain-text version of the three paths. If clipboard access is blocked, the plan is shown in a selected text box so it can be copied manually.
6. **Before-you-post reminder** — read `CONTRIBUTING`, check that the issue is unclaimed, and keep the first change small.

### The eight contribution recipes

| Recipe | Time | Best for |
|---|---|---|
| Patch a broken documentation link | 30 min | Writing, docs |
| Reproduce and triage a fresh bug report | 30 min | Testing apps, asking good questions |
| Translate a handful of interface strings | 30 min | Another language, writing |
| Report one specific accessibility barrier | 30 min | Spotting design issues, asking good questions |
| Test a setup guide on Windows | 2 hours | Testing apps, docs |
| Polish a small accessibility or CSS issue | 2 hours | Design, small code changes |
| Write a missing usage example | 2 hours | Writing, small code changes |
| Add a test for a reported bug | A weekend | Testing apps, small code changes |

## How matching works

The matching rules live in [`matcher.js`](matcher.js) with no DOM or network code, so they can be tested in Node. The interface in [`app.js`](app.js) only renders the result.

- Recipes longer than the available time are **never** recommended.
- Each eligible recipe gets a small score:
  - **Time fit:** uses the available window without leaving most of it unused.
  - **Interest:** direct match `+4`, "a mix" `+1.5`, mismatch `-1.5`.
  - **Skills:** each matching skill `+3`; no overlap `-1`; "not sure yet" gives a gentle `+1` and shows all eligible paths. A no-overlap recipe can still appear as a labelled "gentle stretch".
  - **Goal:** match `+2.5`, mismatch `-0.5`. A "quick win" adds `+1.5` to 30-minute recipes.
- Results are ranked, then the top three are chosen with **category variety**: at most two cards from the same primary category while alternatives exist.
- If nothing matches a chosen interest in the available time (for example: "small code fixes" in 30 minutes), the tool says so plainly instead of pretending otherwise, and shows the closest fits.

The scoring is intentionally simple and readable — it is meant to be explained, questioned, and changed.

## What it deliberately does not do

- **No live GitHub API calls** — the app never fetches issues or needs a token. The search links open GitHub with a tested query. Matching is based on your answers and available time, not on live issue availability.
- **No AI key or AI dependency** — the app works fully offline after the page loads.
- **No accounts, tracking, analytics, cookies, or storage** — answers stay in the browser tab.
- **No build step or framework** — plain HTML, CSS, and JavaScript.

### Known limitations

- Recipes are curated guidance, not live verification that an issue is still open or unclaimed. Always check the issue and the project's contributing guide.
- Time estimates are approximate; a first contribution to a new project often takes longer than expected.
- The interface is English-only.
- The matching model is a starting point, not a recommendation engine. It does not know whether a particular project is beginner-friendly or responsive.

## Project structure

```text
sosc-challenge-2/
├── index.html              # Single page: hero, quiz, results, how it works
├── styles.css              # All styling, responsive rules, reduced motion
├── matcher.js              # Recipes, choices, scoring, plan text (no DOM)
├── app.js                  # Form handling, rendering, copy fallback
├── tests/
│   └── matcher.test.js     # 13 dependency-free Node tests
├── .github/workflows/
│   └── deploy.yml          # Test, then deploy to GitHub Pages
├── LICENSE                 # MIT
└── README.md
```

## Run locally

No installation is required.

**Option 1 — open the file:** double-click `index.html`.

**Option 2 — local server (recommended):**

```bash
python -m http.server 8000
# then open http://localhost:8000
```

## Run the tests

Requires Node.js 18 or newer (no npm packages needed):

```bash
node --test tests/matcher.test.js
```

The tests cover:

- the shape and unique IDs of all eight recipes;
- encoded GitHub search URLs;
- default answers returning three valid matches;
- 30-minute answers never receiving longer tasks;
- the honest no-direct-match notice;
- expected top matches for design, writing, translation, and weekend testing profiles;
- category variety in results;
- normalization of missing, invalid, duplicate, and mixed answers;
- a sweep of **576 answer combinations**, each checked for exactly three time-eligible, unique matches;
- the plain-text plan format.

## Accessibility and responsiveness

- Semantic `<fieldset>` / `<legend>` groups with native checkboxes and radios.
- Visible focus rings; decorative SVG icons are hidden from assistive technology.
- Results heading receives focus after submission; a polite live region announces updates and copy status.
- "Not sure yet" and real skills are mutually exclusive; unchecking the last skill returns to "Not sure yet".
- Responsive from 320px mobile to wide desktop; `prefers-reduced-motion` disables animations.
- Clipboard failure falls back to a selectable plan text box.
- A small inline icon sprite avoids external requests and icon-font dependencies.

## Deployment

Pushing to `main` runs the test suite and deploys the static site with GitHub Pages via [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). The workflow can also be started manually from the Actions tab.

## Possible next steps

- Add more recipes (for example design review, community moderation, or release-note help) with tests.
- Let people choose how many results they want or filter by category.
- Add a short "what to write" template for first issues and pull requests.
- Save answers in the URL fragment so a plan can be shared.
- Add optional live GitHub search through a small serverless proxy only if it can be done without exposing credentials — keeping the core app fully functional without it.

## License

[MIT](LICENSE)
