import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RECIPES,
  SKILLS,
  CONFIDENCE,
  TIME_OPTIONS,
  LANGUAGES,
  INTERESTS,
  GOALS,
  CATEGORIES,
  STAGES,
  DEFAULT_ANSWERS,
  getMatches,
  getRecipeById,
  getSearchUrl,
  normalizeAnswers,
  timeLabelFor
} from '../src/lib/matcher.js';
import { getTermsForRecipe } from '../src/lib/plan.js';

const ALL_SKILLS = Object.keys(SKILLS).filter((skill) => skill !== 'unsure');
const CONFIDENCE_KEYS = Object.keys(CONFIDENCE);
const INTEREST_KEYS = Object.keys(INTERESTS);
const GOAL_KEYS = Object.keys(GOALS);

function validAnswers(overrides = {}) {
  return {
    skills: ['writing'],
    confidence: 'some',
    time: 120,
    languages: ['english'],
    interest: 'docs',
    goal: 'learn',
    ...overrides
  };
}

test('contains twelve well-formed recipes with unique ids and valid references', () => {
  assert.equal(RECIPES.length, 12);
  const ids = new Set();
  const categories = new Set();
  const stages = new Set();

  for (const recipe of RECIPES) {
    assert.ok(!ids.has(recipe.id), 'duplicate id: ' + recipe.id);
    ids.add(recipe.id);

    assert.ok(recipe.title.length > 0);
    assert.ok(recipe.summary.length > 0);
    assert.ok(recipe.category in CATEGORIES);
    categories.add(recipe.category);
    assert.ok([1, 2, 3].includes(recipe.stage));
    stages.add(recipe.stage);
    assert.ok([30, 60, 120, 240].includes(recipe.timeMinutes));
    assert.ok(timeLabelFor(recipe.timeMinutes).length > 0);
    assert.ok(recipe.linkLabel.length > 0);
    assert.ok(recipe.goodToKnow.length > 0);
    assert.ok(recipe.searchQuery.length > 0);
    assert.equal(recipe.steps.length, 3);

    assert.ok(recipe.skills.length > 0);
    recipe.skills.forEach((skill) => assert.ok(skill in SKILLS));
    assert.ok(recipe.interests.length > 0);
    recipe.interests.forEach((interest) => assert.ok(interest in INTERESTS));
    assert.ok(recipe.goals.length > 0);
    recipe.goals.forEach((goal) => assert.ok(goal in GOALS));

    assert.ok(Array.isArray(recipe.firstHourPlan));
    assert.equal(recipe.firstHourPlan.length, 4);
    for (const step of recipe.firstHourPlan) {
      assert.ok(step.time.length > 0);
      assert.ok(step.title.length > 0);
      assert.ok(step.detail.length > 0);
    }

    assert.ok(recipe.termIds.length >= 3 && recipe.termIds.length <= 5);
    const terms = getTermsForRecipe(recipe);
    assert.equal(terms.length, recipe.termIds.length, 'missing glossary term in ' + recipe.id);

    const needsLanguage = recipe.category === 'translation';
    assert.equal(Boolean(recipe.requiresNonEnglish), needsLanguage, recipe.id + ' requiresNonEnglish mismatch');

    if (recipe.nextRecipeId !== null) {
      const next = getRecipeById(recipe.nextRecipeId);
      assert.ok(next, 'missing nextRecipeId on ' + recipe.id);
      assert.notEqual(next.id, recipe.id);
      assert.ok(next.stage >= recipe.stage, 'ladder should not go backwards from ' + recipe.id);
    }
  }

  assert.deepEqual(Array.from(categories).sort(), Object.keys(CATEGORIES).sort());
  assert.deepEqual(Array.from(stages).sort(), [1, 2, 3]);
});

test('every recipe links to a valid encoded GitHub search URL', () => {
  for (const recipe of RECIPES) {
    const url = getSearchUrl(recipe);
    assert.match(url, /^https:\/\/github\.com\/search\?q=[^&]+&type=issues$/);
    assert.equal(decodeURIComponent(url.split('q=')[1].split('&type=')[0]), recipe.searchQuery);
  }
});

test('default answers return three eligible matches with reasons', () => {
  const result = getMatches(DEFAULT_ANSWERS);
  assert.equal(result.matches.length, 3);

  const seen = new Set();
  for (const match of result.matches) {
    assert.ok(match.recipe.timeMinutes <= 120);
    assert.ok(!seen.has(match.recipe.id));
    seen.add(match.recipe.id);
    assert.ok(match.reasons.length >= 1 && match.reasons.length <= 3);
    assert.equal(typeof match.score, 'number');
    assert.ok(Number.isFinite(match.score));
  }
});

