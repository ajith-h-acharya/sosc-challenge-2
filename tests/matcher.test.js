'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Matcher = require('../matcher.js');

const ALL_SKILLS = Object.keys(Matcher.SKILLS).filter((skill) => skill !== 'unsure');
const INTEREST_KEYS = Object.keys(Matcher.INTERESTS);
const GOAL_KEYS = Object.keys(Matcher.GOALS);

function validAnswers(overrides) {
  return Object.assign({ skills: ['writing'], time: 120, interest: 'docs', goal: 'learn' }, overrides);
}

test('contains eight well-formed recipes with unique ids', () => {
  assert.equal(Matcher.RECIPES.length, 8);
  const ids = new Set();

  for (const recipe of Matcher.RECIPES) {
    assert.ok(!ids.has(recipe.id), 'duplicate id: ' + recipe.id);
    ids.add(recipe.id);

    assert.ok(recipe.title.length > 0);
    assert.ok(recipe.summary.length > 0);
    assert.ok(['docs', 'testing', 'design', 'translation'].includes(recipe.category));
    assert.ok(Matcher.CATEGORY_ICONS[recipe.category]);
    assert.ok(recipe.timeLabel.length > 0);
    assert.ok(recipe.linkLabel.length > 0);
    assert.ok(recipe.goodToKnow.length > 0);
    assert.ok(recipe.searchQuery.length > 0);
    assert.equal(recipe.steps.length, 3);

    assert.ok(recipe.skills.length > 0);
    recipe.skills.forEach((skill) => assert.ok(skill in Matcher.SKILLS));
    assert.ok(recipe.interests.length > 0);
    recipe.interests.forEach((interest) => assert.ok(interest in Matcher.INTERESTS));
    assert.ok(recipe.goals.length > 0);
    recipe.goals.forEach((goal) => assert.ok(goal in Matcher.GOALS));
  }
});

test('every recipe links to a valid encoded GitHub search URL', () => {
  for (const recipe of Matcher.RECIPES) {
    const url = Matcher.getSearchUrl(recipe);
    assert.match(url, /^https:\/\/github\.com\/search\?q=[^&]+&type=issues$/);
    assert.equal(decodeURIComponent(url.split('q=')[1].split('&type=')[0]), recipe.searchQuery);
  }
});

test('default answers return three eligible matches with reasons', () => {
  const result = Matcher.getMatches(Matcher.DEFAULT_ANSWERS);
  assert.equal(result.matches.length, 3);

  const seen = new Set();
  for (const match of result.matches) {
    assert.ok(match.recipe.timeMinutes <= 120);
    assert.ok(!seen.has(match.recipe.id));
    seen.add(match.recipe.id);
    assert.ok(match.reasons.length >= 1 && match.reasons.length <= 3);
    assert.equal(typeof match.score, 'number');
  }
});

test('30-minute results never recommend a longer task', () => {
  for (const interest of INTEREST_KEYS) {
    const result = Matcher.getMatches(validAnswers({ time: 30, interest, skills: ['unsure'] }));
    assert.equal(result.matches.length, 3);
    for (const match of result.matches) {
      assert.ok(match.recipe.timeMinutes <= 30);
    }
  }
});

test('a 30-minute code interest shows an honest notice and closest fits', () => {
  const result = Matcher.getMatches(validAnswers({ time: 30, interest: 'code' }));
  assert.match(result.notice, /30-minute path/);
  assert.equal(result.matches.length, 3);
  for (const match of result.matches) {
    assert.ok(match.recipe.timeMinutes <= 30);
  }
});

test('accessible reporting is the top match for a 30-minute design quick win', () => {
  const result = Matcher.getMatches(validAnswers({
    skills: ['design'],
    time: 30,
    interest: 'design',
    goal: 'quick-win'
  }));
  assert.equal(result.matches[0].recipe.id, 'a11y-audit');
  assert.match(result.matches[0].reasons.join(' '), /design/);
});

test('writing + docs ranks documentation work at the top', () => {
  const result = Matcher.getMatches(validAnswers({
    skills: ['writing'],
    time: 120,
    interest: 'docs',
    goal: 'learn'
  }));
  assert.ok(['docs-link', 'usage-example', 'test-setup'].includes(result.matches[0].recipe.id));
  assert.ok(result.matches.some((match) => match.recipe.category === 'docs'));
});

test('translation interest surfaces the translation recipe', () => {
  const result = Matcher.getMatches(validAnswers({
    skills: ['languages'],
    time: 30,
    interest: 'translation',
    goal: 'help-projects'
  }));
  assert.equal(result.matches[0].recipe.id, 'translate-strings');
  assert.equal(result.notice, null);
});

test('a weekend unlocks the long test-writing recipe for a matching profile', () => {
  const result = Matcher.getMatches(validAnswers({
    skills: ['testing', 'code'],
    time: 240,
    interest: 'testing',
    goal: 'learn'
  }));
  assert.equal(result.matches[0].recipe.id, 'add-test');
  assert.equal(result.matches[0].recipe.timeMinutes, 240);
});

test('results are never three recipes from the same primary category', () => {
  const result = Matcher.getMatches(validAnswers({
    skills: ['testing', 'code', 'organising'],
    time: 240,
    interest: 'testing',
    goal: 'help-projects'
  }));
  const categories = result.matches.map((match) => match.recipe.category);
  assert.ok(new Set(categories).size >= 2, 'expected category variety, got ' + categories.join(', '));
});

test('normalization handles missing, invalid, and mixed answers', () => {
  assert.deepEqual(Matcher.normalizeAnswers(undefined), Matcher.DEFAULT_ANSWERS);
  assert.deepEqual(
    Matcher.normalizeAnswers({ skills: ['unsure', 'writing', 'writing', 'unknown'], time: 999, interest: 'nope', goal: 'nope' }),
    { skills: ['writing'], time: 120, interest: 'mix', goal: 'learn' }
  );
  assert.deepEqual(
    Matcher.normalizeAnswers({ skills: [], time: 30, interest: 'docs', goal: 'quick-win' }),
    { skills: ['unsure'], time: 30, interest: 'docs', goal: 'quick-win' }
  );
});

test('every combination of answers returns three valid, time-eligible matches', () => {
  const skillSets = [[]].concat(
    ALL_SKILLS.map((skill) => [skill]),
    [ALL_SKILLS]
  );

  let combinations = 0;
  for (const time of [30, 120, 240]) {
    for (const interest of INTEREST_KEYS) {
      for (const goal of GOAL_KEYS) {
        for (const skills of skillSets) {
          const result = Matcher.getMatches({ skills, time, interest, goal });
          combinations += 1;

          assert.equal(result.matches.length, 3, JSON.stringify({ skills, time, interest, goal }));
          const ids = new Set(result.matches.map((match) => match.recipe.id));
          assert.equal(ids.size, 3);
          for (const match of result.matches) {
            assert.ok(match.recipe.timeMinutes <= time);
            assert.ok(Number.isFinite(match.score));
            assert.ok(match.reasons.length >= 1);
          }
        }
      }
    }
  }
  assert.ok(combinations > 500);
});

test('buildPlanText includes all matches, links, and the posting reminder', () => {
  const result = Matcher.getMatches(validAnswers({}));
  const text = Matcher.buildPlanText(result);

  for (const match of result.matches) {
    assert.ok(text.includes(match.recipe.title));
    assert.ok(text.includes(Matcher.getSearchUrl(match.recipe)));
  }
  assert.ok(text.includes('Before you post: read CONTRIBUTING'));
  assert.ok(text.includes('Why it fits:'));
});
