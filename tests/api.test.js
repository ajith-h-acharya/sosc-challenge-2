import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlanHandler } from '../api/plan.js';

const providerPayload = {
  plan: [
    { time: '0-10 min', title: 'Pick a target', detail: 'Choose one docs page you use and check a broken link.' },
    { time: '10-25 min', title: 'Confirm the destination', detail: 'Find the official page the link should point to.' },
    { time: '25-45 min', title: 'Check the rules', detail: 'Read CONTRIBUTING and search for duplicate issues.' },
    { time: '45-60 min', title: 'Share the fix', detail: 'Open a small pull request with the old and new link.' }
  ],
  terms: [
    { term: 'Pull request', explanation: 'A request to merge your fix into the project.' },
    { term: 'CONTRIBUTING guide', explanation: 'The file explaining how the project wants fixes submitted.' }
  ]
};

function validBody() {
  return {
    recipeId: 'docs-link',
    answers: {
      skills: ['writing'],
      confidence: 'new',
      time: 30,
      languages: ['english'],
      interest: 'docs',
      goal: 'quick-win'
    }
  };
}

function createReq(overrides = {}) {
  return {
    method: 'POST',
    headers: { 'x-forwarded-for': '198.51.100.10' },
    body: validBody(),
    ...overrides
  };
}

function createRes() {
  return {
    statusCode: 0,
    headers: {},
    body: null,
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value;
    },
    status(code) {
      this.statusCode = code;
      return {
        json: (payload) => {
          this.body = payload;
        }
      };
    }
  };
}

function providerOk(content = JSON.stringify(providerPayload)) {
  return {
    ok: true,
    status: 200,
    json: async () => ({ choices: [{ message: { content } }] })
  };
}

function configuredHandler(fetchImpl, extra = {}) {
  return createPlanHandler({
    env: {
      AI_API_KEY: 'server-secret-key',
      AI_API_URL: 'https://provider.example/v1/chat/completions',
      AI_MODEL: 'test-model'
    },
    fetchImpl,
    ...extra
  });
}

test('returns 503 AI_NOT_CONFIGURED when no server key is set', async () => {
  const handler = createPlanHandler({ env: {}, fetchImpl: async () => { throw new Error('should not fetch'); } });
  const res = createRes();
  await handler(createReq(), res);

  assert.equal(res.statusCode, 503);
  assert.equal(res.body.code, 'AI_NOT_CONFIGURED');
  assert.match(res.body.error, /built-in plan/i);
});

test('rejects unsupported methods and malformed bodies', async () => {
  const handler = configuredHandler(async () => providerOk());

  const getRes = createRes();
  await handler(createReq({ method: 'GET' }), getRes);
  assert.equal(getRes.statusCode, 405);
  assert.equal(getRes.headers.allow, 'POST');

  const badJsonRes = createRes();
  await handler(createReq({ body: '{not json' }), badJsonRes);
  assert.equal(badJsonRes.statusCode, 400);

  const arrayRes = createRes();
  await handler(createReq({ body: [] }), arrayRes);
  assert.equal(arrayRes.statusCode, 400);

  const tooLargeRes = createRes();
  await handler(createReq({ body: { recipeId: 'docs-link', padding: 'x'.repeat(12000) } }), tooLargeRes);
  assert.equal(tooLargeRes.statusCode, 413);

  const missingIdRes = createRes();
  await handler(createReq({ body: { answers: {} } }), missingIdRes);
  assert.equal(missingIdRes.statusCode, 400);

  const unknownIdRes = createRes();
  await handler(createReq({ body: { recipeId: 'not-a-recipe' } }), unknownIdRes);
  assert.equal(unknownIdRes.statusCode, 400);
});

test('builds a prompt from the curated recipe and returns validated AI output', async () => {
  let captured = null;
  const handler = configuredHandler(async (url, options) => {
    captured = { url, options };
    return providerOk();
  });

  const res = createRes();
  await handler(createReq({ headers: { 'x-forwarded-for': '198.51.100.11' } }), res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.source, 'ai');
  assert.equal(res.body.plan.length, 4);
  assert.equal(res.body.terms.length, 2);
  assert.equal(res.headers['cache-control'], 'no-store');

  assert.equal(captured.url, 'https://provider.example/v1/chat/completions');
  assert.equal(captured.options.method, 'POST');
  assert.equal(captured.options.headers.Authorization, 'Bearer server-secret-key');
  const sent = JSON.parse(captured.options.body);
  assert.equal(sent.model, 'test-model');
  assert.equal(sent.messages.length, 2);
  assert.ok(sent.messages[1].content.includes('Patch a broken documentation link'));
  assert.ok(sent.messages[1].content.includes('Write clearly'));
  assert.ok(sent.messages[1].content.includes('CONTRIBUTING guide'));
  assert.ok(!JSON.stringify(res.body).includes('server-secret-key'));
});

