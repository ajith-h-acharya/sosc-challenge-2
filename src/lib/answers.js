/*
 * Answer defaults and normalisation.
 * Kept free of JSON imports so the serverless proxy can use it directly.
 */

import {
  SKILLS,
  CONFIDENCE,
  TIME_BY_VALUE,
  LANGUAGES,
  PROGRAMMING_LANGUAGES,
  INTERESTS,
  GOALS
} from './options.js';

export const DEFAULT_ANSWERS = Object.freeze({
  skills: ['unsure'],
  confidence: 'some',
  time: 120,
  languages: ['english'],
  programmingLanguages: [],
  interest: 'mix',
  goal: 'learn'
});

export function hasNonEnglish(languages) {
  return Array.isArray(languages) && languages.some((language) => language !== 'english');
}

/**
 * Keep the app safe if answers arrive incomplete, stale, or unexpected.
 * If "unsure" is combined with real skills, the real skills win.
 */
export function normalizeAnswers(input) {
  const source = input && typeof input === 'object' ? input : {};

  const rawSkills = Array.isArray(source.skills) ? source.skills : [];
  const realSkills = rawSkills.filter((skill) => skill in SKILLS && skill !== 'unsure');
  const uniqueSkills = Array.from(new Set(realSkills));

  const rawLanguages = Array.isArray(source.languages) ? source.languages : [];
  const realLanguages = rawLanguages.filter((language) => language in LANGUAGES);
  const uniqueLanguages = Array.from(new Set(realLanguages));

  // Programming languages are optional: an empty list means "search any language".
  const rawProgramming = Array.isArray(source.programmingLanguages) ? source.programmingLanguages : [];
  const selectedProgramming = new Set(rawProgramming);
  const uniqueProgramming = Object.keys(PROGRAMMING_LANGUAGES).filter((code) =>
    selectedProgramming.has(code)
  );

  const timeValue = Number(source.time);

  return {
    skills: uniqueSkills.length > 0 ? uniqueSkills : ['unsure'],
    confidence: CONFIDENCE[source.confidence] ? source.confidence : 'some',
    time: TIME_BY_VALUE[timeValue] ? timeValue : 120,
    languages: uniqueLanguages.length > 0 ? uniqueLanguages : ['english'],
    programmingLanguages: uniqueProgramming,
    interest: INTERESTS[source.interest] ? source.interest : 'mix',
    goal: GOALS[source.goal] ? source.goal : 'learn'
  };
}
