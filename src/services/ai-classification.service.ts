import { TicketChannel, TicketPriority } from '@prisma/client';
import { ZodError } from 'zod';

import { aiConfig } from '../config/ai.config';
import { LLMProvider } from '../providers/llm/interfaces/llm-provider.interface';
import {
  ClassificationResult,
  LLMClassificationMetrics,
} from '../providers/llm/types/llm.types';
import { normalizeText } from '../utils/text.utils';
import { applyCriticalRules } from './critical-rules.service';
import { classifyTicket } from './keyword-classification.service';

const BASE_RETRY_DELAY_MS = 100;

// Termos que indicam problema técnico usados para corrigir falso SAC do LLM
const TECH_SUPPORT_TERMS = [
  'login',
  'senha',
  'autenticacao',
  'acesso',
  'acessar',
  'sistema',
  'plataforma',
  'erro',
  'falha',
  'bug',
  'nao consigo',
  'nao funciona',
] as const;

// Termos de contexto corporativo evita que tickets de ambiente de trabalho caiam em FORA_DO_ESCOPO
const CORPORATE_CONTEXT_TERMS = [
  'gerente',
  'supervisor',
  'chefe',
  'diretor',
  'funcionario',
  'colaborador',
  'trabalhador',
  'empresa',
  'corporacao',
  'organizacao',
  'cargo',
  'emprego',
  'contrato',
  'salario',
  'demissao',
  'admissao',
  'departamento',
  'setor',
  'equipe',
  'rh',
  'recursos humanos',
  'ambiente de trabalho',
  'local de trabalho',
  'meu superior',
  'minha equipe',
] as const;

// Termos que distinguem mensagens com intenção real de mensagens vagas
const BUSINESS_CONTEXT_TERMS = [
  // ouvidoria
  'fraude',
  'denuncia',
  'corrupcao',
  'assedio',
  'etica',
  'abuso',
  // suporte técnico
  'login',
  'senha',
  'bug',
  'erro',
  'falha',
  'acesso',
  'acessar',
  'sistema',
  'plataforma',
  'nao funciona',
  'nao consigo',
  'instabilidade',
  // financeiro
  'pagamento',
  'reembolso',
  'cobranca',
  'boleto',
  'pix',
  'fatura',
  'cobrado',
  // sac
  'cancelamento',
  'cancelar',
  'assinatura',
  'plano',
  'produto',
  'entrega',
  'atendimento',
  'duvida',
  'informacao',
  'contrato',
  'prazo',
  // corporativo
  'empresa',
  'gerente',
  'supervisor',
  'funcionario',
  'colaborador',
] as const;

/**
 * Validação semântica pós-LLM. Corrige classificações incoerentes:
 *   1. SAC + termos técnicos > SUPORTE_TECNICO + MEDIUM
 *   2. FORA_DO_ESCOPO + contexto corporativo > SAC + LOW
 *   3. SAC + sem contexto de negócio > FORA_DO_ESCOPO + LOW
 */
function validateSemanticConsistency(
  text: string,
  result: ClassificationResult,
): ClassificationResult {
  const normalized = normalizeText(text);

  // Regra 1: SAC + termos técnicos > SUPORTE_TECNICO
  if (result.channel === TicketChannel.SAC) {
    const hasTechTerms = TECH_SUPPORT_TERMS.some((term) =>
      normalized.includes(term),
    );
    if (hasTechTerms) {
      return {
        channel: TicketChannel.SUPORTE_TECNICO,
        priority: TicketPriority.MEDIUM,
        confidence: result.confidence,
      };
    }
  }

  // Regra 2: FORA_DO_ESCOPO + contexto corporativo > SAC
  if (result.channel === TicketChannel.FORA_DO_ESCOPO) {
    const hasCorporateContext = CORPORATE_CONTEXT_TERMS.some((term) =>
      normalized.includes(term),
    );
    if (hasCorporateContext) {
      return {
        channel: TicketChannel.SAC,
        priority: TicketPriority.LOW,
        confidence: result.confidence,
      };
    }
  }

  // Regra 3: SAC sem contexto de negócio > FORA_DO_ESCOPO
  if (result.channel === TicketChannel.SAC) {
    const hasBusinessContext = BUSINESS_CONTEXT_TERMS.some((term) =>
      normalized.includes(term),
    );
    if (!hasBusinessContext) {
      return {
        channel: TicketChannel.FORA_DO_ESCOPO,
        priority: TicketPriority.LOW,
        confidence: result.confidence,
      };
    }
  }

  return result;
}

