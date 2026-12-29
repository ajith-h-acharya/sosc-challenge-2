import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AiError,
  validateAiPayload,
  parseAiContent,
  requestProxyPlan,
  requestByokPlan
} from '../src/lib/ai.js';
import { buildAiMessages } from '../src/lib/prompt.js';
import { RECIPES, getRecipeById, normalizeAnswers, DEFAULT_ANSWERS } from '../src/lib/matcher.js';
import { getTermsForRecipe } from '../src/lib/plan.js';

const validPayload = {
  plan: [
    { time: '0-10 min', title: 'Step one', detail: 'Do the first small thing.' },
    { time: '10-25 min', title: 'Step two', detail: 'Do the second small thing.' },
    { time: '25-45 min', title: 'Step three', detail: 'Check the work and gather evidence.' },
    { time: '45-60 min', title: 'Step four', detail: 'Share the contribution politely.' }
  ],
  terms: [
    { term: 'Issue', explanation: 'A tracked task or bug report in a project.' },
    { term: 'Pull request', explanation: 'A request to merge your changes into the project.' }
  ]
};

function jsonResponse(payload, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload
  };
}

test('validateAiPayload accepts and trims a valid response', () => {
  const result = validateAiPayload({
    plan: validPayload.plan.map((step) => ({ ...step, title: '  ' + step.title + '  ' })),
    terms: validPayload.terms
  });
  assert.equal(result.plan.length, 4);
  assert.equal(result.plan[0].title, 'Step one');
  assert.equal(result.terms.length, 2);
});

test('validateAiPayload caps oversized lists and strings to safe limits', () => {
  const manyPlan = Array.from({ length: 7 }, (_, index) => ({
    time: 'x'.repeat(50),
    title: 'T'.repeat(200),
    detail: 'D'.repeat(500)
  }));
  const manyTerms = Array.from({ length: 7 }, () => ({
    term: 'K'.repeat(100),
    explanation: 'E'.repeat(500)
  }));
  const result = validateAiPayload({ plan: manyPlan, terms: manyTerms });

  assert.equal(result.plan.length, 5);
  assert.equal(result.terms.length, 5);
  assert.equal(result.plan[0].time.length, 24);
  assert.equal(result.plan[0].title.length, 80);
  assert.equal(result.plan[0].detail.length, 300);
  assert.equal(result.terms[0].term.length, 50);
  assert.equal(result.terms[0].explanation.length, 280);
});

test('validateAiPayload rejects malformed or too-small payloads', () => {
  const badInputs = [
    null,
    [],
    'text',
    {},
    { plan: validPayload.plan, terms: [] },
    { plan: validPayload.plan, terms: [validPayload.terms[0]] },
    { plan: validPayload.plan.slice(0, 2), terms: validPayload.terms },
    { plan: [{}], terms: validPayload.terms },
    { plan: validPayload.plan.map((step) => ({ ...step, detail: '   ' })), terms: validPayload.terms },
    { plan: validPayload.plan, terms: [{ term: 'x' }] },
    { plan: [...validPayload.plan, null], terms: validPayload.terms }
  ];

  for (const input of badInputs) {
    assert.throws(() => validateAiPayload(input), (error) => error instanceof AiError && error.code === 'INVALID_RESPONSE');
  }
});

test('parseAiContent parses raw, fenced, and wrapped JSON', () => {
  const raw = JSON.stringify(validPayload);
  const rawResult = parseAiContent(raw);
  assert.equal(rawResult.plan.length, 4);

  const fenced = '```json\n' + raw + '\n```';
  assert.equal(parseAiContent(fenced).terms.length, 2);

  const wrapped = 'Here is your plan:\n' + raw + '\nHope that helps!';
  assert.equal(parseAiContent(wrapped).plan[0].title, 'Step one');
});

test('parseAiContent rejects empty, prose-only, and invalid JSON', () => {
  for (const input of ['', '   ', 'No JSON here', '{not valid json}', '{"plan":[]}', null, undefined]) {
    assert.throws(() => parseAiContent(input), (error) => error instanceof AiError && error.code === 'INVALID_RESPONSE');
  }
});