test('30-minute results never recommend a longer task', () => {
  for (const confidence of CONFIDENCE_KEYS) {
    for (const interest of INTEREST_KEYS) {
      for (const languages of [['english'], ['english', 'spanish']]) {
        const result = getMatches(validAnswers({ time: 30, interest, confidence, languages, skills: ['unsure'] }));
        assert.equal(result.matches.length, 3);
        for (const match of result.matches) {
          assert.ok(match.recipe.timeMinutes <= 30);
        }
      }
    }
  }
});

test('a 30-minute code interest shows an honest notice and closest fits', () => {
  const result = getMatches(validAnswers({ time: 30, interest: 'code' }));
  assert.match(result.notice, /30-minute path/);
  assert.match(result.notice, /small code fixes/);
  assert.equal(result.matches.length, 3);
  for (const match of result.matches) {
    assert.ok(match.recipe.timeMinutes <= 30);
  }
});

test('accessible reporting is the top match for a 30-minute design quick win', () => {
  const result = getMatches(validAnswers({
    skills: ['design'],
    confidence: 'new',
    time: 30,
    interest: 'design',
    goal: 'quick-win'
  }));
  assert.equal(result.matches[0].recipe.id, 'a11y-audit');
  assert.match(result.matches[0].reasons.join(' '), /design/);
  assert.equal(result.notice, null);
});

test('writing + docs ranks documentation work at the top', () => {
  const result = getMatches(validAnswers({
    skills: ['writing'],
    confidence: 'some',
    time: 120,
    interest: 'docs',
    goal: 'learn'
  }));
  assert.ok(['docs-link', 'docs-clarify', 'usage-example'].includes(result.matches[0].recipe.id));
  assert.equal(result.matches[0].recipe.category, 'docs');
  assert.ok(result.matches.some((match) => match.recipe.category === 'docs'));
});

test('translation requires a language other than English, with an honest notice', () => {
  const englishOnly = getMatches(validAnswers({
    skills: ['languages'],
    confidence: 'some',
    time: 30,
    languages: ['english'],
    interest: 'translation',
    goal: 'help-projects'
  }));
  assert.match(englishOnly.notice, /human language other than English/);
  assert.equal(englishOnly.matches.length, 3);
  assert.ok(englishOnly.matches.every((match) => !match.recipe.requiresNonEnglish));

  const withHindi = getMatches(validAnswers({
    skills: ['languages'],
    confidence: 'some',
    time: 30,
    languages: ['english', 'hindi'],
    interest: 'translation',
    goal: 'help-projects'
  }));
  assert.equal(withHindi.matches[0].recipe.id, 'translate-strings');
  assert.equal(withHindi.notice, null);
});

test('a weekend and a matching language unlock longer translation docs work', () => {
  const result = getMatches(validAnswers({
    skills: ['languages', 'writing'],
    confidence: 'some',
    time: 120,
    languages: ['english', 'hindi'],
    interest: 'translation',
    goal: 'learn'
  }));
  assert.equal(result.matches[0].recipe.id, 'translate-docs');
  assert.equal(result.matches[0].recipe.timeMinutes, 120);
  assert.equal(result.notice, null);
});

test('a weekend unlocks the long test-writing recipe for a matching profile', () => {
  const result = getMatches(validAnswers({
    skills: ['testing', 'code'],
    confidence: 'ready',
    time: 240,
    interest: 'testing',
    goal: 'learn'
  }));
  assert.equal(result.matches[0].recipe.id, 'add-test');
  assert.equal(result.matches[0].recipe.timeMinutes, 240);
});

test('confidence shifts the mix toward gentler or more ambitious stages', () => {
  const base = validAnswers({
    skills: ['design', 'code'],
    time: 240,
    interest: 'design',
    goal: 'learn'
  });
  const firstTimer = getMatches({ ...base, confidence: 'new' });
  const ready = getMatches({ ...base, confidence: 'ready' });

  assert.ok(firstTimer.matches.some((match) => match.recipe.id === 'a11y-audit'));
  assert.ok(!ready.matches.some((match) => match.recipe.id === 'a11y-audit'));
  assert.ok(ready.matches.some((match) => match.recipe.id === 'small-bug-fix'));

  const averageStage = (result) =>
    result.matches.reduce((sum, match) => sum + match.recipe.stage, 0) / result.matches.length;
  assert.ok(averageStage(ready) > averageStage(firstTimer));
});

