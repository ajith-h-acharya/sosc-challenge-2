/*
 * Two-Hour Contributor — rule-based matching.
 *
 * Matching is intentionally deterministic and explainable: every match comes
 * from the curated JSON recipes, a public scoring function, and the user's
 * answers. No AI is involved in choosing the three paths.
 */

import recipes from '../data/recipes.json' with { type: 'json' };
import {
  SKILLS,
  CONFIDENCE,
  TIME_OPTIONS,
  TIME_BY_VALUE,
  LANGUAGES,
  PROGRAMMING_LANGUAGES,
  INTERESTS,
  GOALS,
  CATEGORIES,
  STAGES,
  formatList,
  timeLabelFor
} from './options.js';
import { DEFAULT_ANSWERS, normalizeAnswers, hasNonEnglish } from './answers.js';

export const RECIPES = recipes;

const RECIPE_BY_ID = new Map(RECIPES.map((recipe) => [recipe.id, recipe]));

export function getRecipeById(id) {
  return RECIPE_BY_ID.get(id) || null;
}

/**
 * Builds the GitHub issue-search query for a recipe. When the contributor
 * selected programming languages, each becomes a `language:` qualifier so the
 * search only returns repositories written in those languages. GitHub treats
 * repeated `language:` qualifiers as OR (a repository only has one primary
 * language), so picking Python and JavaScript searches both.
 * With no programming language selected, the recipe's base query is unchanged.
 */
export function buildSearchQuery(recipe, inputAnswers) {
  const answers = normalizeAnswers(inputAnswers);
  const languageFilters = answers.programmingLanguages
    .map((code) => PROGRAMMING_LANGUAGES[code])
    .filter(Boolean)
    .map((meta) => 'language:' + meta.query);

  if (languageFilters.length === 0) return recipe.searchQuery;
  return recipe.searchQuery + ' ' + languageFilters.join(' ');
}

export function getSearchUrl(recipe, inputAnswers) {
  return 'https://github.com/search?q=' + encodeURIComponent(buildSearchQuery(recipe, inputAnswers)) + '&type=issues';
}

export function isEligible(recipe, answers) {
  if (recipe.timeMinutes > answers.time) return false;
  if (recipe.requiresNonEnglish && !hasNonEnglish(answers.languages)) return false;
  return true;
}

const STAGE_SCORES = {
  new: { 1: 2.5, 2: 0.5, 3: -1.5 },
  some: { 1: 0.5, 2: 1.5, 3: 0 },
  ready: { 1: 0, 2: 1, 3: 2.5 }
};

const STAGE_REASONS = {
  new: {
    1: 'A gentle first step',
    2: 'A small step up from a first task',
    3: 'A bigger stretch — pick this only if you feel ready'
  },
  some: {
    1: 'A low-pressure warm-up',
    2: 'A confident next step',
    3: 'A solid stretch with a clear scope'
  },
  ready: {
    1: 'A quick warm-up to get oriented',
    2: 'A useful step into a project',
    3: 'A meaty challenge that matches your confidence'
  }
};

/**
 * Scores one recipe against normalised answers. Returns null when the recipe
 * is not eligible for this contributor (for example, translation without a
 * non-English language).
 */
export function scoreRecipe(recipe, answers) {
  if (!isEligible(recipe, answers)) return null;

  let score = 0;

  // Time fit: reward using the available window without leaving too much unused.
  const unusedHours = (answers.time - recipe.timeMinutes) / 60;
  score += 6 - Math.min(3, Math.floor(unusedHours));

  // Interest: direct match matters most; "mix" gives a small nudge.
  if (answers.interest === 'mix') {
    score += 1.5;
  } else if (recipe.interests.includes(answers.interest)) {
    score += 4;
  } else {
    score -= 1.5;
  }

  // Skills: each overlap adds value; a mismatch still appears as a stretch if needed.
  if (answers.skills.includes('unsure')) {
    score += 1;
  } else {
    const overlap = recipe.skills.filter((skill) => answers.skills.includes(skill));
    score += overlap.length * 3;
    if (overlap.length === 0) score -= 1;
  }

  // Confidence nudges the stage of the recipe (starter / building up / stretch).
  score += STAGE_SCORES[answers.confidence][recipe.stage] ?? 0;

  // A translation recipe is only eligible with another language, so reward it slightly.
  if (recipe.requiresNonEnglish) score += 1;

  // Goal: bonus for matching; tiny penalty for mismatch.
  score += recipe.goals.includes(answers.goal) ? 2.5 : -0.5;

  // "Quick win" should favour 30-minute paths even when a longer window is available.
  if (answers.goal === 'quick-win' && recipe.timeMinutes <= 30) {
    score += 1.5;
  }

  return score;
}

