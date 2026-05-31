import { TicketChannel, TicketPriority } from '@prisma/client';

import { aiConfig } from '../../../config/ai.config';
import { LLMProvider } from '../interfaces/llm-provider.interface';
import {
  CLASSIFICATION_SYSTEM_PROMPT,
  buildClassificationUserPrompt,
} from '../prompts/classification.prompt';
import { classificationResponseSchema } from '../schemas/classification.schema';
import { ClassificationResult } from '../types/llm.types';

const GROQ_CHAT_COMPLETIONS_URL =
  'https://api.groq.com/openai/v1/chat/completions';

// Extrai JSON de resposta que pode conter markdown ou texto extra ao redor
function extractJsonObject(raw: string): string {
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');

  if (start === -1 || end === -1 || end <= start) {
    throw new SyntaxError(
      `GroqProvider: nenhum objeto JSON encontrado na resposta: ${raw.slice(0, 200)}`,
    );
  }

  return raw.slice(start, end + 1);
}

function isAbortError(error: unknown): boolean {
  if (error instanceof Error && error.name === 'AbortError') return true;
  if (error instanceof TypeError) {
    const cause = (error as { cause?: unknown }).cause;
    if (cause instanceof Error && cause.name === 'AbortError') return true;
  }
  return false;
}

export class GroqProvider implements LLMProvider {
  private readonly apiKey: string;
  private readonly model: string;
  private readonly timeoutMs: number;

  constructor(apiKey?: string, model?: string, timeoutMs?: number) {
    this.apiKey = apiKey ?? aiConfig.groq.apiKey;
    this.model = model ?? aiConfig.groq.model;
    this.timeoutMs = timeoutMs ?? aiConfig.groq.timeoutMs;
  }

  async classify(text: string): Promise<ClassificationResult> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);

    let rawBody: string;

    try {
      const response = await fetch(GROQ_CHAT_COMPLETIONS_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          messages: [
            { role: 'system', content: CLASSIFICATION_SYSTEM_PROMPT },
            { role: 'user', content: buildClassificationUserPrompt(text) },
          ],
          temperature: 0,
          top_p: 0.1,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(
          `GroqProvider: HTTP ${response.status} ${response.statusText} — erro na requisição`,
        );
      }

      rawBody = await response.text();
    } catch (error) {
      if (isAbortError(error)) {
        throw new Error(`GroqProvider: timeout após ${this.timeoutMs}ms`);
      }
      throw error;
    } finally {
      clearTimeout(timeoutId);
    }

    const groqRaw: unknown = JSON.parse(rawBody);

    if (
      typeof groqRaw !== 'object' ||
      groqRaw === null ||
      !('choices' in groqRaw) ||
      !Array.isArray((groqRaw as Record<string, unknown>)['choices']) ||
      (groqRaw as Record<string, unknown[]>)['choices'].length === 0
    ) {
      throw new Error(
        'GroqProvider: formato de resposta inesperado (campo "choices" ausente)',
      );
    }

    const choices = (groqRaw as Record<string, unknown[]>)['choices'];
    const firstChoice = choices[0] as Record<string, unknown>;

    if (
      typeof firstChoice['message'] !== 'object' ||
      firstChoice['message'] === null ||
      typeof (firstChoice['message'] as Record<string, unknown>)['content'] !==
        'string'
    ) {
      throw new Error(
        'GroqProvider: formato de resposta inesperado ("choices[0].message.content" ausente)',
      );
    }

    const modelOutput = (firstChoice['message'] as Record<string, unknown>)[
      'content'
    ] as string;

    if (!modelOutput.trim()) {
      throw new Error('GroqProvider: resposta vazia do modelo');
    }

    const jsonString = extractJsonObject(modelOutput);
    const jsonParsed: unknown = JSON.parse(jsonString);
    const validated = classificationResponseSchema.parse(jsonParsed);

    return {
      channel: validated.channel as TicketChannel,
      priority: validated.priority as TicketPriority,
      confidence: validated.confidence,
    };
  }
}
