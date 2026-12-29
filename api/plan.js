/*
 * Optional serverless AI proxy (Vercel Node function).
 *
 * POST /api/plan  { recipeId, answers }  ->  { plan, terms, source: "ai" }
 *
 * The API key stays in server environment variables:
 *   AI_API_KEY   (required to enable AI)
 *   AI_API_URL   (optional; default https://api.openai.com/v1/chat/completions)
 *   AI_MODEL     (optional; default gpt-4o-mini)
 *
 * If no key is configured, the endpoint returns 503 with code
 * AI_NOT_CONFIGURED and the front end keeps using the built-in static plan.
 */

import recipes from '../src/data/recipes.json' with { type: 'json' };
import glossary from '../src/data/glossary.json' with { type: 'json' };
import { normalizeAnswers } from '../src/lib/answers.js';
import { buildAiMessages } from '../src/lib/prompt.js';
import { parseAiContent } from '../src/lib/ai.js';

const DEFAULT_PROVIDER_URL = 'https://api.openai.com/v1/chat/completions';
const DEFAULT_MODEL = 'gpt-4o-mini';
const RATE_LIMIT = { windowMs: 10 * 60 * 1000, max: 10 };
const MAX_BODY_CHARS = 10000;

function sendJson(res, status, payload) {
  if (typeof res.setHeader === 'function') {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
  }
  if (typeof res.status === 'function') {
    const withStatus = res.status(status);
    if (withStatus && typeof withStatus.json === 'function') {
      withStatus.json(payload);
      return;
    }
  }
  res.statusCode = status;
  if (typeof res.end === 'function') {
    res.end(JSON.stringify(payload));
  }
}

function getClientKey(req) {
  const headers = req && req.headers ? req.headers : {};
  const forwarded = headers['x-forwarded-for'] || headers['X-Forwarded-For'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return (req && req.socket && req.socket.remoteAddress) || 'unknown';
}

function readJsonBody(req) {
  let body = req ? req.body : null;

  if (typeof body === 'string') {
    if (body.length > MAX_BODY_CHARS) {
      return { status: 413, error: 'Request body is too large.' };
    }
    try {
      body = JSON.parse(body);
    } catch (error) {
      return { status: 400, error: 'Request body must be valid JSON.' };
    }
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { status: 400, error: 'Request body must be a JSON object.' };
  }

  try {
    if (JSON.stringify(body).length > MAX_BODY_CHARS) {
      return { status: 413, error: 'Request body is too large.' };
    }
  } catch (error) {
    return { status: 400, error: 'Request body could not be read.' };
  }

  return { body };
}

export function createPlanHandler({
  env = process.env,
  fetchImpl = (...args) => fetch(...args),
  timeoutMs = 25000
} = {}) {
  const windows = new Map();

  function isRateLimited(key) {
    const now = Date.now();
    const bucket = windows.get(key);
    if (!bucket || now - bucket.start >= RATE_LIMIT.windowMs) {
      if (windows.size > 500) {
        for (const [k, value] of windows) {
          if (now - value.start >= RATE_LIMIT.windowMs) windows.delete(k);
        }
      }
      windows.set(key, { start: now, count: 1 });
      return false;
    }
    bucket.count += 1;
    return bucket.count > RATE_LIMIT.max;
  }

  return async function handler(req, res) {
    if (!req || req.method !== 'POST') {
      if (res && typeof res.setHeader === 'function') res.setHeader('Allow', 'POST');
      sendJson(res, 405, { error: 'Use POST to request an AI plan.' });
      return;
    }

    if (isRateLimited(getClientKey(req))) {
      sendJson(res, 429, { error: 'Too many AI requests from this address. Wait a few minutes or keep using the built-in plan.' });
      return;
    }

    const parsedBody = readJsonBody(req);
    if (parsedBody.error) {
      sendJson(res, parsedBody.status || 400, { error: parsedBody.error });
      return;
    }

    const { recipeId, answers: rawAnswers } = parsedBody.body;
    if (typeof recipeId !== 'string' || !recipeId.trim()) {
      sendJson(res, 400, { error: 'recipeId is required.' });
      return;
    }

    const recipe = recipes.find((item) => item.id === recipeId);
    if (!recipe) {
      sendJson(res, 400, { error: 'Unknown recipeId.' });
      return;
    }

    const apiKey = typeof env.AI_API_KEY === 'string' ? env.AI_API_KEY.trim() : '';
    if (!apiKey) {
      sendJson(res, 503, {
        code: 'AI_NOT_CONFIGURED',
        error: 'AI proxy is not configured on this deployment. The built-in plan is still ready — or add your own API key in AI settings.'
      });
      return;
    }

    const providerUrl = (typeof env.AI_API_URL === 'string' && env.AI_API_URL.trim()) || DEFAULT_PROVIDER_URL;
    const model = (typeof env.AI_MODEL === 'string' && env.AI_MODEL.trim()) || DEFAULT_MODEL;

    let parsedUrl;
    try {
      parsedUrl = new URL(providerUrl);
    } catch (error) {
      sendJson(res, 503, { code: 'AI_NOT_CONFIGURED', error: 'AI provider URL is not valid. Update AI_API_URL on the server.' });
      return;
    }
    if (parsedUrl.protocol !== 'https:' && !(parsedUrl.protocol === 'http:' && (parsedUrl.hostname === 'localhost' || parsedUrl.hostname === '127.0.0.1'))) {
      sendJson(res, 503, { code: 'AI_NOT_CONFIGURED', error: 'AI provider URL must use https. Update AI_API_URL on the server.' });
      return;
    }

    const answers = normalizeAnswers(rawAnswers);
    const terms = (recipe.termIds || [])
      .map((id) => (glossary[id] ? { term: glossary[id].term, explanation: glossary[id].explanation } : null))
      .filter(Boolean);
    const messages = buildAiMessages(recipe, answers, terms);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let providerResponse;
    try {
      providerResponse = await fetchImpl(providerUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + apiKey
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.3,
          max_tokens: 900
        }),
        signal: controller.signal
      });
    } catch (error) {
      clearTimeout(timer);
      const timedOut = controller.signal.aborted;
      sendJson(res, timedOut ? 504 : 502, {
        error: timedOut
          ? 'The AI provider took too long to respond. The built-in plan is still ready.'
          : 'Could not reach the AI provider. The built-in plan is still ready.'
      });
      return;
    }
    clearTimeout(timer);

    let providerData = null;
    try {
      providerData = await providerResponse.json();
    } catch (error) {
      providerData = null;
    }

    if (!providerResponse.ok) {
      sendJson(res, 502, { error: 'The AI provider returned an error. The built-in plan is still available.' });
      return;
    }

    const choice = providerData && Array.isArray(providerData.choices) ? providerData.choices[0] : null;
    const content = choice && ((choice.message && choice.message.content) || choice.text);

    try {
      const payload = parseAiContent(content);
      sendJson(res, 200, { ...payload, source: 'ai' });
    } catch (error) {
      const message = error && error.code === 'INVALID_RESPONSE'
        ? error.message
        : 'The AI response could not be used. The built-in plan is still available.';
      sendJson(res, 502, { error: message });
    }
  };
}

export default createPlanHandler();
