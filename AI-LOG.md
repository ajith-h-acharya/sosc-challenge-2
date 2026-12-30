# AI-LOG. Two-Hour Contributor

## Project

Two-Hour Contributor is a free web tool. You do not need to log in. It helps people who're new to open source find a first task they can really finish in the time they have. I built it with Vite + React, plain CSS and a simple rule-based matcher. No backend is needed. There is also an AI feature. It is a serverless proxy. It personalises the first-hour plan for a recipe,. It does not change the recipes that were matched.

## AI tools used

- OpenCode Desktop with DeepSeek V4.1 Flash (free) was my helper for development.

- I used Codex once to rebuild the transcript of the development session (ai-session.md).

- No AI wrote this log.

## How I worked with AI

- I explained the problem and my limits: 4 hours, no money. It had to be easy for beginners.

- AI came up with 15 project ideas and scored them. I picked Two-Hour Contributor myself.

- I set the scope: v1 was HTML/CSS/JS, then v2 added Vite + React, plans, a glossary, saved progress, a ladder and the optional AI.

- I checked every change in the browser. When the wording did not match what the tool really does, I rejected it. Fixed it.

## Mistakes, failed attempts and corrections (preserved)

1. The embedded preview blocked the native form submission.

-> I changed the submit button to call the handler directly, while still keeping form-submit support.

2. The embedded browser denied clipboard access.

-> I added a manual-copy fallback textarea that shows up pre-selected.

3. The header overflowed between 441px and 480px.

-> I moved the nav-hide breakpoint to 480px.

4. The question "Which languages can you write in?" was taken to mean programming languages.

-> I rewrote the quiz copy, the skill label, the matcher notice, the AI prompt and the README to say " languages". I also updated a test.

5. A weekend-sized task opened from the ladder said "sized for your 2-hour window".

-> I added a note for when a task is longer than the chosen time, plus a regression test.

6. The model hit a usage 429 limit in the middle of checking the programming-language feature.

-> I committed the working changes, finished checking and confirmed the deployment. The failed tries are kept in the session transcript.

7. On GitHub Pages, `/api/plan` returns non-JSON.

-> I added PROXY_UNAVAILABLE handling and an inline message, while keeping the built-in plan visible.

## What I learned

- AI helps with speed and breadth.. I still have to check its claims against how the browser really behaves and against tests.

- Simple fixed rules should decide the core result (the matches). AI should only. Personalise and there should always be a built-in fallback.

- Small things matter as much as features: wording, the mobile layout and the clipboard fallback.

## What I would do

- Test narrow screens earlier, not just at the end.

- Keep the session transcript up to date as I go.

- Write this log bit by bit while the incidents are still fresh.
