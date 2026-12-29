import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RECIPES,
  DEFAULT_ANSWERS,
  getMatches,
  getSearchUrl,
  normalizeAnswers,
  timeLabelFor
} from '../src/lib/matcher.js';
import {
  countPlanDone,
  getTermsForRecipe,
  getGlossaryTerm,
  buildStaticPlan,
  buildPlanText,
  buildRecipePlanText
} from '../src/lib/plan.js';

test('every recipe has a built-in first-hour plan with glossary terms', () => {
  const answers = normalizeAnswers(DEFAULT_ANSWERS);

  for (const recipe of RECIPES) {
    const plan = buildStaticPlan(recipe, answers);
    assert.equal(plan.source, 'built-in');
    assert.equal(plan.plan.length, 4);
    assert.ok(plan.note.length > 20);

    plan.plan.forEach((step, index) => {
      assert.equal(step.time, recipe.firstHourPlan[index].time);
      assert.equal(step.title, recipe.firstHourPlan[index].title);
      assert.equal(step.detail, recipe.firstHourPlan[index].detail);
    });

    assert.equal(plan.terms.length, recipe.termIds.length);
    for (const entry of plan.terms) {
      assert.ok(entry.id);
      assert.ok(entry.term.length > 0);
      assert.ok(entry.explanation.length > 20);
      const fromGlossary = getGlossaryTerm(entry.id);
      assert.deepEqual(fromGlossary, entry);
    }
  }
});

test('built-in plan notes adapt to time and confidence', () => {
  const recipe = RECIPES[0];
  const quick = buildStaticPlan(recipe, normalizeAnswers({
    ...DEFAULT_ANSWERS,
    time: 30,
    confidence: 'new'
  }));
  assert.match(quick.note, /30 minutes/);
  assert.match(quick.note, /first contribution/);

  const weekend = buildStaticPlan(recipe, normalizeAnswers({
    ...DEFAULT_ANSWERS,
    time: 240,
    confidence: 'ready'
  }));
  assert.match(weekend.note, /weekend/i);
  assert.match(weekend.note, /basics/);
});

test('built-in plan notes say honestly when a task is longer than the chosen time', () => {
  const weekendRecipe = RECIPES.find((item) => item.id === 'small-bug-fix');
  const twoHours = buildStaticPlan(weekendRecipe, normalizeAnswers({
    ...DEFAULT_ANSWERS,
    time: 120
  }));
  assert.match(twoHours.note, /a weekend/i);
  assert.match(twoHours.note, /about 2 hours/i);
  assert.doesNotMatch(twoHours.note, /use your remaining time to finish/i);

  const shortWindow = buildStaticPlan(weekendRecipe, normalizeAnswers({
    ...DEFAULT_ANSWERS,
    time: 30
  }));
  assert.match(shortWindow.note, /about 30 minutes/i);
  assert.match(shortWindow.note, /solid start/i);

  const fitting = buildStaticPlan(RECIPES.find((item) => item.id === 'docs-link'), normalizeAnswers({
    ...DEFAULT_ANSWERS,
    time: 120
  }));
  assert.match(fitting.note, /2-hour window/);
});

test('built-in plans are defensive copies, not the recipe objects', () => {
  const recipe = RECIPES[0];
  const plan = buildStaticPlan(recipe, normalizeAnswers(DEFAULT_ANSWERS));
  assert.notEqual(plan.plan, recipe.firstHourPlan);
  assert.notEqual(plan.plan[0], recipe.firstHourPlan[0]);
  plan.plan[0].title = 'Changed in a test';
  assert.notEqual(recipe.firstHourPlan[0].title, 'Changed in a test');
});

test('countPlanDone only counts ticks that belong to the displayed plan', () => {
  assert.equal(countPlanDone(undefined, 4), 0);
  assert.equal(countPlanDone('not-an-array', 4), 0);
  assert.equal(countPlanDone([], 4), 0);
  assert.equal(countPlanDone([true, false, true, true], 4), 3);
  assert.equal(countPlanDone([true, true, true, true], 3), 3, 'extra saved ticks are ignored');
  assert.equal(countPlanDone([true, false], 4), 1);
});

