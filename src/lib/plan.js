/*
 * Built-in first-hour plans, glossary terms, and copyable plan text.
 * Every recipe has a static plan so the app is fully useful without AI.
 */

import glossary from '../data/glossary.json' with { type: 'json' };
import { getSearchUrl } from './matcher.js';
import { timeLabelFor } from './options.js';

const TIME_NOTES = {
  30: 'This map covers a full hour. You have about 30 minutes, so start with step 1 and stop at a natural checkpoint — your ticks are saved for next time.',
  120: 'This first-hour plan is sized for your 2-hour window. If the first hour goes well, use your remaining time to finish and post your contribution.',
  240: 'You have a weekend. The first hour gets you set up; use the saved checklist to continue when you come back.'
};

const CONFIDENCE_NOTES = {
  new: 'You said this would be your first contribution. You do not need to finish in one sitting — ask one specific question if you get stuck.',
  some: 'You have tried a little before. Follow the steps in order and check the project’s contributing guide before posting.',
  ready: 'You are comfortable with the basics. Keep the change small and let the evidence speak.'
};

const AVAILABLE_TIME_LABELS = {
  30: 'about 30 minutes',
  120: 'about 2 hours',
  240: 'a weekend'
};

function buildTimeNote(recipe, answers) {
  const available = answers && answers.time;
  if (available && recipe.timeMinutes > available) {
    const taskLength = timeLabelFor(recipe.timeMinutes).toLowerCase();
    const youHave = AVAILABLE_TIME_LABELS[available] || 'limited time';
    return (
      'This task usually takes ' + taskLength + ' and you have ' + youHave +
      ', so treat this first hour as a solid start. Save your ticks and continue when you have another block of time.'
    );
  }
  return (available && TIME_NOTES[available]) || TIME_NOTES[120];
}

/**
 * Counts ticked steps within the currently displayed plan. Extra saved ticks
 * (for example after switching between a 4-step built-in plan and a 3-step
 * AI plan) are ignored for progress until they are visible again.
 */
export function countPlanDone(checks, planLength) {
  if (!Array.isArray(checks)) return 0;
  let done = 0;
  for (let index = 0; index < planLength; index += 1) {
    if (checks[index]) done += 1;
  }
  return done;
}

export function getTermsForRecipe(recipe) {
  return recipe.termIds
    .map((id) => {
      const entry = glossary[id];
      if (!entry) return null;
      return { id, term: entry.term, explanation: entry.explanation };
    })
    .filter(Boolean);
}

export function getGlossaryTerm(id) {
  const entry = glossary[id];
  if (!entry) return null;
  return { id, term: entry.term, explanation: entry.explanation };
}

export function buildStaticPlan(recipe, answers) {
  const timeNote = buildTimeNote(recipe, answers);
  const confidenceNote = (answers && CONFIDENCE_NOTES[answers.confidence]) || CONFIDENCE_NOTES.some;

  return {
    source: 'built-in',
    plan: recipe.firstHourPlan.map((step) => ({
      time: step.time,
      title: step.title,
      detail: step.detail
    })),
    terms: getTermsForRecipe(recipe),
    note: timeNote + ' ' + confidenceNote
  };
}

export function buildPlanText(result) {
  const lines = ['Two-Hour Contributor — my plan', ''];

  result.matches.forEach((match, index) => {
    const recipe = match.recipe;
    lines.push((index + 1) + '. ' + recipe.title + ' (' + timeLabelFor(recipe.timeMinutes) + ')');
    lines.push('   Why it fits: ' + match.reasons.join('. ') + '.');
    recipe.steps.forEach((step, stepIndex) => {
      lines.push('   ' + (stepIndex + 1) + '. ' + step);
    });
    lines.push('   Start here: ' + getSearchUrl(recipe, result.answers));
    lines.push('');
  });

  lines.push('Before you post: read CONTRIBUTING, check the issue is unclaimed, and keep the change small.');
  return lines.join('\n');
}

export function buildRecipePlanText({ recipe, answers, plan, terms, reasons = [] }) {
  const staticPlan = buildStaticPlan(recipe, answers);
  const planSteps = Array.isArray(plan) && plan.length > 0 ? plan : staticPlan.plan;
  const glossaryTerms = Array.isArray(terms) ? terms : staticPlan.terms;

  const lines = ['Two-Hour Contributor — first-hour plan', '', recipe.title];
  lines.push('Estimated time: ' + timeLabelFor(recipe.timeMinutes));

  if (reasons.length > 0) {
    lines.push('Why it fits: ' + reasons.join('. ') + '.');
  }

  lines.push('', 'First-hour plan:');
  planSteps.forEach((step) => {
    lines.push(step.time + ' — ' + step.title);
    lines.push('  ' + step.detail);
  });

  if (glossaryTerms.length > 0) {
    lines.push('', 'Terms to know:');
    glossaryTerms.forEach((entry) => {
      lines.push('- ' + entry.term + ': ' + entry.explanation);
    });
  }

  lines.push('', 'Checklist:');
  recipe.steps.forEach((step, index) => {
    lines.push((index + 1) + '. ' + step);
  });

  lines.push('', 'Start here: ' + getSearchUrl(recipe, answers));
  lines.push('Before you post: read CONTRIBUTING, check the issue is unclaimed, and keep the change small.');
  return lines.join('\n');
}
