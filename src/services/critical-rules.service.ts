import { TicketChannel, TicketPriority } from '@prisma/client';

import { ClassificationResult } from '../providers/llm/types/llm.types';
import { normalizeText } from '../utils/text.utils';

// Termos que exigem escalação imediata para ouvidoria
const CRITICAL_OUVIDORIA_TERMS = [
  'assedio',
  'assediou',
  'assediada',
  'assediado',
  'abuso sexual',
  'abuso moral',
  'abusou',
  'discriminacao',
  'discriminou',
  'discriminada',
  'discriminado',
  'pressao psicologica',
  'comportamento inadequado',
  'importunacao',
  'intimidacao',
  'deu em cima',
  'racismo',
  'machismo',
  'homofobia',
  'xenofobia',
] as const;

export function applyCriticalRules(text: string): ClassificationResult | null {
  const normalized = normalizeText(text);

  const isCritical = CRITICAL_OUVIDORIA_TERMS.some((term) =>
    normalized.includes(term),
  );

  if (isCritical) {
    return {
      channel: TicketChannel.OUVIDORIA,
      priority: TicketPriority.HIGH,
      confidence: 1,
    };
  }

  return null;
}
