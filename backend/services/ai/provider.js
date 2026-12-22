const { createHttpError } = require('./policy');

const PROVIDERS = {
  openrouter: {
    name: 'openrouter',
    url: (model) => `https://openrouter.ai/api/v1/models/${encodeURIComponent(model)}/completion`,
  },
};

const callOpenRouter = async ({ prompt, model, timeoutMs }) => {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw createHttpError(500, 'PROVIDER_NOT_CONFIGURED', 'OpenRouter API key is missing');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(PROVIDERS.openrouter.url(model), {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.CLIENT_URL || 'http://localhost:5173',
        'X-Title': 'SkillSathi Tutor',
      },
      body: JSON.stringify({
        model,
        prompt,
        max_tokens: 700,
        temperature: 0.2,
        top_p: 0.9,
        stream: false,
      }),
    });

    if (response.status >= 500) throw createHttpError(502, 'UPSTREAM_ERROR', 'Provider failed');
    if (!response.ok) throw createHttpError(502, 'UPSTREAM_ERROR', 'Provider returned an error');

    const data = await response.json();
    const text = (data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content)
      || (data && data.output);
    if (typeof text !== 'string' || text.trim().length === 0) {
      throw createHttpError(502, 'EMPTY_RESPONSE', 'Provider returned an empty response');
    }
    return {
      text: text.trim(),
      usage: data.usage || null,
      model: data.model || model,
      cache_hit: false,
      latency_ms: 0,
    };
  } finally {
    clearTimeout(timer);
  }
};

const callMock = async ({ prompt, model }) => {
  const lines = [
    'A short answer from the SkillSathi mock tutor.',
    'The key idea: think about the problem in small steps and check each result.',
    'Ask a follow-up question so the learner can explain the reasoning.',
  ];
  return {
    text: lines.join(' '),
    usage: { prompt_tokens: Math.max(1, Math.floor(prompt.length / 4)), completion_tokens: 60 },
    model,
    cache_hit: false,
    latency_ms: 0,
  };
};

const PROVIDER_MODELS = {
  openrouter: process.env.AI_MODEL || 'openai/gpt-4o-mini',
  mock: 'mock-tutor',
};

const generateText = async ({ prompt, mode, sessionId, provider, timeoutMs = 15000 }) => {
  const resolvedProvider = provider || process.env.AI_PROVIDER || 'mock';
  const model = PROVIDER_MODELS[resolvedProvider];
  if (resolvedProvider === 'mock') return callMock({ prompt, model });

  try {
    return await callOpenRouter({ prompt, model, timeoutMs });
  } catch (error) {
    const isTimeout = error && error.name === 'AbortError';
    if (isTimeout) {
      throw createHttpError(504, 'UPSTREAM_TIMEOUT', 'Provider timed out');
    }
    // Fallback to the mock tutor only for provider outages.
    if (error && error.statusCode >= 500 && process.env.AI_FALLBACK_MOCK === 'true') {
      return callMock({ prompt, model });
    }
    throw error;
  }
};

module.exports = { generateText };
