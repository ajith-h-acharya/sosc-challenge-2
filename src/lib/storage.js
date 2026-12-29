/*
 * Small localStorage wrapper for saved progress.
 * Everything is validated on load: bad JSON, unknown recipe ids, or odd
 * shapes fall back safely instead of breaking the app.
 */

import { RECIPES, normalizeAnswers } from './matcher.js';

const STORAGE_KEY = 'two-hour-contributor:v2';
const RECIPE_IDS = new Set(RECIPES.map((recipe) => recipe.id));
const MAX_PLAN_CHECKS = 8;

export function loadSavedState() {
  if (typeof window === 'undefined' || !window.localStorage) return null;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;

    const savedRecipeIds = Array.isArray(data.savedRecipeIds)
      ? Array.from(
          new Set(
            data.savedRecipeIds.filter(
              (id) => typeof id === 'string' && RECIPE_IDS.has(id)
            )
          )
        )
      : [];

    const planChecks = {};
    if (data.planChecks && typeof data.planChecks === 'object' && !Array.isArray(data.planChecks)) {
      for (const [id, checks] of Object.entries(data.planChecks)) {
        if (!RECIPE_IDS.has(id) || !Array.isArray(checks)) continue;
        const clean = checks.slice(0, MAX_PLAN_CHECKS).map((value) => Boolean(value));
        if (clean.some(Boolean)) planChecks[id] = clean;
      }
    }

    return {
      answers: normalizeAnswers(data.answers),
      showResults: Boolean(data.showResults),
      savedRecipeIds,
      planChecks
    };
  } catch (error) {
    return null;
  }
}

export function saveState(state) {
  if (typeof window === 'undefined' || !window.localStorage) return false;

  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 2,
        answers: state.answers,
        showResults: Boolean(state.showResults),
        savedRecipeIds: state.savedRecipeIds,
        planChecks: state.planChecks
      })
    );
    return true;
  } catch (error) {
    return false;
  }
}
