import { z } from 'zod';

/**
 * Schema Zod para validação segura de toda resposta do LLM.
 * Garante que o modelo retornou uma classificação bem formada.
 */
export const classificationResponseSchema = z.object({
  channel: z.enum([
    'OUVIDORIA',
    'SAC',
    'SUPORTE_TECNICO',
    'FINANCEIRO',
    'FORA_DO_ESCOPO',
  ]),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  confidence: z.number().min(0).max(1),
});

export type ClassificationResponse = z.infer<
  typeof classificationResponseSchema
>;
