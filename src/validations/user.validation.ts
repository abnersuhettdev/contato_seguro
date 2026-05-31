import { z } from 'zod';

const nameField = z
  .string({ required_error: 'Nome é obrigatório' })
  .min(3, 'Nome deve ter pelo menos 3 caracteres');

const emailField = z
  .string({ required_error: 'Email é obrigatório' })
  .email('Email inválido');

const userIdParam = z.string().uuid('ID do usuário deve ser um UUID válido');

export const createUserSchema = z.object({
  body: z.object({
    name: nameField,
    email: emailField,
  }),
});

export const updateUserSchema = z.object({
  params: z.object({
    id: userIdParam,
  }),
  body: z
    .object({
      name: nameField.optional(),
      email: emailField.optional(),
    })
    .refine((data) => data.name !== undefined || data.email !== undefined, {
      message: 'Informe ao menos name ou email',
      path: ['name'],
    }),
});

export const userIdParamSchema = z.object({
  params: z.object({
    id: userIdParam,
  }),
});