test('buildAiMessages includes the profile, recipe, plan, and glossary without needing JSON files at runtime', () => {
  const recipe = getRecipeById('docs-link');
  const answers = normalizeAnswers({
    skills: ['writing'],
    confidence: 'new',
    time: 30,
    languages: ['english', 'spanish'],
    programmingLanguages: ['python', 'javascript'],
    interest: 'docs',
    goal: 'quick-win'
  });
  const terms = getTermsForRecipe(recipe);
  const messages = buildAiMessages(recipe, answers, terms);

  assert.equal(messages.length, 2);
  assert.equal(messages[0].role, 'system');
  assert.equal(messages[1].role, 'user');
  assert.match(messages[0].content, /ONLY valid JSON/);
  assert.match(messages[0].content, /CONTRIBUTING/);
  assert.match(messages[1].content, /Write clearly/);
  assert.match(messages[1].content, /This would be my first contribution/);
  assert.match(messages[1].content, /About 30 minutes/);
  assert.match(messages[1].content, /English, Spanish/);
  assert.match(messages[1].content, /Programming languages they chose to work in[^:]*: Python, JavaScript/);
  assert.match(messages[1].content, /Docs & writing/);
  assert.match(messages[1].content, /A quick win/);
  assert.ok(messages[1].content.includes(recipe.title));
  assert.ok(messages[1].content.includes(recipe.firstHourPlan[0].title));
  assert.ok(messages[1].content.includes(terms[0].term));
  assert.ok(messages[1].content.includes(terms[0].explanation));
  assert.ok(!messages[1].content.includes('undefined'));

  const noPreference = buildAiMessages(
    recipe,
    normalizeAnswers({ ...DEFAULT_ANSWERS, programmingLanguages: [] }),
    terms
  );
  assert.match(noPreference[1].content, /Programming languages they chose to work in[^:]*: No preference \(any language\)/);
  assert.match(messages[0].content, /never claim a repository uses a language/i);
});

test('requestProxyPlan returns a validated plan from the serverless endpoint', async () => {
  let captured;
  const fetchImpl = async (url, options) => {
    captured = { url, options };
    return jsonResponse({ ...validPayload, source: 'ai' });
  };

  const result = await requestProxyPlan({
    recipeId: 'docs-link',
    answers: DEFAULT_ANSWERS,
    fetchImpl
  });

  assert.equal(captured.url, '/api/plan');
  assert.equal(captured.options.method, 'POST');
  assert.equal(captured.options.headers['Content-Type'], 'application/json');
  assert.equal(JSON.parse(captured.options.body).recipeId, 'docs-link');
  assert.equal(result.plan.length, 4);
  assert.equal(result.terms.length, 2);
  assert.equal(result.source, undefined);
});

test('requestProxyPlan reports unconfigured or missing proxies clearly', async () => {
  await assert.rejects(
    () => requestProxyPlan({
      recipeId: 'docs-link',
      answers: DEFAULT_ANSWERS,
      fetchImpl: async () => jsonResponse({}, 404)
    }),
    (error) => error instanceof AiError && error.code === 'PROXY_UNAVAILABLE' && /own API key/i.test(error.message)
  );

  await assert.rejects(
    () => requestProxyPlan({
      recipeId: 'docs-link',
      answers: DEFAULT_ANSWERS,
      fetchImpl: async () => jsonResponse({ code: 'AI_NOT_CONFIGURED', error: 'Proxy is not configured.' }, 503)
    }),
    (error) => error instanceof AiError && error.code === 'PROXY_UNAVAILABLE' && /Proxy is not configured/.test(error.message)
  );

  await assert.rejects(
    () => requestProxyPlan({
      recipeId: 'docs-link',
      answers: DEFAULT_ANSWERS,
      fetchImpl: async () => jsonResponse({ error: 'Provider failed.' }, 500)
    }),
    (error) => error instanceof AiError && error.code === 'PROXY_ERROR' && /Provider failed/.test(error.message)
  );

  // Static hosts can reply with an HTML page instead of JSON; treat that as no proxy.
  await assert.rejects(
    () => requestProxyPlan({
      recipeId: 'docs-link',
      answers: DEFAULT_ANSWERS,
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        json: async () => { throw new SyntaxError('Unexpected token <'); }
      })
    }),
    (error) => error instanceof AiError && error.code === 'PROXY_UNAVAILABLE' && /own API key/i.test(error.message)
  );
});

test('requestProxyPlan handles network errors and timeouts', async () => {
  await assert.rejects(
    () => requestProxyPlan({
      recipeId: 'docs-link',
      answers: DEFAULT_ANSWERS,
      fetchImpl: async () => { throw new TypeError('fetch failed'); }
    }),
    (error) => error instanceof AiError && error.code === 'NETWORK'
  );

  const hangingFetch = (url, options) => new Promise((resolve, reject) => {
    options.signal.addEventListener('abort', () => {
      const error = new Error('Aborted');
      error.name = 'AbortError';
      reject(error);
    });
  });

  await assert.rejects(
    () => requestProxyPlan({
      recipeId: 'docs-link',
      answers: DEFAULT_ANSWERS,
      fetchImpl: hangingFetch,
      timeoutMs: 10
    }),
    (error) => error instanceof AiError && error.code === 'TIMEOUT'
  );
});

