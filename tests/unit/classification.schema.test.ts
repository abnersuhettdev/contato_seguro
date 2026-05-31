import { ZodError } from 'zod';

import { classificationResponseSchema } from '../../src/providers/llm/schemas/classification.schema';

describe('classificationResponseSchema — validação do schema Zod', () => {
  it('deve processar uma resposta completa válida', () => {
    const input = { channel: 'SAC', priority: 'LOW', confidence: 0.91 };
    const result = classificationResponseSchema.parse(input);
    expect(result.channel).toBe('SAC');
    expect(result.priority).toBe('LOW');
    expect(result.confidence).toBe(0.91);
  });

  it('deve aceitar todos os canais válidos', () => {
    const channels = ['OUVIDORIA', 'SAC', 'SUPORTE_TECNICO', 'FINANCEIRO', 'FORA_DO_ESCOPO'] as const;
    for (const channel of channels) {
      const result = classificationResponseSchema.parse({ channel, priority: 'MEDIUM', confidence: 0.5 });
      expect(result.channel).toBe(channel);
    }
  });

  it('deve aceitar todas as prioridades válidas', () => {
    const priorities = ['LOW', 'MEDIUM', 'HIGH'] as const;
    for (const priority of priorities) {
      const result = classificationResponseSchema.parse({ channel: 'SAC', priority, confidence: 0.5 });
      expect(result.priority).toBe(priority);
    }
  });

  it('deve aceitar confidence nos limites 0 e 1', () => {
    const min = classificationResponseSchema.parse({ channel: 'SAC', priority: 'LOW', confidence: 0 });
    expect(min.confidence).toBe(0);
    const max = classificationResponseSchema.parse({ channel: 'SAC', priority: 'LOW', confidence: 1 });
    expect(max.confidence).toBe(1);
  });

  it('deve rejeitar channel com valor inválido', () => {
    expect(() =>
      classificationResponseSchema.parse({
        channel: 'HACKED',
        priority: 'LOW',
        confidence: 0.91,
      }),
    ).toThrow(ZodError);
  });

  it('deve rejeitar priority com valor inválido', () => {
    expect(() =>
      classificationResponseSchema.parse({
        channel: 'SAC',
        priority: 'URGENT',
        confidence: 0.91,
      }),
    ).toThrow(ZodError);
  });

  it('deve rejeitar confidence menor que 0', () => {
    expect(() =>
      classificationResponseSchema.parse({
        channel: 'SAC',
        priority: 'LOW',
        confidence: -0.1,
      }),
    ).toThrow(ZodError);
  });

  it('deve rejeitar confidence maior que 1', () => {
    expect(() =>
      classificationResponseSchema.parse({
        channel: 'SAC',
        priority: 'LOW',
        confidence: 1.1,
      }),
    ).toThrow(ZodError);
  });

  it('deve rejeitar confidence não-numérica', () => {
    expect(() =>
      classificationResponseSchema.parse({
        channel: 'SAC',
        priority: 'LOW',
        confidence: 'alta',
      }),
    ).toThrow(ZodError);
  });

  it('deve rejeitar objeto sem campo channel', () => {
    expect(() =>
      classificationResponseSchema.parse({
        priority: 'LOW',
        confidence: 0.91,
      }),
    ).toThrow(ZodError);
  });

  it('deve rejeitar objeto sem campo priority', () => {
    expect(() =>
      classificationResponseSchema.parse({
        channel: 'SAC',
        confidence: 0.91,
      }),
    ).toThrow(ZodError);
  });
});
