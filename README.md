# Two-Hour Contributor

**Find an open-source contribution that fits the time you actually have.**

[Try the live app](https://ajith-h-acharya.github.io/sosc-challenge-2/) · [Build session](ai-session.md) · [Timestamped messages](session-messages.json) · [Personal AI log](AI-LOG.md)

Two-Hour Contributor is a free, no-login web tool for people who want to contribute to open source but are not sure where to start. Answer seven short questions about your skills, experience, human languages, programming languages, free time, interests, and goal. The tool returns three realistic contribution paths, each with a first-hour plan, a tickable checklist, plain-language glossary terms, and a GitHub issue search filtered to the programming languages you choose.

Built with React and Vite, the app offers 12 contribution recipes, a skill-building ladder and progress saved in your browser.

Built for **SOSC Challenge 2**.

---

## Try it in a minute

Keep the default answers and select **Find my three paths**. Open the first-hour plan for **Write a missing usage example** and tick off the first step.

![Three paths for two hours, including writing an example, testing a Windows setup guide and fixing a bug](three-paths.png)

## Development record

The [readable build session](ai-session.md) includes failed attempts and corrections. The [filtered OpenCode export](session-messages.json) preserves the original message order and timestamps. The [personal log](AI-LOG.md) describes the decisions behind the changes.

## The problem

Open source needs more than code. Documentation fixes, bug reproduction, setup testing, translations, accessibility reports, and small CSS changes all move projects forward. Yet many beginners:

- assume contributing means writing a large feature in a codebase they do not know yet;
- do not know how to fit a first contribution into an evening;
- find lists of "good first issues" without knowing which kind of task suits them;
- open an issue or pull request without reading the project's contributing guide or checking whether someone else is already working on it.

Two-Hour Contributor approaches this from the contributor's side: **what can I do well, in the time I actually have, and what is the next realistic step?**

## What it does

1. **Seven-question quiz**
   - What can you offer right now? (writing, testing apps, spotting design issues, coding a little, knowing a second human language, asking good questions, or "not sure yet")
   - How much open-source experience do you have? (first contribution, tried a little, comfortable with the basics)
   - How much time do you have? (about 30 minutes, about 2 hours, or a weekend)
   - Which human languages do you read or write? (12 spoken/written language choices — this is **not** a programming-language question; English selected by default, at least one always kept)
   - Which programming languages can you work in? (optional multi-select of 16 languages: Python, JavaScript, TypeScript, Java, C, C++, C#, Go, Rust, Ruby, PHP, Swift, Kotlin, Shell/Bash, HTML, CSS. Leaving all unselected means "any language")
   - What would you like to work on? (docs, triage, testing, design & accessibility, translation, small code fixes, or a mix)
   - What do you want to get out of it? (quick win, learn how open source works, help a project you use, build confidence)
2. **Transparent, rule-based matching** — a small scoring function picks the best **3 of 12 hand-written recipes**. Once results are shown, changing any answer updates them instantly. Matches always respect your time window; translation recipes unlock only when you add a human language other than English. Programming languages never change the matched recipes — they only filter where the GitHub search links point.
3. **Programming-language repo filter** — the programming languages you select are added to every GitHub issue-search link as `language:` qualifiers (`language:Python language:JavaScript`). GitHub then shows issues only from repositories written in those languages. Selecting several languages is an OR: a repository written in **any** of them qualifies. Links stay in sync when you change the selection, including links on the result cards, in the plan dialog, and in the copied plan text.
4. **Actionable result cards** — every card includes why it fits you, a three-step checklist, an honest time estimate, a "good to know" caveat, a direct link to a matching GitHub issue search (filtered by your programming languages), a **Save** button, and an **Open first-hour plan** button. A saved plan's tick progress is shown on the card too. The results header states which programming-language filter is active.
5. **First-hour plan** — every recipe has a built-in four-step plan with time ranges (for example 0–10, 10–25, 25–45, 45–60 minutes), tickable checkboxes with a progress bar, 3–5 glossary terms, a "next rung" suggestion on the skill-building ladder, and a before-you-post reminder. Ticks are saved per recipe, so you can come back later.
6. **Saved paths shelf** — save any recipe from a result card or open it from the ladder; saved cards appear in a shortlist with their plan progress, plus **Open plan**, **Remove**, and **Reset saved progress** controls.
7. **Skill-building ladder** — a three-rung map of all 12 recipes from "First step" to "Taking on a change". Paths that match your current answers are marked **Suggested for you**, and each plan points to a sensible next step (for example: patch a broken docs link → clarify a paragraph → write a usage example → add a test → fix a small bug).
8. **Copy plans** — copy a plain-text version of your three-path plan or an individual first-hour plan. If the clipboard is blocked, a pre-selected text box appears so you can copy manually. Copying always uses the plan currently on screen and keeps the active programming-language filter in its links.
9. **Before-you-post reminder** — read `CONTRIBUTING`, check that the issue is unclaimed, and keep the first change small. The tool never claims issues, opens PRs, or posts anything for you.
10. **Saved progress in this browser only** — answers (including selected programming languages), whether results are shown, saved recipe IDs, and checklist ticks are stored under the localStorage key `two-hour-contributor:v2`. Older saved states without programming languages load safely as "any language". "Reset saved progress" clears saved paths and ticks.

### The twelve recipes

| Stage | Recipe | Category | Time |
|---|---|---|---|
| 1 · First step | Patch a broken documentation link | Documentation | 30 min |
| 1 · First step | Reproduce and triage a fresh bug report | Triage | 30 min |
| 1 · First step | Report one specific accessibility barrier | Design & accessibility | 30 min |
| 1 · First step | Translate a handful of interface strings | Translation | 30 min (needs a non-English human language) |
| 2 · Building up | Rewrite one confusing docs paragraph | Documentation | 1 hour |
| 2 · Building up | Write a missing usage example | Documentation | 2 hours |
| 2 · Building up | Check whether an older bug still happens | Triage | 1 hour |
| 2 · Building up | Test a setup guide on Windows | Testing | 2 hours |
| 2 · Building up | Translate a short guide or README section | Translation | 2 hours (needs a non-English human language) |
| 3 · Taking on a change | Polish a small accessibility or CSS issue | Design & accessibility | 2 hours |
| 3 · Taking on a change | Add a test for a reported bug | Testing | A weekend |
| 3 · Taking on a change | Fix one small, well-scoped bug | Code | A weekend |

Suggested next steps (the "next rung" shown at the bottom of each plan):

- `docs-link` → `docs-clarify` → `usage-example` → `add-test` → `small-bug-fix`
- `triage-bug` → `stale-issue-check` → `test-setup` → `add-test` → `small-bug-fix`
- `a11y-audit` → `a11y-css-fix` → `small-bug-fix`
- `translate-strings` → `translate-docs`

The ladder is a map, not a rule: every rung is a complete, useful contribution on its own.

## How matching works

The rules live in [`src/lib/matcher.js`](src/lib/matcher.js) with no DOM or network code, and the recipe data lives in [`src/data/recipes.json`](src/data/recipes.json). The React interface only renders results.

- **Eligibility:** recipes longer than your available time are never recommended. Translation recipes require at least one human language other than English; the human-language question is about spoken/written languages, not programming languages.
- **Programming languages:** these are handled separately from matching. `buildSearchQuery` / `getSearchUrl` in `matcher.js` append validated `language:` qualifiers to the recipe's base GitHub query; an empty selection leaves the base query unchanged. The selected languages do not affect eligibility, scores, reasons, or ranking.
- **Score** (higher is better), exactly as coded:
  - **Time fit:** `6 − min(3, floor(unused hours))` — rewards using your window without leaving it mostly empty.
  - **Interest:** direct match `+4`, "a mix" `+1.5`, mismatch `−1.5`.
  - **Skills:** each overlapping skill `+3`; no overlap `−1`; "not sure yet" `+1`. A no-overlap recipe can still appear, labelled as a "gentle stretch".
  - **Confidence by stage:** first-timers get `+2.5 / +0.5 / −1.5` (stages 1/2/3); some experience `+0.5 / +1.5 / 0`; ready `0 / +1 / +2.5`.
  - **Goal:** match `+2.5`, mismatch `−0.5`. A "quick win" adds `+1.5` to 30-minute recipes.
  - **Translation preference:** `+1` for an eligible translation recipe.
- **Ranking:** score first, then the smallest gap from your chosen time, then recipe order.
- **Category variety:** the top three never contain three recipes from the same primary category while alternatives exist.
- **Honest notices:** choosing "translation" without another language, or an interest with nothing eligible in your time (for example "small code fixes" in 30 minutes), produces a plain explanation and the closest fits instead of pretending otherwise.

The scoring is intentionally simple and readable — it is meant to be explained, questioned, and changed. Tests sweep over 4,000 answer combinations and check that every one returns three valid, eligible, varied matches.

## What it deliberately does not do

- **No live GitHub API calls** — the app never fetches issues or needs a GitHub token. Search links open GitHub with a tested query plus any selected `language:` filters, and matching is based on your answers, not live issue availability.
- **No sign-up or tracking** — the quiz and matching rules run in your browser. You can explore the results without a GitHub account.
- **No automatic posting or claiming** — you open GitHub links yourself and decide what to post.

### Known limitations

- Recipes are curated guidance, not live verification that an issue is still open, unclaimed, or beginner-friendly. Always check the issue and the project's contributing guide.
- Time estimates are approximate; a first contribution to a new project often takes longer than expected. A built-in plan note says so when you open a task that usually takes longer than the time you selected.
- Translation recipes assume the project wants that language; they do not check whether a project has an active translation workflow.
- The GitHub `language:` qualifier matches a repository's primary language as detected by GitHub, not the language of the individual issue. A multi-language project is counted under its primary language, and a documentation-only repository may have no detected language; when that matters, clear the programming-language selection to search every repository.
- The interface is English-only.
- Saved progress is per browser and per origin; clearing site data removes it. There is no sync across devices.
- The matching model is a starting point, not a recommendation engine.

## Core project files

```text
sosc-challenge-2/
├── index.html                  # Vite entry: inline SVG icon sprite, skip link, #root
├── src/
│   ├── main.jsx                # React root
│   ├── App.jsx                 # State, persistence, results/saved/modal wiring
│   ├── styles.css              # All styling, responsive rules, reduced motion
│   ├── components/
│   │   ├── Header.jsx  Hero.jsx  Quiz.jsx  Results.jsx
│   │   ├── SavedShelf.jsx  Ladder.jsx  HowItWorks.jsx  Footer.jsx
│   │   ├── PlanModal.jsx       # First-hour plan dialog and copy fallback
│   │   └── Icons.jsx           # Uses the inline SVG sprite from index.html
│   ├── data/
│   │   ├── recipes.json        # 12 recipes: plans, glossary IDs, ladder links, queries
│   │   └── glossary.json       # 22 plain-language terms
│   └── lib/
│       ├── options.js          # Quiz choices and display metadata
│       ├── answers.js          # Defaults and answer normalisation
│       ├── matcher.js          # Eligibility, scoring, reasons, notices, filtered search URLs
│       ├── plan.js             # Static plans, notes, copyable plan text, progress count
│       ├── clipboard.js        # Clipboard with legacy fallback
│       └── storage.js          # Validated localStorage save/load
├── tests/
│   ├── matcher.test.js         # 18 tests: rules, ladder, notices, language-filtered search, sweep
│   └── plan.test.js            # 10 tests: static plans, notes, copy text, filtered links, progress
├── .github/workflows/deploy.yml # npm ci, test, build, deploy dist to GitHub Pages
├── vite.config.js              # React plugin, relative base './' for subpath hosting
├── package.json
├── LICENSE                     # MIT
└── README.md
```

## Run locally

Install Git and Node.js 22.12 or newer with npm. Open a terminal in the folder where you want to keep the project.

```bash
git clone https://github.com/ajith-h-acharya/sosc-challenge-2.git
cd sosc-challenge-2
npm ci
npm run dev
```

Open the **Local** URL printed by Vite in your browser. Leave the terminal running while you use the app.

### Try your first contribution plan

1. Answer the seven questions. For a first run, try writing, no previous contributions and a two-hour time budget. Leave programming languages blank to search across languages.
2. Select **Find my three paths**. Compare the reasons and time estimates on the three cards.
3. Save one path, open its first-hour plan and tick the first step. Reload the page in the same browser and reopen the saved plan to check that your progress is still there.
4. Follow the GitHub search link. Check the issue's latest comments and the project's contribution guide before starting work.

Press **Ctrl+C** in the terminal to stop the server.

### Preview the production build

```bash
npm run build      # outputs dist/
npm run preview    # serves the production build locally
```

## Run the tests

```bash
npm test
```

The full suite runs 48 tests. Two files cover the core contribution workflow.

- **`tests/matcher.test.js` (18)** — recipe shape and unique IDs, encoded GitHub search URLs, `language:` filters for every option (including URL-encoded `C++`/`C#`), proof that programming languages change only search links and not matches, default matches and reasons, time eligibility, honest notices, skill/interest/confidence/goal effects, ladder chains, category variety, answer normalisation (including invalid or duplicate programming languages), language/confidence metadata, and an exhaustive sweep of **4,032** answer combinations checking every result is three unique, time-eligible, varied matches (with no translation leak for English-only answers).
- **`tests/plan.test.js` (10)** — every recipe has a four-step built-in plan and valid glossary terms, plans are defensive copies, notes adapt to time, confidence, and tasks longer than the chosen window, unknown glossary IDs are skipped, copyable plan text contains the expected sections and keeps programming-language filters in its links, and progress counting ignores extra ticks.

## Accessibility and responsiveness

- Semantic `<fieldset>` / `<legend>` groups with native checkboxes and radios; human-language and programming-language pills are real checkboxes with visible focus rings.
- Result heading receives focus after "Find my three paths" and the page scrolls to the results (smoothly, or instantly with `prefers-reduced-motion`).
- The plan dialog uses `role="dialog"`, `aria-modal="true"`, a labelled title and description, traps Tab focus, closes on Escape or backdrop click, locks background scroll, and restores focus to the button that opened it. Switching recipes from "Open next step" resets the dialog to the top and focuses the close button.
- Polite live regions announce match updates, saves/removals, copy status, and the translation hint. Checklist progress exposes a `progressbar` with `aria-valuenow` / `aria-valuemax`.
- Decorative SVG icons are hidden from assistive technology; every icon-only button has an accessible label.
- Responsive from 320px mobile to wide desktop; `prefers-reduced-motion` disables card and modal animations. The inline icon sprite avoids external requests.
- Clipboard failure falls back to a pre-selected text area (with a close control) in both the results section and the plan dialog.

## Deployment

### GitHub Pages (live static demo)

Pushing to `main` runs [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml): `npm ci` → `npm test` → `npm run build`, then uploads `dist/` as the Pages artifact and deploys it. The workflow can also be started manually from the Actions tab. Vite's `base: './'` keeps asset URLs relative so the site works at `/sosc-challenge-2/`.

## Possible next steps

- Add more recipes (for example release notes, community moderation, or design review) with tests.
- Add a short "what to write" template for first issues and pull requests.
- Share answers or a shortlist through the URL fragment.
- Add a "copy as Markdown" option for the plan, and a print stylesheet.
- Offer more interface languages once translation review is possible.

## License

[MIT](LICENSE)
