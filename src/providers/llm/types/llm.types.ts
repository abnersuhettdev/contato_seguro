import { TicketChannel, TicketPriority } from '@prisma/client';

export interface ClassificationResult {
  channel: TicketChannel;
  priority: TicketPriority;
  confidence: number;
}

export interface LLMClassificationMetrics {
  provider: string;
  model: string;
  latencyMs: number;
  retries: number;
  fallbackUsed: boolean;
  confidence?: number;
}
