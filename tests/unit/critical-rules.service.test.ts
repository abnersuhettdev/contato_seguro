import { TicketChannel, TicketPriority } from '@prisma/client';

import { applyCriticalRules } from '../../src/services/critical-rules.service';

describe('applyCriticalRules — regras críticas determinísticas', () => {
  describe('casos críticos → OUVIDORIA + HIGH', () => {
    it('deve retornar OUVIDORIA + HIGH para a palavra-chave "assédio"', () => {
      const result = applyCriticalRules(
        'O gerente praticou assédio moral comigo',
      );
      expect(result).not.toBeNull();
      expect(result!.channel).toBe(TicketChannel.OUVIDORIA);
      expect(result!.priority).toBe(TicketPriority.HIGH);
      expect(result!.confidence).toBe(1);
    });

    it('deve retornar OUVIDORIA + HIGH para "discriminação"', () => {
      const result = applyCriticalRules(
        'Sofri discriminação racial no ambiente de trabalho',
      );
      expect(result).not.toBeNull();
      expect(result!.channel).toBe(TicketChannel.OUVIDORIA);
      expect(result!.priority).toBe(TicketPriority.HIGH);
    });

    it('deve retornar OUVIDORIA + HIGH para "racismo"', () => {
      const result = applyCriticalRules('Fui vítima de racismo no trabalho');
      expect(result).not.toBeNull();
      expect(result!.channel).toBe(TicketChannel.OUVIDORIA);
      expect(result!.priority).toBe(TicketPriority.HIGH);
    });

    it('deve retornar OUVIDORIA + HIGH para "assediada" (forma flexionada)', () => {
      const result = applyCriticalRules('Fui assediada pelo meu supervisor');
      expect(result).not.toBeNull();
      expect(result!.channel).toBe(TicketChannel.OUVIDORIA);
      expect(result!.priority).toBe(TicketPriority.HIGH);
    });

    it('deve retornar OUVIDORIA + HIGH para "deu em cima" (expressão composta)', () => {
      const result = applyCriticalRules('O chefe deu em cima de mim na festa da empresa');
      expect(result).not.toBeNull();
      expect(result!.channel).toBe(TicketChannel.OUVIDORIA);
      expect(result!.priority).toBe(TicketPriority.HIGH);
    });

    it('deve ser case-insensitive para termos críticos', () => {
      const result = applyCriticalRules('SOFRI ASSÉDIO MORAL');
      expect(result).not.toBeNull();
      expect(result!.channel).toBe(TicketChannel.OUVIDORIA);
    });

    it('deve normalizar acentos em termos críticos', () => {
      const result = applyCriticalRules('Houve importunação sexual');
      expect(result).not.toBeNull();
      expect(result!.channel).toBe(TicketChannel.OUVIDORIA);
    });
  });

  describe('casos não-críticos → null (prossegue ao LLM)', () => {
    it('deve retornar null para problema técnico genérico', () => {
      const result = applyCriticalRules('Não consigo acessar minha conta');
      expect(result).toBeNull();
    });

    it('deve retornar null para texto vazio', () => {
      const result = applyCriticalRules('');
      expect(result).toBeNull();
    });

    it('deve retornar null para texto apenas com números', () => {
      const result = applyCriticalRules('12345 67890');
      expect(result).toBeNull();
    });

    it('deve retornar null para mensagem curta genérica', () => {
      const result = applyCriticalRules('bom dia');
      expect(result).toBeNull();
    });
  });

  describe('texto com termos críticos e não-críticos misturados', () => {
    it('deve priorizar termo crítico mesmo em meio a conteúdo técnico', () => {
      const result = applyCriticalRules(
        'O sistema está com bug e o gerente praticou assédio moral',
      );
      expect(result).not.toBeNull();
      expect(result!.channel).toBe(TicketChannel.OUVIDORIA);
    });
  });
});