test('the skill-building ladder connects first steps to code changes', () => {
  const followChain = (startId) => {
    const chain = [];
    let current = getRecipeById(startId);
    while (current) {
      chain.push(current.id);
      assert.ok(chain.length <= 6, 'ladder loop detected from ' + startId);
      current = current.nextRecipeId ? getRecipeById(current.nextRecipeId) : null;
    }
    return chain;
  };

  const docsChain = followChain('docs-link');
  assert.deepEqual(docsChain, ['docs-link', 'docs-clarify', 'usage-example', 'add-test', 'small-bug-fix']);

  assert.deepEqual(followChain('a11y-audit'), ['a11y-audit', 'a11y-css-fix', 'small-bug-fix']);
  assert.deepEqual(followChain('triage-bug'), ['triage-bug', 'stale-issue-check', 'test-setup', 'add-test', 'small-bug-fix']);
  assert.deepEqual(followChain('translate-strings'), ['translate-strings', 'translate-docs']);
});

test('results are never three recipes from the same primary category', () => {
  const result = getMatches(validAnswers({
    skills: ['testing', 'code', 'organising'],
    confidence: 'some',
    time: 240,
    interest: 'testing',
    goal: 'help-projects'
  }));
  const categories = result.matches.map((match) => match.recipe.category);
  assert.ok(new Set(categories).size >= 2, 'expected category variety, got ' + categories.join(', '));
});

test('normalization handles missing, invalid, and mixed answers', () => {
  assert.deepEqual(normalizeAnswers(undefined), DEFAULT_ANSWERS);
  assert.deepEqual(
    normalizeAnswers({
      skills: ['unsure', 'writing', 'writing', 'unknown'],
      confidence: 'nope',
      time: 999,
      languages: ['klingon', 'spanish', 'spanish'],
      interest: 'nope',
      goal: 'nope'
    }),
    { skills: ['writing'], confidence: 'some', time: 120, languages: ['spanish'], interest: 'mix', goal: 'learn' }
  );
  assert.deepEqual(
    normalizeAnswers({ skills: [], confidence: 'ready', time: '30', languages: [], interest: 'docs', goal: 'quick-win' }),
    { skills: ['unsure'], confidence: 'ready', time: 30, languages: ['english'], interest: 'docs', goal: 'quick-win' }
  );
});

test('every combination of answers returns three valid, time-eligible matches', () => {
  const skillSets = [[]].concat(
    ALL_SKILLS.map((skill) => [skill]),
    [ALL_SKILLS]
  );
  const languageSets = [['english'], ['english', 'spanish']];

  let combinations = 0;
  for (const time of TIME_OPTIONS.map((option) => option.value)) {
    for (const confidence of CONFIDENCE_KEYS) {
      for (const interest of INTEREST_KEYS) {
        for (const goal of GOAL_KEYS) {
          for (const skills of skillSets) {
            for (const languages of languageSets) {
              const answers = { skills, confidence, time, languages, interest, goal };
              const result = getMatches(answers);
              combinations += 1;

              assert.equal(result.matches.length, 3, JSON.stringify(answers));
              const ids = new Set(result.matches.map((match) => match.recipe.id));
              assert.equal(ids.size, 3, JSON.stringify(answers));
              const categories = result.matches.map((match) => match.recipe.category);
              assert.ok(new Set(categories).size >= 2, 'category variety failed for ' + JSON.stringify(answers));

              for (const match of result.matches) {
                assert.ok(match.recipe.timeMinutes <= time, JSON.stringify(answers));
                assert.ok(Number.isFinite(match.score));
                assert.ok(match.reasons.length >= 1 && match.reasons.length <= 3);
                if (languages.length === 1) {
                  assert.ok(!match.recipe.requiresNonEnglish, 'translation leaked for English-only answers');
                }
              }

              if (interest === 'translation' && languages.length === 1) {
                assert.match(result.notice, /language other than English/);
              }
              if (languages.length > 1 && interest === 'translation') {
                assert.equal(result.notice, null);
              }
              if (time === 30 && interest === 'code') {
                assert.match(result.notice, /30-minute path/);
              }
            }
          }
        }
      }
    }
  }
  assert.ok(combinations > 4000, 'expected an exhaustive sweep, got ' + combinations);
});

test('all language and confidence metadata is well-formed', () => {
  assert.ok('english' in LANGUAGES && 'hindi' in LANGUAGES && 'other' in LANGUAGES);
  assert.deepEqual(Object.keys(STAGES).sort(), ['1', '2', '3']);
  assert.equal(Object.keys(SKILLS).length, 7);
  assert.equal(Object.keys(INTERESTS).length, 7);
  assert.equal(Object.keys(GOALS).length, 4);
});
