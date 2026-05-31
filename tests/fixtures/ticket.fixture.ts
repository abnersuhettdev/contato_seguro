import { TicketChannel, TicketPriority, TicketStatus } from '@prisma/client';

import { Ticket } from '../../src/types/ticket.types';

export const mockTicket: Ticket = {
  id: '660e8400-e29b-41d4-a716-446655440001',
  description: 'Quero denunciar fraude no sistema da empresa',
  channel: TicketChannel.OUVIDORIA,
  priority: TicketPriority.HIGH,
  status: TicketStatus.OPEN,
  userId: '550e8400-e29b-41d4-a716-446655440001',
  createdAt: new Date('2024-01-01T00:00:00.000Z'),
  updatedAt: new Date('2024-01-01T00:00:00.000Z'),
};

export const mockTicketSac: Ticket = {
  id: '660e8400-e29b-41d4-a716-446655440002',
  description: 'Preciso de ajuda com minha conta',
  channel: TicketChannel.SAC,
  priority: TicketPriority.LOW,
  status: TicketStatus.OPEN,
  userId: '550e8400-e29b-41d4-a716-446655440001',
  createdAt: new Date('2024-01-02T00:00:00.000Z'),
  updatedAt: new Date('2024-01-02T00:00:00.000Z'),
};
