import { TicketChannel, TicketPriority } from '@prisma/client';
import { LLMProvider } from '../../src/providers/llm/interfaces/llm-provider.interface';
import { ClassificationResult } from '../../src/providers/llm/types/llm.types';
import { AIClassificationService } from '../../src/services/ai-classification.service';

const AI_RESULT_SUPORTE: ClassificationResult = {
  channel: TicketChannel.SUPORTE_TECNICO,
  priority: TicketPriority.MEDIUM,
  confidence: 0.94,
};

describe('AIClassificationService', () => {
  function buildMockProvider(): LLMProvider {
    return { classify: jest.fn() };
  }
  const instantSleep = jest.fn().mockResolvedValue(undefined);
  function buildService(provider: LLMProvider, maxRetries = 2) {
    return new AIClassificationService(provider, maxRetries, instantSleep);
  }
  beforeEach(() => {
    jest.clearAllMocks();
    instantSleep.mockResolvedValue(undefined);
  });

  it('deve retornar o resultado do provider na primeira tentativa (sucesso imediato)', async () => {
    const provider = buildMockProvider();
    (provider.classify as jest.Mock).mockResolvedValue(AI_RESULT_SUPORTE);
    const service = buildService(provider);
    const result = await service.classify('Não consigo fazer login');
    expect(result.channel).toBe(TicketChannel.SUPORTE_TECNICO);
    expect(result.priority).toBe(TicketPriority.MEDIUM);
    expect(result.confidence).toBe(0.94);
  });

  it('deve retornar sucesso após falhas e retry (retry até sucesso)', async () => {
    const provider = buildMockProvider();
    (provider.classify as jest.Mock)
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce(AI_RESULT_SUPORTE);
    const service = buildService(provider);
    const result = await service.classify('Não consigo fazer login');
    expect(result.channel).toBe(TicketChannel.SUPORTE_TECNICO);
    expect(result.priority).toBe(TicketPriority.MEDIUM);
    expect(result.confidence).toBe(0.94);
  });

  it('deve aplicar fallback após todas as tentativas falharem (falha total → fallback)', async () => {
    const provider = buildMockProvider();
    (provider.classify as jest.Mock).mockRejectedValue(
      new Error('Network error'),
    );
    const service = buildService(provider);
    const result = await service.classify('pagamento duplicado');
    expect(result.channel).toBe(TicketChannel.FINANCEIRO);
    expect(result.priority).toBe(TicketPriority.MEDIUM);
    expect(result.confidence).toBe(1);
  });

  it('deve aplicar fail-fast e fallback para erro não-retryable', async () => {
    const provider = buildMockProvider();
    (provider.classify as jest.Mock).mockRejectedValue(
      new SyntaxError('Unexpected token'),
    );
    const service = buildService(provider);
    const result = await service.classify('pagamento duplicado');
    expect(result.channel).toBe(TicketChannel.FINANCEIRO);
    expect(result.priority).toBe(TicketPriority.MEDIUM);
    expect(result.confidence).toBe(1);
  });

  describe('validação semântica pós-LLM (validateSemanticConsistency)', () => {
    it('Regra 1: deve reclassificar SAC + termos técnicos para SUPORTE_TECNICO', async () => {
      const provider = buildMockProvider();
      (provider.classify as jest.Mock).mockResolvedValue({
        channel: TicketChannel.SAC,
        priority: TicketPriority.LOW,
        confidence: 0.8,
      });
      const service = buildService(provider);
      const result = await service.classify('Não consigo fazer login no sistema');
      expect(result.channel).toBe(TicketChannel.SUPORTE_TECNICO);
      expect(result.priority).toBe(TicketPriority.MEDIUM);
    });

    it('Regra 2: deve reclassificar FORA_DO_ESCOPO + contexto corporativo para SAC', async () => {
      const provider = buildMockProvider();
      (provider.classify as jest.Mock).mockResolvedValue({
        channel: TicketChannel.FORA_DO_ESCOPO,
        priority: TicketPriority.LOW,
        confidence: 0.6,
      });
      const service = buildService(provider);
      const result = await service.classify('Meu gerente não está sendo justo comigo');
      expect(result.channel).toBe(TicketChannel.SAC);
      expect(result.priority).toBe(TicketPriority.LOW);
    });

    it('Regra 2: deve manter FORA_DO_ESCOPO quando não há contexto corporativo', async () => {
      const provider = buildMockProvider();
      (provider.classify as jest.Mock).mockResolvedValue({
        channel: TicketChannel.FORA_DO_ESCOPO,
        priority: TicketPriority.LOW,
        confidence: 0.6,
      });
      const service = buildService(provider);
      const result = await service.classify('Quero saber como está o tempo');
      expect(result.channel).toBe(TicketChannel.FORA_DO_ESCOPO);
      expect(result.priority).toBe(TicketPriority.LOW);
    });

    it('Regra 3: deve reclassificar SAC sem contexto de negócio para FORA_DO_ESCOPO', async () => {
      const provider = buildMockProvider();
      (provider.classify as jest.Mock).mockResolvedValue({
        channel: TicketChannel.SAC,
        priority: TicketPriority.LOW,
        confidence: 0.7,
      });
      const service = buildService(provider);
      const result = await service.classify('Isso é um teste genérico');
      expect(result.channel).toBe(TicketChannel.FORA_DO_ESCOPO);
      expect(result.priority).toBe(TicketPriority.LOW);
    });

    it('Regra 3: deve manter SAC quando há contexto de negócio reconhecível', async () => {
      const provider = buildMockProvider();
      (provider.classify as jest.Mock).mockResolvedValue({
        channel: TicketChannel.SAC,
        priority: TicketPriority.LOW,
        confidence: 0.7,
      });
      const service = buildService(provider);
      const result = await service.classify('Gostaria de cancelar minha assinatura');
      expect(result.channel).toBe(TicketChannel.SAC);
      expect(result.priority).toBe(TicketPriority.LOW);
    });
  });
});