test('accepts a JSON string body and normalises unexpected answers', async () => {
  let captured = null;
  const handler = configuredHandler(async (url, options) => {
    captured = { url, options };
    return providerOk();
  });
  const res = createRes();
  await handler(createReq({
    headers: { 'x-forwarded-for': '198.51.100.12' },
    body: JSON.stringify({
      recipeId: 'translate-docs',
      answers: {
        skills: 'bad',
        time: 999,
        confidence: 'wat',
        languages: 'nope',
        programmingLanguages: ['rust', 'cobol', 'rust', 'python']
      }
    })
  }), res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.source, 'ai');
  assert.equal(res.body.plan.length, 4);
  const sent = JSON.parse(captured.options.body);
  assert.match(sent.messages[1].content, /Programming languages they chose to work in[^:]*: Python, Rust/);
  assert.doesNotMatch(sent.messages[1].content, /cobol/i);
});

test('handles provider errors, malformed output, and timeouts without leaking the key', async () => {
  const errorHandler = configuredHandler(async () => ({
    ok: false,
    status: 500,
    json: async () => ({ error: { message: 'internal provider detail', key: 'server-secret-key' } })
  }));
  const errorRes = createRes();
  await errorHandler(createReq({ headers: { 'x-forwarded-for': '198.51.100.13' } }), errorRes);
  assert.equal(errorRes.statusCode, 502);
  assert.match(errorRes.body.error, /provider returned an error/i);
  assert.ok(!JSON.stringify(errorRes.body).includes('server-secret-key'));

  const badJsonHandler = configuredHandler(async () => providerOk('this is not JSON'));
  const badJsonRes = createRes();
  await badJsonHandler(createReq({ headers: { 'x-forwarded-for': '198.51.100.14' } }), badJsonRes);
  assert.equal(badJsonRes.statusCode, 502);
  assert.match(badJsonRes.body.error, /built-in plan|JSON/i);

  const missingTermsHandler = configuredHandler(async () => providerOk(JSON.stringify({ plan: providerPayload.plan, terms: [] })));
  const missingTermsRes = createRes();
  await missingTermsHandler(createReq({ headers: { 'x-forwarded-for': '198.51.100.15' } }), missingTermsRes);
  assert.equal(missingTermsRes.statusCode, 502);

  const hangingFetch = (url, options) => new Promise((resolve, reject) => {
    options.signal.addEventListener('abort', () => {
      const error = new Error('Aborted');
      error.name = 'AbortError';
      reject(error);
    });
  });
  const timeoutHandler = configuredHandler(hangingFetch, { timeoutMs: 10 });
  const timeoutRes = createRes();
  await timeoutHandler(createReq({ headers: { 'x-forwarded-for': '198.51.100.16' } }), timeoutRes);
  assert.equal(timeoutRes.statusCode, 504);
  assert.match(timeoutRes.body.error, /built-in plan/i);
});

test('rejects provider URLs that would send the key over plain HTTP', async () => {
  let called = false;
  const handler = createPlanHandler({
    env: {
      AI_API_KEY: 'server-secret-key',
      AI_API_URL: 'http://provider.example/v1/chat/completions',
      AI_MODEL: 'test-model'
    },
    fetchImpl: async () => {
      called = true;
      return providerOk();
    }
  });
  const res = createRes();
  await handler(createReq({ headers: { 'x-forwarded-for': '198.51.100.17' } }), res);

  assert.equal(res.statusCode, 503);
  assert.equal(res.body.code, 'AI_NOT_CONFIGURED');
  assert.equal(called, false);
});

test('rate limits repeated requests from the same address', async () => {
  const handler = configuredHandler(async () => providerOk());
  const results = [];
  for (let i = 0; i < 11; i += 1) {
    const res = createRes();
    await handler(createReq({ headers: { 'x-forwarded-for': '203.0.113.50' } }), res);
    results.push(res.statusCode);
  }

  assert.deepEqual(results.slice(0, 10), Array(10).fill(200));
  assert.equal(results[10], 429);

  const otherRes = createRes();
  await handler(createReq({ headers: { 'x-forwarded-for': '203.0.113.51' } }), otherRes);
  assert.equal(otherRes.statusCode, 200);
});
