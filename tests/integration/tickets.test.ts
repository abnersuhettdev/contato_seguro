import { TicketChannel, TicketPriority, TicketStatus } from '@prisma/client';
import request from 'supertest';

import { app } from '../../src/app';
import { mockTicket, mockTicketSac } from '../fixtures/ticket.fixture';
import { mockUser } from '../fixtures/user.fixture';
import { getTicketPrismaMock, getUserPrismaMock } from '../mocks/prisma.mock';

// Impede chamadas reais à API Groq durante os testes.
// SyntaxError é não-retryable no AIClassificationService,
// por isso o fallback por palavras-chave é ativado imediatamente.
jest.mock('../../src/providers/llm/groq/groq.provider', () => ({
  GroqProvider: jest.fn().mockImplementation(() => ({
    classify: jest
      .fn()
      .mockRejectedValue(
        new SyntaxError('Groq indisponível no ambiente de teste'),
      ),
  })),
}));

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
const ticketMock = getTicketPrismaMock();

describe('API de Tickets', () => {
  describe('GET /tickets', () => {
    it('deve retornar todos os tickets com status 200', async () => {
      ticketMock.findMany.mockResolvedValue([mockTicket, mockTicketSac]);

      const response = await request(app).get('/tickets');

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(2);
      expect(response.body[0].id).toBe(mockTicket.id);
    });

    it('deve retornar array vazio quando não há tickets', async () => {
      ticketMock.findMany.mockResolvedValue([]);

      const response = await request(app).get('/tickets');

      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });
  });

  describe('GET /tickets/:id', () => {
    it('deve retornar o ticket quando encontrado', async () => {
      ticketMock.findUnique.mockResolvedValue(mockTicket);

      const response = await request(app).get(`/tickets/${mockTicket.id}`);

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(mockTicket.id);
      expect(response.body.channel).toBe(TicketChannel.OUVIDORIA);
    });

    it('deve retornar 404 quando o ticket não existe', async () => {
      ticketMock.findUnique.mockResolvedValue(null);

      const response = await request(app).get(`/tickets/${mockTicket.id}`);

      expect(response.status).toBe(404);
      expect(response.body.message).toBe('Ticket não encontrado');
    });

    it('deve retornar 400 com detalhes do erro para UUID inválido', async () => {
      const response = await request(app).get('/tickets/not-a-valid-uuid');

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Erro de validação');
      expect(response.body.errors).toHaveLength(1);
      expect(response.body.errors[0].field).toBe('id');
      expect(response.body.errors[0].message).toMatch(/UUID/);
    });
  });

  describe('POST /tickets', () => {
    it('deve criar ticket com classificação automática e retornar 201', async () => {
      userMock.findUnique.mockResolvedValue(mockUser);
      ticketMock.create.mockResolvedValue(mockTicket);

      const response = await request(app).post('/tickets').send({
        description: 'Quero denunciar fraude no sistema da empresa',
        userId: mockUser.id,
      });

      expect(response.status).toBe(201);
      expect(response.body.channel).toBe(TicketChannel.OUVIDORIA);
      expect(response.body.priority).toBe(TicketPriority.HIGH);
      expect(response.body.status).toBe(TicketStatus.OPEN);
    });

    it('deve retornar 404 quando o usuário não existe', async () => {
      userMock.findUnique.mockResolvedValue(null);

      const response = await request(app).post('/tickets').send({
        description: 'Descricao valida do ticket para teste aqui',
        userId: mockUser.id,
      });

      expect(response.status).toBe(404);
      expect(response.body.message).toBe('Usuário não encontrado');
    });

    it('deve retornar 400 com campo e mensagem quando descrição é muito curta', async () => {
      const response = await request(app).post('/tickets').send({
        description: 'curta',
        userId: mockUser.id,
      });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Erro de validação');
      expect(response.body.errors).toHaveLength(1);
      expect(response.body.errors[0].field).toBe('description');
      expect(response.body.errors[0].message).toBe(
        'Descrição deve possuir pelo menos 10 caracteres',
      );
    });

    it('deve retornar 400 com campo e mensagem quando userId não é UUID válido', async () => {
      const response = await request(app).post('/tickets').send({
        description: 'Descricao valida do ticket para teste aqui',
        userId: 'not-a-valid-uuid',
      });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Erro de validação');
      expect(response.body.errors).toHaveLength(1);
      expect(response.body.errors[0].field).toBe('userId');
      expect(response.body.errors[0].message).toBe(
        'userId deve ser um UUID válido',
      );
    });

    it('deve retornar 400 com lista de erros quando body está vazio', async () => {
      const response = await request(app).post('/tickets').send({});

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Erro de validação');
      expect(Array.isArray(response.body.errors)).toBe(true);
      expect(response.body.errors.length).toBeGreaterThanOrEqual(1);
    });

    // Groq está mockado para falhar com SyntaxError (não-retryable),
    // ativando o fallback por palavras-chave imediatamente.
    it('deve acionar fallback por palavras-chave quando o Groq falha', async () => {
      const financialTicket = {
        ...mockTicket,
        description: 'pagamento duplicado',
        channel: TicketChannel.FINANCEIRO,
        priority: TicketPriority.MEDIUM,
      };
      userMock.findUnique.mockResolvedValue(mockUser);
      ticketMock.create.mockResolvedValue(financialTicket);

      const response = await request(app).post('/tickets').send({
        description: 'pagamento duplicado',
        userId: mockUser.id,
      });

      expect(response.status).toBe(201);
      expect(response.body.channel).toBe(TicketChannel.FINANCEIRO);
      expect(response.body.priority).toBe(TicketPriority.MEDIUM);
    });
  });

  describe('PUT /tickets/:id/status', () => {
    it('deve atualizar status do ticket para IN_PROGRESS', async () => {
      const updatedTicket = { ...mockTicket, status: TicketStatus.IN_PROGRESS };
      ticketMock.findUnique.mockResolvedValue(mockTicket);
      ticketMock.update.mockResolvedValue(updatedTicket);

      const response = await request(app)
        .put(`/tickets/${mockTicket.id}/status`)
        .send({ status: TicketStatus.IN_PROGRESS });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe(TicketStatus.IN_PROGRESS);
    });

    it('deve retornar 404 quando o ticket não existe', async () => {
      ticketMock.findUnique.mockResolvedValue(null);

      const response = await request(app)
        .put(`/tickets/${mockTicket.id}/status`)
        .send({ status: TicketStatus.IN_PROGRESS });

      expect(response.status).toBe(404);
      expect(response.body.message).toBe('Ticket não encontrado');
    });

    it('deve retornar 400 com campo e mensagem para status inválido', async () => {
      const response = await request(app)
        .put(`/tickets/${mockTicket.id}/status`)
        .send({ status: 'STATUS_INVALIDO' });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Erro de validação');
      expect(response.body.errors).toHaveLength(1);
      expect(response.body.errors[0].field).toBe('status');
      expect(response.body.errors[0].message).toMatch(
        /OPEN.*IN_PROGRESS.*RESOLVED.*CLOSED/,
      );
    });

    it('deve retornar 400 com detalhe do campo para UUID inválido', async () => {
      const response = await request(app)
        .put('/tickets/not-a-valid-uuid/status')
        .send({ status: TicketStatus.IN_PROGRESS });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Erro de validação');
      expect(response.body.errors).toHaveLength(1);
      expect(response.body.errors[0].field).toBe('id');
    });
  });
});
