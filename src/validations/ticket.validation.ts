import { TicketStatus } from '@prisma/client';
import { z } from 'zod';

const ticketIdParam = z.string().uuid('ID do ticket deve ser um UUID válido');

export const createTicketSchema = z.object({
  body: z.object({
    description: z
      .string({ required_error: 'Descrição é obrigatória' })
      .min(10, 'Descrição deve possuir pelo menos 10 caracteres'),
    userId: z
      .string({ required_error: 'userId é obrigatório' })
      .uuid('userId deve ser um UUID válido'),
  }),
});

export const ticketIdParamSchema = z.object({
  params: z.object({
    id: ticketIdParam,
  }),
});

export const updateTicketStatusSchema = z.object({
  params: z.object({
    id: ticketIdParam,
  }),
  body: z.object({
    status: z.nativeEnum(TicketStatus, {
      errorMap: () => ({
        message:
          'Status inválido. Valores aceitos: OPEN, IN_PROGRESS, RESOLVED, CLOSED',
      }),
    }),
  }),
});
