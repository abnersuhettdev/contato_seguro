import request from 'supertest';

import { app } from '../../src/app';
import { mockUser, mockUserTwo } from '../fixtures/user.fixture';
import { getUserPrismaMock } from '../mocks/prisma.mock';

jest.mock('../../src/config/prisma', () => ({
  prisma: {
    user: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    ticket: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  },
}));

const userMock = getUserPrismaMock();

describe('API de Usuários', () => {
  describe('GET /users', () => {
    it('deve retornar todos os usuários com status 200', async () => {
      userMock.findMany.mockResolvedValue([mockUser, mockUserTwo]);

      const response = await request(app).get('/users');

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(2);
      expect(response.body[0].email).toBe(mockUser.email);
    });

    it('deve retornar array vazio quando não há usuários', async () => {
      userMock.findMany.mockResolvedValue([]);

      const response = await request(app).get('/users');

      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });
  });

  describe('GET /users/:id', () => {
    it('deve retornar o usuário quando encontrado', async () => {
      userMock.findUnique.mockResolvedValue(mockUser);

      const response = await request(app).get(`/users/${mockUser.id}`);

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(mockUser.id);
      expect(response.body.email).toBe(mockUser.email);
    });

    it('deve retornar 404 quando o usuário não existe', async () => {
      userMock.findUnique.mockResolvedValue(null);

      const response = await request(app).get(`/users/${mockUser.id}`);

      expect(response.status).toBe(404);
      expect(response.body.message).toBe('Usuário não encontrado');
    });

    it('deve retornar 400 com detalhes do erro para UUID inválido', async () => {
      const response = await request(app).get('/users/not-a-valid-uuid');

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Erro de validação');
      expect(response.body.errors).toHaveLength(1);
      expect(response.body.errors[0].field).toBe('id');
      expect(response.body.errors[0].message).toMatch(/UUID/);
    });
  });

  describe('POST /users', () => {
    it('deve criar usuário com status 201', async () => {
      userMock.findUnique.mockResolvedValue(null);
      userMock.create.mockResolvedValue(mockUser);

      const response = await request(app)
        .post('/users')
        .send({ name: mockUser.name, email: mockUser.email });

      expect(response.status).toBe(201);
      expect(response.body.email).toBe(mockUser.email);
    });

    it('deve retornar 409 quando o email já está cadastrado', async () => {
      userMock.findUnique.mockResolvedValue(mockUser);

      const response = await request(app)
        .post('/users')
        .send({ name: 'Outro Usuário', email: mockUser.email });

      expect(response.status).toBe(409);
      expect(response.body.message).toBe('Email já existe');
    });

    it('deve retornar 400 com campo e mensagem quando nome é muito curto', async () => {
      const response = await request(app)
        .post('/users')
        .send({ name: 'Ab', email: 'valid@example.com' });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Erro de validação');
      expect(response.body.errors).toHaveLength(1);
      expect(response.body.errors[0].field).toBe('name');
      expect(response.body.errors[0].message).toBe(
        'Nome deve ter pelo menos 3 caracteres',
      );
    });

    it('deve retornar 400 com campo e mensagem quando email é inválido', async () => {
      const response = await request(app)
        .post('/users')
        .send({ name: 'Nome Válido', email: 'nao-e-email' });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Erro de validação');
      expect(response.body.errors).toHaveLength(1);
      expect(response.body.errors[0].field).toBe('email');
      expect(response.body.errors[0].message).toBe('Email inválido');
    });

    it('deve retornar 400 com lista de erros quando body está vazio', async () => {
      const response = await request(app).post('/users').send({});

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Erro de validação');
      expect(Array.isArray(response.body.errors)).toBe(true);
      expect(response.body.errors.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('PUT /users/:id', () => {
    it('deve atualizar usuário com status 200', async () => {
      const updatedUser = {
        ...mockUser,
        name: 'Nome Atualizado',
        email: 'atualizado@example.com',
      };
      userMock.findUnique
        .mockResolvedValueOnce(mockUser)
        .mockResolvedValueOnce(null);
      userMock.update.mockResolvedValue(updatedUser);

      const response = await request(app)
        .put(`/users/${mockUser.id}`)
        .send({ name: 'Nome Atualizado', email: 'atualizado@example.com' });

      expect(response.status).toBe(200);
      expect(response.body.name).toBe('Nome Atualizado');
    });

    it('deve atualizar apenas o email quando nome não é enviado', async () => {
      const updatedUser = { ...mockUser, email: 'valid@example.com' };
      userMock.findUnique
        .mockResolvedValueOnce(mockUser)
        .mockResolvedValueOnce(null);
      userMock.update.mockResolvedValue(updatedUser);

      const response = await request(app)
        .put(`/users/${mockUser.id}`)
        .send({ email: 'valid@example.com' });

      expect(response.status).toBe(200);
      expect(response.body.email).toBe('valid@example.com');
    });

    it('deve retornar 404 quando o usuário não existe', async () => {
      userMock.findUnique.mockResolvedValue(null);

      const response = await request(app)
        .put(`/users/${mockUser.id}`)
        .send({ name: 'Nome Válido', email: 'valid@example.com' });

      expect(response.status).toBe(404);
      expect(response.body.message).toBe('Usuário não encontrado');
    });

    it('deve retornar 400 com detalhe do campo para UUID inválido', async () => {
      const response = await request(app)
        .put('/users/not-a-valid-uuid')
        .send({ name: 'Nome Válido', email: 'valid@example.com' });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Erro de validação');
      expect(response.body.errors).toHaveLength(1);
      expect(response.body.errors[0].field).toBe('id');
    });

    it('deve retornar 400 quando body está vazio', async () => {
      const response = await request(app).put(`/users/${mockUser.id}`).send({});

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Erro de validação');
    });
  });

  describe('DELETE /users/:id', () => {
    it('deve remover usuário com status 204', async () => {
      userMock.findUnique.mockResolvedValue(mockUser);
      userMock.delete.mockResolvedValue(undefined);

      const response = await request(app).delete(`/users/${mockUser.id}`);

      expect(response.status).toBe(204);
    });

    it('deve retornar 404 quando o usuário não existe', async () => {
      userMock.findUnique.mockResolvedValue(null);

      const response = await request(app).delete(`/users/${mockUser.id}`);

      expect(response.status).toBe(404);
      expect(response.body.message).toBe('Usuário não encontrado');
    });

    it('deve retornar 400 com detalhe do campo para UUID inválido', async () => {
      const response = await request(app).delete('/users/not-a-valid-uuid');

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Erro de validação');
      expect(response.body.errors).toHaveLength(1);
      expect(response.body.errors[0].field).toBe('id');
    });
  });
});
