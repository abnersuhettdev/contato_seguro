import { NextFunction, Request, Response } from 'express';

import { AppError } from '../errors/app-error';

export function errorMiddleware(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    const body: Record<string, unknown> = {
      message: err.message,
      statusCode: err.statusCode,
    };
    if (err.errors && err.errors.length > 0) {
      body['errors'] = err.errors;
    }
    res.status(err.statusCode).json(body);
    return;
  }

  res.status(500).json({
    message: 'Erro interno do servidor',
    statusCode: 500,
  });
}
