import { env } from './env';

export const aiConfig = {
  groq: {
    apiKey: env.GROQ_API_KEY,
    model: env.GROQ_MODEL,
    timeoutMs: env.GROQ_TIMEOUT,
    maxRetries: env.GROQ_MAX_RETRIES,
  },
  provider: env.LLM_PROVIDER,
} as const;
