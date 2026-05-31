import 'dotenv/config';

function requireEnv(key: string): string {
  const value = process.env[key];

  if (!value) {
    throw new Error(`Faltando variável de ambiente obrigatória: ${key}`);
  }

  return value;
}

export const env = {
  PORT: Number(process.env['PORT'] ?? 3000),
  NODE_ENV: process.env['NODE_ENV'] ?? 'development',
  DATABASE_URL: requireEnv('DATABASE_URL'),
  // LLM provider
  LLM_PROVIDER: process.env['LLM_PROVIDER'] ?? 'groq',
  GROQ_API_KEY: process.env['GROQ_API_KEY'] ?? '',
  GROQ_MODEL: process.env['GROQ_MODEL'] ?? 'llama-3.1-8b-instant',
  GROQ_TIMEOUT: Number(process.env['GROQ_TIMEOUT'] ?? 5000),
  GROQ_MAX_RETRIES: Number(process.env['GROQ_MAX_RETRIES'] ?? 2),
} as const;