// Erros não-retryable: schema inválido ou JSON malformado.
// Demais erros (rede, timeout, 5xx) são elegíveis para retry.
function isRetryableError(error: unknown): boolean {
  if (error instanceof ZodError) return false;
  if (error instanceof SyntaxError) return false;
  return true;
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class AIClassificationService {
  private readonly provider: LLMProvider;
  private readonly maxRetries: number;
  private readonly sleepFn: (ms: number) => Promise<void>;

  /**
   * @param provider   - Implementação LLMProvider
   * @param maxRetries - Sobrescreve aiConfig.groq.maxRetries
   * @param sleepFn    - Função de delay entre retentativas
   */
  constructor(
    provider: LLMProvider,
    maxRetries?: number,
    sleepFn?: (ms: number) => Promise<void>,
  ) {
    this.provider = provider;
    this.maxRetries = maxRetries ?? aiConfig.groq.maxRetries;
    this.sleepFn = sleepFn ?? defaultSleep;
  }

  async classify(text: string): Promise<ClassificationResult> {
    const startTime = Date.now();

    const criticalResult = applyCriticalRules(text);
    if (criticalResult !== null) {
      const metrics: LLMClassificationMetrics = {
        provider: aiConfig.provider,
        model: 'critical-rules',
        latencyMs: Date.now() - startTime,
        retries: 0,
        fallbackUsed: false,
        confidence: criticalResult.confidence,
      };
      console.log(
        '[AIClassificationService] regra crítica acionada',
        JSON.stringify(metrics),
      );
      return criticalResult;
    }

    let retries = 0;
    let lastError: unknown;

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      if (attempt > 0) {
        // Backoff exponencial: 100ms, 200ms, 400ms...
        await this.sleepFn(BASE_RETRY_DELAY_MS * Math.pow(2, attempt - 1));
        retries = attempt;

        console.warn(
          `[AIClassificationService] tentativa ${attempt}/${this.maxRetries}`,
          lastError instanceof Error ? lastError.message : String(lastError),
        );
      }

      try {
        const rawResult = await this.provider.classify(text);

        const result = validateSemanticConsistency(text, rawResult);

        const metrics: LLMClassificationMetrics = {
          provider: aiConfig.provider,
          model: aiConfig.groq.model,
          latencyMs: Date.now() - startTime,
          retries,
          fallbackUsed: false,
          confidence: result.confidence,
        };

        console.log('[AIClassificationService]', JSON.stringify(metrics));

        return result;
      } catch (error) {
        lastError = error;

        if (!isRetryableError(error)) break;
      }
    }

    return this.executeFallback(text, startTime, retries, lastError);
  }

  private executeFallback(
    text: string,
    startTime: number,
    retries: number,
    error: unknown,
  ): ClassificationResult {
    const { channel, priority } = classifyTicket(text);

    const metrics: LLMClassificationMetrics = {
      provider: aiConfig.provider,
      model: aiConfig.groq.model,
      latencyMs: Date.now() - startTime,
      retries,
      fallbackUsed: true,
      confidence: 1,
    };

    console.warn(
      '[AIClassificationService] fallback acionado',
      JSON.stringify(metrics),
      error instanceof Error ? error.message : String(error),
    );

    return {
      channel,
      priority,
      confidence: 1,
    };
  }
}
