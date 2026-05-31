import { AppError } from '../errors/app-error';
import { createLLMProvider } from '../providers/llm/provider-factory';
import * as ticketRepository from '../repositories/ticket.repository';
import * as userRepository from '../repositories/user.repository';
import {
  CreateTicketDTO,
  Ticket,
  UpdateTicketStatusDTO,
} from '../types/ticket.types';
import { AIClassificationService } from './ai-classification.service';

const aiClassificationService = new AIClassificationService(
  createLLMProvider(),
);

export async function listTickets(): Promise<Ticket[]> {
  return ticketRepository.findAllTickets();
}

export async function getTicketById(id: string): Promise<Ticket> {
  const ticket = await ticketRepository.findTicketById(id);

  if (!ticket) {
    throw new AppError('Ticket não encontrado', 404);
  }

  return ticket;
}

export async function createTicket(data: CreateTicketDTO): Promise<Ticket> {
  const user = await userRepository.findUserById(data.userId);

  if (!user) {
    throw new AppError('Usuário não encontrado', 404);
  }

  const { channel, priority } = await aiClassificationService.classify(
    data.description,
  );

  return ticketRepository.createTicket(data, channel, priority);
}

export async function updateTicketStatus(
  id: string,
  data: UpdateTicketStatusDTO,
): Promise<Ticket> {
  const ticket = await ticketRepository.findTicketById(id);

  if (!ticket) {
    throw new AppError('Ticket não encontrado', 404);
  }

  return ticketRepository.updateTicketStatus(id, data);
}