test('getTermsForRecipe skips unknown glossary ids safely', () => {
  const fakeRecipe = { termIds: ['issue', 'not-a-real-term', 'pull-request'] };
  const terms = getTermsForRecipe(fakeRecipe);
  assert.deepEqual(terms.map((entry) => entry.id), ['issue', 'pull-request']);
  assert.equal(getGlossaryTerm('not-a-real-term'), null);
});

test('buildPlanText includes all matches, links, and the posting reminder', () => {
  const result = getMatches(DEFAULT_ANSWERS);
  const text = buildPlanText(result);

  for (const match of result.matches) {
    assert.ok(text.includes(match.recipe.title));
    assert.ok(text.includes(getSearchUrl(match.recipe)));
  }
  assert.ok(text.includes('Before you post: read CONTRIBUTING'));
  assert.ok(text.includes('Why it fits:'));
  assert.ok(text.includes('Two-Hour Contributor — my plan'));
});

test('buildRecipePlanText includes the plan, terms, checklist, and link', () => {
  const recipe = RECIPES.find((item) => item.id === 'docs-link');
  const answers = normalizeAnswers({ ...DEFAULT_ANSWERS, time: 30, confidence: 'new', interest: 'docs', goal: 'quick-win' });
  const match = getMatches(answers).matches.find((entry) => entry.recipe.id === 'docs-link');
  const text = buildRecipePlanText({
    recipe,
    answers,
    reasons: match ? match.reasons : []
  });

  assert.ok(text.includes(recipe.title));
  assert.ok(text.includes('Estimated time: ' + timeLabelFor(recipe.timeMinutes)));
  for (const step of recipe.firstHourPlan) {
    assert.ok(text.includes(step.time));
    assert.ok(text.includes(step.title));
    assert.ok(text.includes(step.detail));
  }
  for (const term of getTermsForRecipe(recipe)) {
    assert.ok(text.includes(term.term));
    assert.ok(text.includes(term.explanation));
  }
  for (const step of recipe.steps) {
    assert.ok(text.includes(step));
  }
  assert.ok(text.includes(getSearchUrl(recipe)));
  assert.ok(text.includes('Before you post: read CONTRIBUTING'));
});

test('copied plan text keeps the selected programming-language filters in its links', () => {
  const result = getMatches({
    ...DEFAULT_ANSWERS,
    programmingLanguages: ['python', 'typescript']
  });
  const planText = buildPlanText(result);
  for (const match of result.matches) {
    assert.ok(planText.includes(getSearchUrl(match.recipe, result.answers)));
  }
  assert.ok(planText.includes(encodeURIComponent('language:Python language:TypeScript')));

  const recipe = RECIPES.find((item) => item.id === 'docs-link');
  const answers = normalizeAnswers({ ...DEFAULT_ANSWERS, programmingLanguages: ['rust'] });
  const recipeText = buildRecipePlanText({ recipe, answers });
  assert.ok(recipeText.includes(getSearchUrl(recipe, answers)));
  assert.ok(recipeText.includes(encodeURIComponent('language:Rust')));
  assert.ok(!recipeText.includes('language%3APython'));
});

test('buildRecipePlanText uses custom AI plan and terms when provided', () => {
  const recipe = RECIPES.find((item) => item.id === 'docs-link');
  const answers = normalizeAnswers(DEFAULT_ANSWERS);
  const customPlan = [
    { time: '0-5 min', title: 'Custom AI first move', detail: 'A short, tailored explanation for this person.' },
    { time: '5-15 min', title: 'Custom AI second move', detail: 'Another tailored explanation.' },
    { time: '15-25 min', title: 'Custom AI third move', detail: 'A final tailored explanation.' }
  ];
  const customTerms = [
    { term: 'Custom term', explanation: 'Custom explanation one.' },
    { term: 'Another term', explanation: 'Custom explanation two.' }
  ];

  const text = buildRecipePlanText({ recipe, answers, plan: customPlan, terms: customTerms });
  assert.ok(text.includes('Custom AI first move'));
  assert.ok(text.includes('Custom term'));
  assert.ok(!text.includes(recipe.firstHourPlan[0].title), 'static plan should be replaced');
});
