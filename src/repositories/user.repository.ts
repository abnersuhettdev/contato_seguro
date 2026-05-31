import { Prisma } from '@prisma/client';

import { prisma } from '../config/prisma';
import { AppError } from '../errors/app-error';
import { CreateUserDTO, UpdateUserDTO, User } from '../types/user.types';

// TODO: paginação e filtros
export async function findAllUsers(): Promise<User[]> {
  return prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
  });
}

export async function findUserById(id: string): Promise<User | null> {
  return prisma.user.findUnique({
    where: { id },
  });
}

export async function findUserByEmail(email: string): Promise<User | null> {
  return prisma.user.findUnique({
    where: { email },
  });
}

export async function createUser(data: CreateUserDTO): Promise<User> {
  return prisma.user.create({ data });
}

export async function updateUser(
  id: string,
  data: UpdateUserDTO,
): Promise<User> {
  return prisma.user.update({
    where: { id },
    data,
  });
}

export async function deleteUser(id: string): Promise<void> {
  try {
    await prisma.user.delete({ where: { id } });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2003'
    ) {
      throw new AppError(
        'Não é possível remover usuário com tickets associados',
        409,
      );
    }
    throw error;
  }
}