test('requestByokPlan calls the user endpoint and parses fenced JSON', async () => {
  const recipe = getRecipeById('docs-link');
  const answers = normalizeAnswers(DEFAULT_ANSWERS);
  const messages = buildAiMessages(recipe, answers, getTermsForRecipe(recipe));

  let captured;
  const fetchImpl = async (url, options) => {
    captured = { url, options };
    return jsonResponse({
      choices: [{ message: { content: '```json\n' + JSON.stringify(validPayload) + '\n```' } }]
    });
  };

  const result = await requestByokPlan({
    endpoint: 'https://provider.example/v1/chat/completions',
    model: 'free-model',
    apiKey: 'test-key-123',
    messages,
    fetchImpl
  });

  assert.equal(captured.url, 'https://provider.example/v1/chat/completions');
  assert.equal(captured.options.method, 'POST');
  assert.equal(captured.options.headers.Authorization, 'Bearer test-key-123');
  const sent = JSON.parse(captured.options.body);
  assert.equal(sent.model, 'free-model');
  assert.equal(sent.messages.length, 2);
  assert.equal(result.plan.length, 4);
  assert.equal(result.terms.length, 2);
});

test('requestByokPlan enforces configuration and safe endpoints before fetching', async () => {
  let called = false;
  const fetchImpl = async () => { called = true; return jsonResponse({}); };
  const base = { messages: [], fetchImpl };

  await assert.rejects(
    () => requestByokPlan({ ...base, endpoint: '', model: 'm', apiKey: 'k' }),
    (error) => error instanceof AiError && error.code === 'CONFIG'
  );
  await assert.rejects(
    () => requestByokPlan({ ...base, endpoint: 'not a url', model: 'm', apiKey: 'k' }),
    (error) => error instanceof AiError && error.code === 'CONFIG'
  );
  await assert.rejects(
    () => requestByokPlan({ ...base, endpoint: 'http://provider.example/v1', model: 'm', apiKey: 'k' }),
    (error) => error instanceof AiError && error.code === 'CONFIG' && /https/.test(error.message)
  );
  await assert.rejects(
    () => requestByokPlan({ ...base, endpoint: 'https://provider.example/v1', model: 'm', apiKey: '' }),
    (error) => error instanceof AiError && error.code === 'CONFIG'
  );
  assert.equal(called, false);

  const localFetch = async (url) => {
    called = true;
    return jsonResponse({ choices: [{ message: { content: JSON.stringify(validPayload) } }] });
  };
  const result = await requestByokPlan({
    endpoint: 'http://localhost:11434/v1/chat/completions',
    model: 'local-model',
    apiKey: 'local-key',
    messages: [],
    fetchImpl: localFetch
  });
  assert.equal(called, true);
  assert.equal(result.plan.length, 4);
});

test('requestByokPlan handles auth, provider, network, and malformed responses', async () => {
  const request = (fetchImpl) => requestByokPlan({
    endpoint: 'https://provider.example/v1/chat/completions',
    model: 'free-model',
    apiKey: 'super-secret-key',
    messages: [],
    fetchImpl
  });

  await assert.rejects(
    () => request(async () => jsonResponse({ error: { message: 'Bad credentials' } }, 401)),
    (error) => error instanceof AiError &&
      error.code === 'AUTH' &&
      /rejected the API key/.test(error.message) &&
      !error.message.includes('super-secret-key')
  );

  await assert.rejects(
    () => request(async () => jsonResponse({ error: { message: 'Rate limit' } }, 429)),
    (error) => error instanceof AiError && error.code === 'PROVIDER' && /Rate limit/.test(error.message)
  );

  await assert.rejects(
    () => request(async () => { throw new TypeError('Failed to fetch'); }),
    (error) => error instanceof AiError && error.code === 'NETWORK' && /CORS/.test(error.message)
  );

  await assert.rejects(
    () => request(async () => jsonResponse({ choices: [] })),
    (error) => error instanceof AiError && error.code === 'INVALID_RESPONSE'
  );
});

test('every recipe can build an AI prompt', () => {
  const answers = normalizeAnswers(DEFAULT_ANSWERS);
  for (const recipe of RECIPES) {
    const messages = buildAiMessages(recipe, answers, getTermsForRecipe(recipe));
    assert.equal(messages.length, 2);
    assert.ok(messages[1].content.includes(recipe.title));
    assert.ok(messages[1].content.includes(recipe.firstHourPlan[0].title));
  }
});
