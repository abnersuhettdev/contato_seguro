import { Router } from 'express';

import * as ticketController from '../controllers/ticket.controller';
import { validate } from '../middlewares/validate.middleware';
import {
  createTicketSchema,
  ticketIdParamSchema,
  updateTicketStatusSchema,
} from '../validations/ticket.validation';

const router = Router();

router.post('/', validate(createTicketSchema), ticketController.createTicket);
router.get('/', ticketController.listTickets);
router.get(
  '/:id',
  validate(ticketIdParamSchema),
  ticketController.getTicketById,
);
router.put(
  '/:id/status',
  validate(updateTicketStatusSchema),
  ticketController.updateTicketStatus,
);

export { router as ticketRouter };
