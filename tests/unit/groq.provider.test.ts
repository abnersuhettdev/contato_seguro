/// <reference types="jest" />
/// <reference types="node" />
import { TicketChannel, TicketPriority } from '@prisma/client';
import { ZodError } from 'zod';

import { GroqProvider } from '../../src/providers/llm/groq/groq.provider';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const API_KEY = 'test-api-key';
const MODEL = 'llama-3.1-8b-instant';
const TIMEOUT_MS = 5000;

const VALID_CLASSIFICATION = JSON.stringify({
  channel: 'SUPORTE_TECNICO',
  priority: 'MEDIUM',
  confidence: 0.94,
});

const GROQ_RESPONSE = (content: string): string =>
  JSON.stringify({
    choices: [
      {
        index: 0,
        message: { role: 'assistant', content },
        finish_reason: 'stop',
      },
    ],
  });

// Helpers
function buildProvider(timeoutMs = TIMEOUT_MS): GroqProvider {
  return new GroqProvider(API_KEY, MODEL, timeoutMs);
}

function mockFetchOk(body: string): jest.SpyInstance {
  return jest.spyOn(global, 'fetch').mockResolvedValue({
    ok: true,
    status: 200,
    statusText: 'OK',
    text: () => Promise.resolve(body),
  } as Response);
}

function mockFetchHttpError(
  status: number,
  statusText: string,
): jest.SpyInstance {
  return jest.spyOn(global, 'fetch').mockResolvedValue({
    ok: false,
    status,
    statusText,
    text: () => Promise.resolve(''),
  } as Response);
}

function mockFetchNetworkError(error: Error): jest.SpyInstance {
  return jest.spyOn(global, 'fetch').mockRejectedValue(error);
}

describe('GroqProvider', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('classificar — sucesso', () => {
    it('classifica corretamente um ticket válido', async () => {
      mockFetchOk(GROQ_RESPONSE(VALID_CLASSIFICATION));
      const provider = buildProvider();
      const result = await provider.classify(
        'Não consigo fazer login no sistema',
      );
      expect(result.channel).toBe(TicketChannel.SUPORTE_TECNICO);
      expect(result.priority).toBe(TicketPriority.MEDIUM);
      expect(result.confidence).toBe(0.94);
    });
  });

  describe('classificar — erros HTTP', () => {
    it('lança erro ao receber HTTP 500', async () => {
      mockFetchHttpError(500, 'Internal Server Error');
      const provider = buildProvider();
      await expect(provider.classify('Texto qualquer')).rejects.toThrow(
        'GroqProvider: HTTP 500 Internal Server Error',
      );
    });
  });

  describe('classificar — provider offline / erro de rede', () => {
    it('propaga erro de rede quando Groq está fora do ar', async () => {
      mockFetchNetworkError(new Error('connect ECONNREFUSED'));
      const provider = buildProvider();
      await expect(provider.classify('Texto qualquer')).rejects.toThrow(
        'connect ECONNREFUSED',
      );
    });
  });

  describe('classificar — timeout', () => {
    it('lança erro de timeout descritivo', async () => {
      const abortError = Object.assign(new Error('The operation was aborted'), {
        name: 'AbortError',
      });
      const timeoutError = Object.assign(new TypeError('fetch failed'), {
        cause: abortError,
      });
      mockFetchNetworkError(timeoutError);
      const provider = buildProvider(100);
      await expect(provider.classify('Texto qualquer')).rejects.toThrow(
        'GroqProvider: timeout após 100ms',
      );
    });
  });

  describe('classificar — resposta vazia', () => {
    it('lança erro quando modelo retorna string vazia', async () => {
      mockFetchOk(GROQ_RESPONSE(''));
      const provider = buildProvider();
      await expect(provider.classify('Texto qualquer')).rejects.toThrow(
        'GroqProvider: resposta vazia do modelo',
      );
    });
  });

  describe('classificar — resposta Groq malformada/inesperada', () => {
    it('lança SyntaxError quando resposta não é JSON válido', async () => {
      jest.spyOn(global, 'fetch').mockResolvedValue({
        ok: true,
        status: 200,
        statusText: 'OK',
        text: () => Promise.resolve('not-json-at-all'),
      } as Response);
      const provider = buildProvider();
      await expect(provider.classify('Texto qualquer')).rejects.toThrow(
        SyntaxError,
      );
    });
  });

  describe('classificar — falha de validação de schema', () => {
    it('lança ZodError quando channel é inválido', async () => {
      mockFetchOk(
        GROQ_RESPONSE(
          JSON.stringify({
            channel: 'HACKED',
            priority: 'LOW',
            confidence: 0.9,
          }),
        ),
      );
      const provider = buildProvider();
      await expect(provider.classify('Texto qualquer')).rejects.toThrow(
        ZodError,
      );
    });
  });
});
