/*
 * Optional AI client for the "first hour" plan.
 * - The serverless proxy (/api/plan) keeps the API key on the server.
 * - Bring-your-own-key mode sends the key only to the endpoint the user enters
 *   and keeps it in memory for the current visit.
 * All AI output is treated as untrusted text and validated before display.
 * If anything fails, the caller keeps showing the built-in static plan.
 */

export class AiError extends Error {
  constructor(message, code) {
    super(message);
    this.name = 'AiError';
    this.code = code || 'AI_ERROR';
  }
}

const LIMITS = {
  planMin: 3,
  planMax: 5,
  termsMin: 2,
  termsMax: 5,
  time: 24,
  title: 80,
  detail: 300,
  term: 50,
  explanation: 280
};

function cleanString(value, maxLength, label) {
  if (typeof value !== 'string') {
    throw new AiError('The AI response was missing ' + label + '.', 'INVALID_RESPONSE');
  }
  const text = value.replace(/\s+/g, ' ').trim();
  if (!text) {
    throw new AiError('The AI response included an empty ' + label + '.', 'INVALID_RESPONSE');
  }
  return text.slice(0, maxLength);
}

export function validateAiPayload(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new AiError('The AI response was not in the expected format.', 'INVALID_RESPONSE');
  }

  if (!Array.isArray(data.plan) || data.plan.length < LIMITS.planMin) {
    throw new AiError('The AI plan did not include enough usable steps. Try again or keep the built-in plan.', 'INVALID_RESPONSE');
  }
  if (!Array.isArray(data.terms) || data.terms.length < LIMITS.termsMin) {
    throw new AiError('The AI response did not include enough glossary explanations. Try again or keep the built-in plan.', 'INVALID_RESPONSE');
  }

  const plan = data.plan.slice(0, LIMITS.planMax).map((step) => {
    if (!step || typeof step !== 'object' || Array.isArray(step)) {
      throw new AiError('The AI plan included an unreadable step.', 'INVALID_RESPONSE');
    }
    return {
      time: cleanString(step.time, LIMITS.time, 'a time range'),
      title: cleanString(step.title, LIMITS.title, 'a step title'),
      detail: cleanString(step.detail, LIMITS.detail, 'a step detail')
    };
  });

  const terms = data.terms.slice(0, LIMITS.termsMax).map((entry) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      throw new AiError('The AI glossary included an unreadable entry.', 'INVALID_RESPONSE');
    }
    return {
      term: cleanString(entry.term, LIMITS.term, 'a glossary term'),
      explanation: cleanString(entry.explanation, LIMITS.explanation, 'a glossary explanation')
    };
  });

  return { plan, terms };
}

export function parseAiContent(content) {
  if (typeof content !== 'string' || !content.trim()) {
    throw new AiError('The AI returned an empty response. Try again or keep the built-in plan.', 'INVALID_RESPONSE');
  }

  let text = content.trim();
  const fenced = text.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced) text = fenced[1].trim();

  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end <= start) {
    throw new AiError('The AI response was not in the expected JSON format. Try again or keep the built-in plan.', 'INVALID_RESPONSE');
  }

  let data;
  try {
    data = JSON.parse(text.slice(start, end + 1));
  } catch (error) {
    throw new AiError('The AI response was not valid JSON. Try again or keep the built-in plan.', 'INVALID_RESPONSE');
  }

  return validateAiPayload(data);
}

async function requestWithTimeout(fetchImpl, url, options, timeoutMs, networkMessage) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetchImpl(url, { ...options, signal: controller.signal });
  } catch (error) {
    if (controller.signal.aborted || (error && error.name === 'AbortError')) {
      throw new AiError('The AI request took too long. The built-in plan is still ready.', 'TIMEOUT');
    }
    throw new AiError(networkMessage, 'NETWORK');
  } finally {
    clearTimeout(timer);
  }
}

export async function requestProxyPlan({ recipeId, answers, fetchImpl = fetch, timeoutMs = 30000 }) {
  const response = await requestWithTimeout(
    fetchImpl,
    '/api/plan',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ recipeId, answers })
    },
    timeoutMs,
    'Could not reach the AI proxy. Check your connection or keep the built-in plan.'
  );

  let data = null;
  try {
    data = await response.json();
  } catch (error) {
    data = null;
  }

  if (!response.ok) {
    const serverMessage = data && typeof data.error === 'string' ? data.error : '';
    const code = data && typeof data.code === 'string' ? data.code : '';

    if (code === 'AI_NOT_CONFIGURED' || [404, 405, 501].includes(response.status)) {
      throw new AiError(
        serverMessage || 'AI proxy is not available on this site. Add your own API key in AI settings, or keep the built-in plan.',
        'PROXY_UNAVAILABLE'
      );
    }

    throw new AiError(
      serverMessage || 'The AI service did not respond successfully. Try again or keep the built-in plan.',
      'PROXY_ERROR'
    );
  }

  // Static hosts often answer unknown POST routes with an HTML page (sometimes
  // with a 200 status). Treat non-JSON replies as "no proxy here".
  if (data === null) {
    throw new AiError(
      'AI proxy is not available on this site. Add your own API key in AI settings, or keep the built-in plan.',
      'PROXY_UNAVAILABLE'
    );
  }

  return validateAiPayload(data);
}

export async function requestByokPlan({
  endpoint,
  model,
  apiKey,
  messages,
  fetchImpl = fetch,
  timeoutMs = 35000
}) {
  const trimmedEndpoint = typeof endpoint === 'string' ? endpoint.trim() : '';
  const trimmedModel = typeof model === 'string' ? model.trim() : '';
  const trimmedKey = typeof apiKey === 'string' ? apiKey.trim() : '';

  if (!trimmedEndpoint || !trimmedModel || !trimmedKey) {
    throw new AiError('Enter an endpoint URL, model name, and API key in AI settings first.', 'CONFIG');
  }

  let parsed;
  try {
    parsed = new URL(trimmedEndpoint);
  } catch (error) {
    throw new AiError('The AI endpoint is not a valid URL.', 'CONFIG');
  }

  const isLocal = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && isLocal)) {
    throw new AiError('Use an https:// endpoint (or http://localhost for local testing) so your key is not sent unencrypted.', 'CONFIG');
  }

  const response = await requestWithTimeout(
    fetchImpl,
    parsed.toString(),
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + trimmedKey
      },
      body: JSON.stringify({
        model: trimmedModel,
        messages,
        temperature: 0.3,
        max_tokens: 900
      })
    },
    timeoutMs,
    'Could not reach the AI endpoint from this browser. Check the URL, model, key, and whether the provider allows browser (CORS) requests — or use the serverless proxy.'
  );

  let data = null;
  try {
    data = await response.json();
  } catch (error) {
    data = null;
  }

  if (!response.ok) {
    let detail = '';
    if (data && data.error) {
      detail = typeof data.error === 'string' ? data.error : (typeof data.error.message === 'string' ? data.error.message : '');
    }
    const isAuth = response.status === 401 || response.status === 403;
    const prefix = isAuth ? 'The AI provider rejected the API key' : 'The AI provider returned an error';
    const suffix = detail ? ': ' + detail.slice(0, 160) : ' (HTTP ' + response.status + ').';
    throw new AiError(prefix + suffix + ' Check your settings or keep the built-in plan.', isAuth ? 'AUTH' : 'PROVIDER');
  }

  const choice = data && Array.isArray(data.choices) ? data.choices[0] : null;
  const content = choice && ((choice.message && choice.message.content) || choice.text);
  return parseAiContent(content);
}
