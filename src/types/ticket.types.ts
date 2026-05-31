import { TicketChannel, TicketPriority, TicketStatus } from '@prisma/client';

export interface Ticket {
  id: string;
  description: string;
  channel: TicketChannel;
  priority: TicketPriority;
  status: TicketStatus;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateTicketDTO {
  description: string;
  userId: string;
}

export interface UpdateTicketStatusDTO {
  status: TicketStatus;
}
