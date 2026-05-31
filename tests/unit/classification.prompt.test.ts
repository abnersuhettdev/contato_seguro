import {
  CLASSIFICATION_SYSTEM_PROMPT,
  buildClassificationUserPrompt,
} from '../../src/providers/llm/prompts/classification.prompt';

describe('Prompt de Classificação', () => {
  describe('CLASSIFICATION_SYSTEM_PROMPT', () => {
    it('deve instruir o modelo a responder apenas JSON', () => {
      expect(CLASSIFICATION_SYSTEM_PROMPT).toContain('JSON');
      expect(CLASSIFICATION_SYSTEM_PROMPT).toContain('SOMENTE');
    });

    it('deve definir todos os canais de classificação', () => {
      const channels = ['OUVIDORIA', 'SAC', 'SUPORTE_TECNICO', 'FINANCEIRO', 'FORA_DO_ESCOPO'];
      for (const channel of channels) {
        expect(CLASSIFICATION_SYSTEM_PROMPT).toContain(channel);
      }
    });

    it('deve definir todas as prioridades', () => {
      expect(CLASSIFICATION_SYSTEM_PROMPT).toContain('LOW');
      expect(CLASSIFICATION_SYSTEM_PROMPT).toContain('MEDIUM');
      expect(CLASSIFICATION_SYSTEM_PROMPT).toContain('HIGH');
    });

    it('deve conter exemplos de classificação no formato JSON', () => {
      const examples = CLASSIFICATION_SYSTEM_PROMPT.match(/{"channel":".+","priority":".+","confidence":.+}/g);
      expect(examples).not.toBeNull();
      expect(examples!.length).toBeGreaterThanOrEqual(3);
    });

    it('deve definir precedência de canais (OUVIDORIA > SUPORTE > FINANCEIRO > SAC > FORA_DO_ESCOPO)', () => {
      expect(CLASSIFICATION_SYSTEM_PROMPT).toContain('PRECEDÊNCIA');
      expect(CLASSIFICATION_SYSTEM_PROMPT).toContain('OUVIDORIA > SUPORTE_TECNICO');
    });
  });

  describe('buildClassificationUserPrompt', () => {
    it('deve incluir o texto do ticket na saída', () => {
      const ticketText = 'Não consigo fazer login no sistema';
      const prompt = buildClassificationUserPrompt(ticketText);
      expect(prompt).toContain(ticketText);
    });

    it('deve gerar prompts diferentes para entradas diferentes', () => {
      const prompt1 = buildClassificationUserPrompt('Texto A');
      const prompt2 = buildClassificationUserPrompt('Texto B');
      expect(prompt1).not.toBe(prompt2);
    });
  });
});
