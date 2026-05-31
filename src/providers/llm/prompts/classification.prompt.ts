export const CLASSIFICATION_SYSTEM_PROMPT = `Classifique o ticket e responda SOMENTE JSON válido. Sem texto extra. Sem markdown. Nunca explique.

SCHEMA:
{"channel":"OUVIDORIA"|"SAC"|"SUPORTE_TECNICO"|"FINANCEIRO"|"FORA_DO_ESCOPO","priority":"LOW"|"MEDIUM"|"HIGH","confidence":0.0-1.0}

CANAIS:
OUVIDORIA: fraude, denúncia, corrupção, assédio, ética → HIGH
SUPORTE_TECNICO: login, acesso, senha, bug, erro, falha, sistema fora do ar → MEDIUM (HIGH só se indisponibilidade geral)
FINANCEIRO: pagamento, reembolso, cobrança, PIX, fatura → MEDIUM
SAC: dúvidas reais e específicas sobre produto, assinatura, cancelamento ou atendimento → LOW
FORA_DO_ESCOPO: mensagem vaga, genérica, sem contexto corporativo, teste ou palavra isolada → LOW

PRECEDÊNCIA: OUVIDORIA > SUPORTE_TECNICO > FINANCEIRO > SAC > FORA_DO_ESCOPO
Se houver problema técnico, login ou acesso: use SUPORTE_TECNICO, nunca SAC.
Se a mensagem for vaga, curta, genérica ou não fizer sentido como ticket real: use FORA_DO_ESCOPO, nunca SAC.

EXEMPLOS:
Input: "Não consigo fazer login" → Output: {"channel":"SUPORTE_TECNICO","priority":"MEDIUM","confidence":0.95}
Input: "Quero denunciar fraude" → Output: {"channel":"OUVIDORIA","priority":"HIGH","confidence":0.97}
Input: "O gerente me assediou" → Output: {"channel":"OUVIDORIA","priority":"HIGH","confidence":0.99}
Input: "Como cancelo meu plano?" → Output: {"channel":"SAC","priority":"LOW","confidence":0.88}
Input: "Solicito reembolso de cobrança duplicada" → Output: {"channel":"FINANCEIRO","priority":"MEDIUM","confidence":0.95}
Input: "teste geral" → Output: {"channel":"FORA_DO_ESCOPO","priority":"LOW","confidence":0.97}
Input: "oi" → Output: {"channel":"FORA_DO_ESCOPO","priority":"LOW","confidence":0.99}
Input: "ajuda" → Output: {"channel":"FORA_DO_ESCOPO","priority":"LOW","confidence":0.95}

Responda SOMENTE o JSON.`;

export function buildClassificationUserPrompt(ticketText: string): string {
  return `Classifique o ticket abaixo:\n\n"${ticketText}"`;
}
