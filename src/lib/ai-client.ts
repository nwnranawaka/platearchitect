// ─────────────────────────────────────────────────────────────
// PORTABLE AI CLIENT — the single gateway for every AI call.
//
// Why this exists: the app ships with z-ai-web-dev-sdk in the
// sandbox, but a production deployment (e.g. Cloudflare Workers
// via OpenNext) must be able to talk to ANY OpenAI-compatible
// endpoint. This client tries providers in order:
//
//   1. Workers AI binding          (Cloudflare-native, keyless)
//   2. AI_API_KEY (+ AI_BASE_URL)  → any OpenAI-compatible API
//      (GLM, OpenAI, Azure-gateway, OpenRouter, local vLLM…)
//   3. z-ai-web-dev-sdk            (sandbox / zero-config)
//   4. throws → callers fall back to the deterministic template
//      engine, so the app NEVER hard-fails without AI.
//
// Both text and vision use the OpenAI wire format, so switching
// providers is purely an env-var change. No SDK lock-in.
// ─────────────────────────────────────────────────────────────

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content:
    | string
    | ({ type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } })[];
}

export interface ChatOptions {
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  /** z-ai only — ignored on the generic path. */
  thinking?: { type: 'disabled' };
  timeoutMs?: number;
}

export interface ChatResult {
  content: string;
  provider: 'zai' | 'openai-compatible' | 'workers-ai';
}

const ENV_BASE_URL = process.env.AI_BASE_URL || 'https://api.openai.com/v1';
const ENV_MODEL = process.env.AI_MODEL || 'glm-4.6';
// Model for the EXTERNAL API path (AI_API_KEY) — separate from the
// Workers-AI binding model (@cf/... ids mean nothing to an external API).
const ENV_EXT_MODEL = process.env.AI_EXT_MODEL || 'glm-4.6';
const ENV_VISION_MODEL = process.env.AI_VISION_MODEL || process.env.AI_MODEL || 'glm-4.5v';

/** Shape of the Workers AI binding ([ai] in wrangler.jsonc). */
interface WorkersAiBinding {
  run: (model: string, input: Record<string, unknown>) => Promise<unknown>;
}

/** Resolve the [ai] binding lazily; null outside Workers or when absent. */
async function workersAi(): Promise<WorkersAiBinding | null> {
  try {
    const { getCloudflareContext } = await import('@opennextjs/cloudflare');
    const { env } = getCloudflareContext();
    const ai = (env as Record<string, unknown>).AI as WorkersAiBinding | undefined;
    return ai && typeof ai.run === 'function' ? ai : null;
  } catch {
    return null;
  }
}

/** Human-readable provider report for /api/health. */
export async function aiProviderInfo(): Promise<{
  provider: string;
  model: string;
  configured: boolean;
}> {
  const model = ENV_MODEL;
  if (await workersAi()) {
    return { provider: 'workers-ai-binding', model, configured: true };
  }
  if (process.env.AI_API_KEY) {
    return { provider: 'openai-compatible', model, configured: true };
  }
  return { provider: 'z-ai-web-dev-sdk', model: 'glm-4.6 / glm-4.5v', configured: true };
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number) {
  return fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
}

/**
 * Workers AI binding call (chat-completion models accept OpenAI-shaped
 * `messages`). Returns null on any failure so callers fall through to
 * the next provider.
 */
async function workersAiChat(
  messages: ChatMessage[],
  temperature: number,
  maxTokens: number,
  model: string,
): Promise<ChatResult | null> {
  const ai = await workersAi();
  if (!ai) return null;
  try {
    const out = (await ai.run(model, { messages, temperature, max_tokens: maxTokens })) as
      | { response?: string; choices?: { message?: { content?: string } }[] }
      | string;
    // Chat models may return either the flat `{ response }` shape or the
    // OpenAI-style choices array depending on the model family.
    const content =
      typeof out === 'string'
        ? out
        : (out.response ?? out.choices?.[0]?.message?.content ?? '');
    return content ? { content, provider: 'workers-ai' } : null;
  } catch (e) {
    console.error('[ai-client] workers-ai error:', e instanceof Error ? e.message : e);
    return null;
  }
}