export function buildReasons(recipe, answers) {
  const reasons = [];

  if (answers.skills.includes('unsure')) {
    reasons.push('A low-pressure place to start');
  } else {
    const overlap = recipe.skills.filter((skill) => answers.skills.includes(skill));
    if (overlap.length > 0) {
      reasons.push('Plays to your strengths: ' + formatList(overlap.map((skill) => SKILLS[skill].short)));
    } else {
      reasons.push('A gentle stretch: brings in ' + formatList(recipe.skills.map((skill) => SKILLS[skill].short)));
    }
  }

  if (answers.interest !== 'mix' && recipe.interests.includes(answers.interest)) {
    reasons.push('Matches your interest in ' + INTERESTS[answers.interest].reason);
  }

  reasons.push(STAGE_REASONS[answers.confidence][recipe.stage]);

  if (recipe.goals.includes(answers.goal)) {
    reasons.push('Fits your goal: ' + GOALS[answers.goal].reason);
  }

  const timeMeta = TIME_BY_VALUE[answers.time];
  reasons.push(recipe.timeMinutes === answers.time ? 'Fits your ' + timeMeta.short : 'Fits inside your ' + timeMeta.short);

  return reasons.slice(0, 3);
}

export function buildNotice(answers, eligibleRecipes) {
  if (answers.interest === 'translation' && !hasNonEnglish(answers.languages)) {
    return 'Translation recipes need at least one human language other than English. Add one in the languages question, or try another interest.';
  }

  if (answers.interest === 'mix') return null;

  const hasDirectFit = eligibleRecipes.some((recipe) => recipe.interests.includes(answers.interest));
  if (hasDirectFit) return null;

  const timeNoun = TIME_BY_VALUE[answers.time].timeNoun;
  return 'No ' + timeNoun + ' path matches ' + INTERESTS[answers.interest].reason +
    ' directly, so these are the closest fits for now.';
}

/**
 * Returns the top three recipes for the given answers.
 * Each match is { recipe, score, reasons }.
 */
export function getMatches(inputAnswers) {
  const answers = normalizeAnswers(inputAnswers);
  const eligible = RECIPES.filter((recipe) => isEligible(recipe, answers));

  const ranked = eligible
    .map((recipe, index) => ({
      recipe,
      score: scoreRecipe(recipe, answers),
      index
    }))
    .filter((item) => item.score !== null)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const aGap = Math.abs(a.recipe.timeMinutes - answers.time);
      const bGap = Math.abs(b.recipe.timeMinutes - answers.time);
      if (aGap !== bGap) return aGap - bGap;
      return a.index - b.index;
    });

  // Prefer variety: never let three results share the same primary category
  // when alternatives exist.
  const picked = [];
  const skipped = [];
  for (const item of ranked) {
    if (picked.length === 3) break;
    const sameCategory = picked.filter((entry) => entry.recipe.category === item.recipe.category).length;
    if (sameCategory >= 2) {
      skipped.push(item);
    } else {
      picked.push(item);
    }
  }
  for (const item of skipped) {
    if (picked.length === 3) break;
    picked.push(item);
  }

  const matches = picked.map((item) => ({
    recipe: item.recipe,
    score: Math.round(item.score * 100) / 100,
    reasons: buildReasons(item.recipe, answers)
  }));

  return {
    answers,
    matches,
    notice: buildNotice(answers, eligible)
  };
}

export {
  SKILLS,
  CONFIDENCE,
  TIME_OPTIONS,
  TIME_BY_VALUE,
  LANGUAGES,
  PROGRAMMING_LANGUAGES,
  INTERESTS,
  GOALS,
  CATEGORIES,
  STAGES,
  DEFAULT_ANSWERS,
  normalizeAnswers,
  hasNonEnglish,
  formatList,
  timeLabelFor
};
