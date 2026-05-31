import express, { NextFunction, Request, Response } from 'express';
import swaggerUi from 'swagger-ui-express';

import { swaggerSpec, swaggerUiOptions } from './config/swagger';
import { AppError } from './errors/app-error';
import { errorMiddleware } from './middlewares/error.middleware';
import { ticketRouter } from './routes/ticket.routes';
import { userRouter } from './routes/user.routes';

const app = express();

app.use(express.json({ limit: '50kb' }));

app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({ status: 'ok' });
});

app.use(
  '/api-docs',
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, swaggerUiOptions),
);

app.use('/users', userRouter);
app.use('/tickets', ticketRouter);

app.use((_req: Request, _res: Response, next: NextFunction) => {
  next(new AppError('Rota não encontrada', 404));
});

app.use(errorMiddleware);

export { app };
