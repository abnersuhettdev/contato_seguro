import { TicketChannel, TicketPriority } from '@prisma/client';

import { prisma } from '../config/prisma';
import {
  CreateTicketDTO,
  Ticket,
  UpdateTicketStatusDTO,
} from '../types/ticket.types';

// TODO: adicionar paginação e filtros quando o volume crescer
export async function findAllTickets(): Promise<Ticket[]> {
  return prisma.ticket.findMany({
    orderBy: { createdAt: 'desc' },
  });
}

export async function findTicketById(id: string): Promise<Ticket | null> {
  return prisma.ticket.findUnique({
    where: { id },
  });
}

export async function createTicket(
  data: CreateTicketDTO,
  channel: TicketChannel,
  priority: TicketPriority,
): Promise<Ticket> {
  return prisma.ticket.create({
    data: {
      description: data.description,
      userId: data.userId,
      channel,
      priority,
    },
  });
}

export async function updateTicketStatus(
  id: string,
  data: UpdateTicketStatusDTO,
): Promise<Ticket> {
  return prisma.ticket.update({
    where: { id },
    data: { status: data.status },
  });
}
