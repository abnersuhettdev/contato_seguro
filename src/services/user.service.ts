import { AppError } from '../errors/app-error';
import * as userRepository from '../repositories/user.repository';
import { CreateUserDTO, UpdateUserDTO, User } from '../types/user.types';

export async function listUsers(): Promise<User[]> {
  return userRepository.findAllUsers();
}

export async function getUserById(id: string): Promise<User> {
  const user = await userRepository.findUserById(id);

  if (!user) {
    throw new AppError('Usuário não encontrado', 404);
  }

  return user;
}

export async function createUser(data: CreateUserDTO): Promise<User> {
  const existing = await userRepository.findUserByEmail(data.email);

  if (existing) {
    throw new AppError('Email já existe', 409);
  }

  return userRepository.createUser(data);
}

export async function updateUser(
  id: string,
  data: UpdateUserDTO,
): Promise<User> {
  const user = await userRepository.findUserById(id);

  if (!user) {
    throw new AppError('Usuário não encontrado', 404);
  }

  if (data.email !== undefined && data.email !== user.email) {
    const emailTaken = await userRepository.findUserByEmail(data.email);

    if (emailTaken) {
      throw new AppError('Email já existe', 409);
    }
  }

  return userRepository.updateUser(id, data);
}

export async function deleteUser(id: string): Promise<void> {
  const user = await userRepository.findUserById(id);

  if (!user) {
    throw new AppError('Usuário não encontrado', 404);
  }

  await userRepository.deleteUser(id);
}
