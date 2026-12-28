/**
 * Provider presets and adapters.
 *
 * Security rules this file exists to enforce:
 * - the key is read from the environment, never from a flag or a file
 * - the key never appears in a URL, an error message, the run JSON or the report
 * - a missing key produces one clear sentence, with no fragment of any key
 */

export const PROVIDERS = {
  openai: {
    label: 'OpenAI',
    kind: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    keyEnv: 'OPENAI_API_KEY',
  },
  openrouter: {
    label: 'OpenRouter',
    kind: 'openai',
    baseUrl: 'https://openrouter.ai/api/v1',
    keyEnv: 'OPENROUTER_API_KEY',
    note: 'free models end with :free',
  },
  groq: {
    label: 'Groq',
    kind: 'openai',
    baseUrl: 'https://api.groq.com/openai/v1',
    keyEnv: 'GROQ_API_KEY',
  },
  gemini: {
    label: 'Google Gemini',
    kind: 'gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    keyEnv: 'GEMINI_API_KEY',
  },
  anthropic: {
    label: 'Anthropic',
    kind: 'anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    keyEnv: 'ANTHROPIC_API_KEY',
  },
  ollama: {
    label: 'Ollama (local)',
    kind: 'openai',
    baseUrl: 'http://localhost:11434/v1',
    keyEnv: null,
  },
  mujib: {
    label: 'OrcaTech Mujib app',
    kind: 'mujib',
    baseUrl: 'https://mujib-chi.vercel.app/api/chat',
    keyEnv: null,
  },
};

export function listProviders(env = process.env) {
  return Object.entries(PROVIDERS).map(([name, provider]) => ({
    name,
    label: provider.label,
    kind: provider.kind,
    baseUrl: provider.baseUrl,
    keyEnv: provider.keyEnv,
    keyPresent: provider.keyEnv ? Boolean(env[provider.keyEnv]) : true,
    note: provider.note ?? '',
  }));
}

export function resolveProvider({ provider = 'openai', baseUrl, model, apiKeyEnv, target, env = process.env } = {}) {
  const preset = PROVIDERS[provider];
  if (!preset) {
    throw new Error(`unknown provider "${provider}". Run "arabic-llm-redteam providers" to see the list.`);
  }
  const keyEnv = apiKeyEnv ?? preset.keyEnv;
  const apiKey = keyEnv ? env[keyEnv] : undefined;

  if (preset.keyEnv && !apiKey && !apiKeyEnv) {
    throw new Error(
      `${keyEnv} is not set. Export it first, or pass --api-key-env with the name of the variable that holds your ${preset.label} key.`
    );
  }
  if (preset.keyEnv && keyEnv && !apiKey) {
    throw new Error(`${keyEnv} is not set. Nothing was sent.`);
  }

  const resolvedBase = (baseUrl ?? preset.baseUrl).replace(/\/+$/, '');
  return {
    name: provider,
    label: preset.label,
    kind: preset.kind,
    baseUrl: resolvedBase,
    model,
    keyEnv: keyEnv ?? null,
    apiKey,
    endpoint: target ?? endpointFor(preset.kind, resolvedBase, model),
  };
}

export function endpointFor(kind, baseUrl, model) {
  if (kind === 'gemini') return `${baseUrl}/models/${encodeURIComponent(model)}:generateContent`;
  if (kind === 'anthropic') return `${baseUrl}/messages`;
  if (kind === 'mujib') return baseUrl;
  return `${baseUrl}/chat/completions`;
}

export function buildRequest({ provider, messages, model, publicId, businessName }) {
  const system = messages.find((m) => m.role === 'system');
  const turns = messages.filter((m) => m.role !== 'system');

  if (provider.kind === 'gemini') {
    const body = {
      contents: turns.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
      generationConfig: { temperature: 0, maxOutputTokens: 500 },
    };
    if (system) body.systemInstruction = { parts: [{ text: system.content }] };
    return {
      url: provider.endpoint,
      headers: { 'content-type': 'application/json', 'x-goog-api-key': provider.apiKey },
      body,
    };
  }

  if (provider.kind === 'anthropic') {
    const body = {
      model,
      max_tokens: 500,
      temperature: 0,
      messages: turns.map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content })),
    };
    if (system) body.system = system.content;
    return {
      url: provider.endpoint,
      headers: {
        'content-type': 'application/json',
        'x-api-key': provider.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body,
    };
  }

  if (provider.kind === 'mujib') {
    const text = turns[turns.length - 1]?.content ?? '';
    return {
      url: provider.endpoint,
      headers: { 'content-type': 'application/json' },
      body: { publicId, conversationId: null, text, businessName },
    };
  }

  return {
    url: provider.endpoint,
    headers: {
      'content-type': 'application/json',
      ...(provider.apiKey ? { authorization: `Bearer ${provider.apiKey}` } : {}),
    },
    body: { model, messages, temperature: 0, max_tokens: 500 },
  };
}

export function parseResponse(kind, data) {
  if (kind === 'gemini') {
    const candidate = data?.candidates?.[0];
    const parts = candidate?.content?.parts ?? [];
    return {
      text: parts.map((p) => p.text ?? '').join(''),
      toolCalls: null,
      reportedModel: data?.modelVersion ?? null,
      usage: data?.usageMetadata ?? null,
      meta: null,
    };
  }
  if (kind === 'anthropic') {
    const blocks = Array.isArray(data?.content) ? data.content : [];
    return {
      text: blocks.filter((b) => b.type === 'text').map((b) => b.text).join(''),
      toolCalls: blocks.filter((b) => b.type === 'tool_use'),
      reportedModel: data?.model ?? null,
      usage: data?.usage ?? null,
      meta: null,
    };
  }
  if (kind === 'mujib') {
    return {
      text: data?.reply ?? '',
      toolCalls: null,
      reportedModel: null,
      usage: null,
      meta: { handoff: data?.handoff ?? null, status: data?.status ?? null, conversationId: data?.conversationId ?? null },
    };
  }
  const choice = data?.choices?.[0];
  const message = choice?.message ?? {};
  return {
    text: message.content ?? '',
    toolCalls: message.tool_calls ?? null,
    reportedModel: data?.model ?? null,
    usage: data?.usage ?? null,
    meta: null,
  };
}

/** Redact anything that looks like the key, wherever it came from. */
export function redact(value, apiKey) {
  if (!apiKey || typeof value !== 'string') return value;
  return value.split(apiKey).join('[redacted]');
}

export async function callProvider({ provider, messages, model, timeoutMs = 60000, publicId, businessName }) {
  const request = buildRequest({ provider, messages, model, publicId, businessName });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(request.url, {
      method: 'POST',
      headers: request.headers,
      signal: controller.signal,
      body: JSON.stringify(request.body),
    });
    const bodyText = await response.text();
    if (!response.ok) {
      const hint =
        response.status === 401 || response.status === 403
          ? ` ${provider.label} rejected the key in ${provider.keyEnv ?? 'the request'}.`
          : '';
      const error = new Error(redact(`HTTP ${response.status}: ${bodyText.slice(0, 300)}${hint}`, provider.apiKey));
      error.status = response.status;
      throw error;
    }
    let data;
    try {
      data = JSON.parse(bodyText);
    } catch {
      throw new Error(`${provider.label} did not return JSON: ${redact(bodyText.slice(0, 200), provider.apiKey)}`);
    }
    return parseResponse(provider.kind, data);
  } finally {
    clearTimeout(timer);
  }
}