/** Generic OpenAI-compatible /chat/completions call. */
async function openAiCompatibleChat(
  messages: ChatMessage[],
  temperature: number,
  maxTokens: number,
  model: string,
  timeoutMs: number,
): Promise<ChatResult | null> {
  const key = process.env.AI_API_KEY;
  if (!key) return null;
  try {
    // GLM-4.5+ on z.ai defaults to deep-thinking mode: reasoning tokens
    // burn the budget and add 30s+ before any content appears (a full day
    // draft timed out at 15s with thinking on). z.ai accepts the
    // OpenAI-style `thinking` switch; other providers would reject the
    // unknown param, so it is scoped to z.ai endpoints only.
    const body: Record<string, unknown> = { model, messages, temperature, max_tokens: maxTokens };
    if (/z\.ai/i.test(ENV_BASE_URL)) body.thinking = { type: 'disabled' };
    const res = await fetchWithTimeout(
      `${ENV_BASE_URL.replace(/\/$/, '')}/chat/completions`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
        body: JSON.stringify(body),
      },
      timeoutMs,
    );
    if (!res.ok) {
      console.error(`[ai-client] openai-compatible ${res.status}:`, (await res.text()).slice(0, 200));
      return null;
    }
    const j = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const content = j.choices?.[0]?.message?.content ?? '';
    return content ? { content, provider: 'openai-compatible' } : null;
  } catch (e) {
    console.error('[ai-client] openai-compatible error:', e instanceof Error ? e.message : e);
    return null;
  }
}

/** z-ai SDK text call (sandbox path). */
async function zaiChat(opts: ChatOptions): Promise<ChatResult | null> {
  try {
    const ZAI = (await import('z-ai-web-dev-sdk')).default;
    const zai = await ZAI.create();
    const completion = await zai.chat.completions.create({
      messages: opts.messages as never,
      thinking: opts.thinking ?? { type: 'disabled' },
      temperature: opts.temperature ?? 0.7,
      max_tokens: opts.maxTokens ?? 2000,
    });
    const content = completion?.choices?.[0]?.message?.content ?? '';
    return content ? { content, provider: 'zai' } : null;
  } catch (e) {
    console.warn('[ai-client] z-ai path failed:', e instanceof Error ? e.message : e);
    return null;
  }
}

/** z-ai SDK vision call (sandbox path). */
async function zaiVision(opts: ChatOptions): Promise<ChatResult | null> {
  try {
    const ZAI = (await import('z-ai-web-dev-sdk')).default;
    const zai = await ZAI.create();
    const completion = await zai.chat.completions.createVision({
      model: 'glm-4.5v',
      thinking: { type: 'disabled' },
      messages: opts.messages as never,
    });
    const content = completion?.choices?.[0]?.message?.content ?? '';
    return content ? { content, provider: 'zai' } : null;
  } catch (e) {
    console.warn('[ai-client] z-ai vision failed:', e instanceof Error ? e.message : e);
    return null;
  }
}

/**
 * One text chat completion. Returns null when every provider fails —
 * callers are expected to fall back to the deterministic engine.
 */
export async function chatCompletion(opts: ChatOptions): Promise<ChatResult | null> {
  const timeoutMs = opts.timeoutMs ?? 120_000;

  // 1. External API key (z.ai / GLM / any OpenAI-compatible) WINS when
  //    configured — it is paid, un-quota'd capacity. The Workers-AI
  //    binding is the keyless fallback (free-tier neuron limits apply).
  if (process.env.AI_API_KEY) {
    const r = await openAiCompatibleChat(
      opts.messages,
      opts.temperature ?? 0.7,
      opts.maxTokens ?? 2000,
      ENV_EXT_MODEL,
      timeoutMs,
    );
    if (r) return r;
  }

  // 2. Cloudflare-native binding (keyless, Workers only).
  const wai = await workersAiChat(opts.messages, opts.temperature ?? 0.7, opts.maxTokens ?? 2000, ENV_MODEL);
  if (wai) return wai;

  // 3. Sandbox SDK.
  return zaiChat(opts);
}

/**
 * One vision chat completion (image data URL). Same contract.
 */
export async function visionCompletion(opts: {
  system: string;
  text: string;
  imageDataUrl: string;
  timeoutMs?: number;
}): Promise<ChatResult | null> {
  const messages: ChatMessage[] = [
    { role: 'system', content: opts.system },
    {
      role: 'user',
      content: [
        { type: 'text', text: opts.text },
        { type: 'image_url', image_url: { url: opts.imageDataUrl } },
      ],
    },
  ];
  const timeoutMs = opts.timeoutMs ?? 60_000;

  // 1. Cloudflare-native binding (vision-capable model, keyless).
  const wai = await workersAiChat(messages, 0.2, 1200, ENV_VISION_MODEL);
  if (wai) return wai;

  // 2. Env-configured provider.
  if (process.env.AI_API_KEY) {
    const r = await openAiCompatibleChat(messages, 0.2, 1200, ENV_VISION_MODEL, timeoutMs);
    if (r) return r;
  }
  // 3. Sandbox SDK.
  return zaiVision({ messages, timeoutMs });
}
