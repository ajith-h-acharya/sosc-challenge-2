/*
 * Prompt builder for the optional AI feature.
 * Shared by the browser (bring-your-own-key) and the serverless proxy.
 * Only known option labels and curated recipe text enter the prompt — no
 * arbitrary user text — which keeps the request small and safe.
 */

import {
  SKILLS,
  CONFIDENCE,
  TIME_BY_VALUE,
  LANGUAGES,
  PROGRAMMING_LANGUAGES,
  INTERESTS,
  GOALS,
  timeLabelFor
} from './options.js';

export const AI_RESPONSE_SHAPE = {
  plan: [{ time: '0-10 min', title: 'short action', detail: '1-2 sentences' }],
  terms: [{ term: 'term name', explanation: '1-2 plain-language sentences' }]
};

export function buildAiMessages(recipe, answers, terms) {
  const safeSkills = answers.skills.map((skill) => (SKILLS[skill] ? SKILLS[skill].label : skill));
  const confidence = CONFIDENCE[answers.confidence] || CONFIDENCE.some;
  const time = TIME_BY_VALUE[answers.time] || TIME_BY_VALUE[120];
  const languages = answers.languages.map((language) => (LANGUAGES[language] ? LANGUAGES[language].label : language));
  const programmingLanguages = (answers.programmingLanguages || []).map((code) =>
    PROGRAMMING_LANGUAGES[code] ? PROGRAMMING_LANGUAGES[code].label : code
  );
  const interest = INTERESTS[answers.interest] || INTERESTS.mix;
  const goal = GOALS[answers.goal] || GOALS.learn;

  const profile = [
    '- Skills: ' + safeSkills.join(', '),
    '- Confidence: ' + confidence.label,
    '- Time available: ' + time.label,
    '- Human languages they can read and write (never treat these as programming languages): ' + languages.join(', '),
    '- Programming languages they chose to work in (used to filter GitHub repository searches; not spoken languages): ' +
      (programmingLanguages.length > 0 ? programmingLanguages.join(', ') : 'No preference (any language)'),
    '- Interest: ' + interest.label,
    '- Goal: ' + goal.label
  ].join('\n');

  const checklist = recipe.steps
    .map((step, index) => (index + 1) + '. ' + step)
    .join('\n');

  const staticPlan = recipe.firstHourPlan
    .map((step, index) => (index + 1) + '. [' + step.time + '] ' + step.title + ' — ' + step.detail)
    .join('\n');

  const glossary = (terms || [])
    .map((entry) => '- ' + entry.term + ': ' + entry.explanation)
    .join('\n');

  const system = [
    'You are a practical, honest open-source mentor for a beginner.',
    'Personalise the first-hour contribution plan using only the provided recipe and glossary.',
    'Rules:',
    '- Respect the available time: compress to 3-4 steps of roughly 30-35 minutes total when the user has about 30 minutes; aim for 45-60 minutes when they have 2 hours; a weekend can still begin with a focused first hour.',
    '- Respect their confidence: keep actions small, concrete, and non-intimidating for a first contribution.',
    '- Keep advice safe: remind them to read CONTRIBUTING, check the issue is unclaimed, and keep the change small. Never promise an issue is available, never invent URLs, never claim a repository uses a language you were not told, and never suggest spamming maintainers.',
    '- Explain 2-4 unfamiliar terms from the glossary in plain language, tied to this recipe.',
    '- If programming languages are listed, you may refer to them as the languages they chose for finding repositories; do not invent language-specific commands or setup steps.',
    '- Return ONLY valid JSON in this exact shape: ' + JSON.stringify(AI_RESPONSE_SHAPE),
    '- The plan must have 3 to 5 items and terms must have 2 to 5 items.',
    '- Limits: time under 24 characters, title under 80, detail under 300, term under 50, explanation under 280.',
    '- Do not use markdown fences or add commentary outside the JSON.'
  ].join('\n');

  const user = [
    'Contributor profile:',
    profile,
    '',
    'Chosen contribution recipe:',
    'Title: ' + recipe.title,
    'Typical time: ' + timeLabelFor(recipe.timeMinutes),
    'Summary: ' + recipe.summary,
    '',
    'Built-in checklist:',
    checklist,
    '',
    'Built-in first-hour plan:',
    staticPlan,
    '',
    'Glossary terms for this recipe:',
    glossary,
    '',
    'Task: Write a personalised first-hour plan and plain-language glossary explanations for this contributor.'
  ].join('\n');

  return [
    { role: 'system', content: system },
    { role: 'user', content: user }
  ];
}
