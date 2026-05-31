import { TicketChannel, TicketPriority, TicketStatus } from '@prisma/client';

import { AppError } from '../../src/errors/app-error';
import * as ticketRepository from '../../src/repositories/ticket.repository';
import * as userRepository from '../../src/repositories/user.repository';
import { AIClassificationService } from '../../src/services/ai-classification.service';
import * as ticketService from '../../src/services/ticket.service';
import { mockTicket, mockTicketSac } from '../fixtures/ticket.fixture';
import { mockUser } from '../fixtures/user.fixture';

jest.mock('../../src/services/ai-classification.service');
jest.mock('../../src/repositories/ticket.repository');
jest.mock('../../src/repositories/user.repository');

const ticketRepositoryMock = ticketRepository as jest.Mocked<
  typeof ticketRepository
>;
const userRepositoryMock = userRepository as jest.Mocked<typeof userRepository>;

let mockClassify: jest.Mock;

beforeAll(() => {
  const instance = (AIClassificationService as jest.Mock).mock.instances[0];
  mockClassify = instance?.classify ?? jest.fn();
});

describe('TicketService', () => {
  describe('listTickets', () => {
    it('deve retornar todos os tickets', async () => {
      ticketRepositoryMock.findAllTickets.mockResolvedValue([
        mockTicket,
        mockTicketSac,
      ]);

      const result = await ticketService.listTickets();

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual(mockTicket);
    });

    it('deve retornar array vazio quando não há tickets', async () => {
      ticketRepositoryMock.findAllTickets.mockResolvedValue([]);

      const result = await ticketService.listTickets();

      expect(result).toEqual([]);
    });
  });

  describe('getTicketById', () => {
    it('deve retornar o ticket quando encontrado', async () => {
      ticketRepositoryMock.findTicketById.mockResolvedValue(mockTicket);

      const result = await ticketService.getTicketById(mockTicket.id);

      expect(result).toEqual(mockTicket);
    });

    it('deve lançar AppError 404 quando ticket não existe', async () => {
      ticketRepositoryMock.findTicketById.mockResolvedValue(null);

      await expect(
        ticketService.getTicketById('nonexistent-id'),
      ).rejects.toThrow(new AppError('Ticket não encontrado', 404));
    });
  });

  describe('createTicket', () => {
    it('deve criar ticket com classificação automática', async () => {
      mockClassify.mockResolvedValue({
        channel: TicketChannel.OUVIDORIA,
        priority: TicketPriority.HIGH,
        confidence: 0.97,
      });
      userRepositoryMock.findUserById.mockResolvedValue(mockUser);
      ticketRepositoryMock.createTicket.mockResolvedValue(mockTicket);

      const result = await ticketService.createTicket({
        description: 'Quero denunciar fraude no sistema da empresa',
        userId: mockUser.id,
      });

      expect(result).toEqual(mockTicket);
      expect(ticketRepositoryMock.createTicket).toHaveBeenCalledWith(
        {
          description: 'Quero denunciar fraude no sistema da empresa',
          userId: mockUser.id,
        },
        TicketChannel.OUVIDORIA,
        TicketPriority.HIGH,
      );
    });

    it('deve passar a descrição ao AIClassificationService', async () => {
      mockClassify.mockResolvedValue({
        channel: TicketChannel.OUVIDORIA,
        priority: TicketPriority.HIGH,
        confidence: 0.97,
      });
      userRepositoryMock.findUserById.mockResolvedValue(mockUser);
      ticketRepositoryMock.createTicket.mockResolvedValue(mockTicket);

      await ticketService.createTicket({
        description: 'quero denunciar fraude',
        userId: mockUser.id,
      });

      expect(mockClassify).toHaveBeenCalledWith('quero denunciar fraude');
    });

    it('deve lançar AppError 404 quando usuário não existe', async () => {
      userRepositoryMock.findUserById.mockResolvedValue(null);

      await expect(
        ticketService.createTicket({
          description: 'Descricao valida do ticket para teste aqui',
          userId: 'nonexistent-user-id',
        }),
      ).rejects.toThrow(new AppError('Usuário não encontrado', 404));

      expect(ticketRepositoryMock.createTicket).not.toHaveBeenCalled();
    });
  });

  describe('updateTicketStatus', () => {
    it('deve atualizar status do ticket com sucesso', async () => {
      const updatedTicket = { ...mockTicket, status: TicketStatus.IN_PROGRESS };
      ticketRepositoryMock.findTicketById.mockResolvedValue(mockTicket);
      ticketRepositoryMock.updateTicketStatus.mockResolvedValue(updatedTicket);

      const result = await ticketService.updateTicketStatus(mockTicket.id, {
        status: TicketStatus.IN_PROGRESS,
      });

      expect(result.status).toBe(TicketStatus.IN_PROGRESS);
    });

    it('deve lançar AppError 404 quando ticket não existe', async () => {
      ticketRepositoryMock.findTicketById.mockResolvedValue(null);

      await expect(
        ticketService.updateTicketStatus('nonexistent-id', {
          status: TicketStatus.RESOLVED,
        }),
      ).rejects.toThrow(new AppError('Ticket não encontrado', 404));

      expect(ticketRepositoryMock.updateTicketStatus).not.toHaveBeenCalled();
    });
  });
});
