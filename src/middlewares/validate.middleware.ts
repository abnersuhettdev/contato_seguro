import { NextFunction, Request, RequestHandler, Response } from 'express';
import { z } from 'zod';

import { AppError, FieldError } from '../errors/app-error';

function normalizePath(parts: (string | number)[]): string {
  const filtered = parts.filter(
    (p) => p !== 'body' && p !== 'params' && p !== 'query',
  );
  return filtered.join('.') || 'unknown';
}

export function validate(schema: z.ZodTypeAny): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse({
      body: req.body,
      params: req.params,
      query: req.query,
    });

    if (!result.success) {
      const errors: FieldError[] = result.error.errors.map((err) => ({
        field: normalizePath(err.path),
        message: err.message,
      }));
      next(new AppError('Erro de validação', 400, errors));
      return;
    }

    next();
  };
}
