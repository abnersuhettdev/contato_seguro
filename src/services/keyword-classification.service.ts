import { TicketChannel, TicketPriority } from '@prisma/client';

import { normalizeText } from '../utils/text.utils';

interface ClassificationResult {
  channel: TicketChannel;
  priority: TicketPriority;
}

interface ClassificationRule {
  channel: TicketChannel;
  keywords: readonly string[];
  priority: TicketPriority;
}

const CLASSIFICATION_RULES: readonly ClassificationRule[] = [
  {
    channel: TicketChannel.OUVIDORIA,
    keywords: ['fraude', 'assedio', 'corrupcao', 'denuncia', 'etica'],
    priority: TicketPriority.HIGH,
  },
  {
    channel: TicketChannel.FINANCEIRO,
    keywords: ['pagamento', 'reembolso', 'cobranca', 'boleto', 'pix'],
    priority: TicketPriority.MEDIUM,
  },
  {
    channel: TicketChannel.SUPORTE_TECNICO,
    // 'acess' é prefixo intencional para capturar 'acesso', 'acessar', 'inacessível', etc.
    keywords: ['erro', 'bug', 'falha', 'acess', 'login', 'nao funciona'],
    priority: TicketPriority.MEDIUM,
  },
  {
    channel: TicketChannel.SAC,
    keywords: ['duvida', 'informacao', 'ajuda', 'atendimento'],
    priority: TicketPriority.LOW,
  },
];

const DEFAULT_CLASSIFICATION: ClassificationResult = {
  channel: TicketChannel.FORA_DO_ESCOPO,
  priority: TicketPriority.LOW,
};

/**
 * Classificador determinístico por palavras-chave.
 * Atua como fallback do AIClassificationService quando o LLM falha.
 */
export function classifyTicket(description: string): ClassificationResult {
  const normalized = normalizeText(description);

  for (const rule of CLASSIFICATION_RULES) {
    const matched = rule.keywords.some((keyword) =>
      normalized.includes(keyword),
    );
    if (matched) {
      return { channel: rule.channel, priority: rule.priority };
    }
  }

  return DEFAULT_CLASSIFICATION;
}
