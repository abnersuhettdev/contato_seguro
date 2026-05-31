import { aiConfig } from '../../config/ai.config';
import { GroqProvider } from './groq/groq.provider';
import { LLMProvider } from './interfaces/llm-provider.interface';

export function createLLMProvider(): LLMProvider {
  if (aiConfig.provider === 'groq') {
    return new GroqProvider();
  }

  // eslint-disable-next-line no-console
  console.warn(
    `[LLMProvider] provider desconhecido: "${aiConfig.provider}" — usando groq como fallback`,
  );
  return new GroqProvider();
}
