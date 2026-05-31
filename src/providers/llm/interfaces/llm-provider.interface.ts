import { ClassificationResult } from '../types/llm.types';

export interface LLMProvider {
  classify(text: string): Promise<ClassificationResult>;
}
