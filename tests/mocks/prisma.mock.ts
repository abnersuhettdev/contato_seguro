//Helper para acessar as funções mock do Prisma nos testes de integração.

import { prisma } from '../../src/config/prisma';

export function getUserPrismaMock(): {
  findMany: jest.Mock;
  findUnique: jest.Mock;
  create: jest.Mock;
  update: jest.Mock;
  delete: jest.Mock;
} {
  return {
    findMany: prisma.user.findMany as jest.Mock,
    findUnique: prisma.user.findUnique as jest.Mock,
    create: prisma.user.create as jest.Mock,
    update: prisma.user.update as jest.Mock,
    delete: prisma.user.delete as jest.Mock,
  };
}

export function getTicketPrismaMock(): {
  findMany: jest.Mock;
  findUnique: jest.Mock;
  create: jest.Mock;
  update: jest.Mock;
} {
  return {
    findMany: prisma.ticket.findMany as jest.Mock,
    findUnique: prisma.ticket.findUnique as jest.Mock,
    create: prisma.ticket.create as jest.Mock,
    update: prisma.ticket.update as jest.Mock,
  };
}
