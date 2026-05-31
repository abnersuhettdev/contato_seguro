import { NextFunction, Request, Response } from 'express';

import * as ticketService from '../services/ticket.service';

export async function listTickets(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tickets = await ticketService.listTickets();
    res.status(200).json(tickets);
  } catch (error) {
    next(error);
  }
}

export async function getTicketById(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const id = req.params['id'] as string;
    const ticket = await ticketService.getTicketById(id);
    res.status(200).json(ticket);
  } catch (error) {
    next(error);
  }
}

export async function createTicket(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const ticket = await ticketService.createTicket(req.body);
    res.status(201).json(ticket);
  } catch (error) {
    next(error);
  }
}

export async function updateTicketStatus(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const id = req.params['id'] as string;
    const ticket = await ticketService.updateTicketStatus(id, req.body);
    res.status(200).json(ticket);
  } catch (error) {
    next(error);
  }
}
