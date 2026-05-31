import { AppError } from '../../src/errors/app-error';
import * as userRepository from '../../src/repositories/user.repository';
import * as userService from '../../src/services/user.service';
import { mockUser, mockUserTwo } from '../fixtures/user.fixture';

jest.mock('../../src/repositories/user.repository');

const userRepositoryMock = userRepository as jest.Mocked<typeof userRepository>;

describe('UserService', () => {
  describe('listUsers', () => {
    it('retorna lista de usuários', async () => {
      userRepositoryMock.findAllUsers.mockResolvedValue([
        mockUser,
        mockUserTwo,
      ]);

      const result = await userService.listUsers();

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual(mockUser);
    });

    it('retorna array vazio se não tiver ninguém', async () => {
      userRepositoryMock.findAllUsers.mockResolvedValue([]);

      const result = await userService.listUsers();

      expect(result).toEqual([]);
    });
  });

  describe('getUserById', () => {
    it('deve retornar o usuário quando encontrado', async () => {
      userRepositoryMock.findUserById.mockResolvedValue(mockUser);

      const result = await userService.getUserById(mockUser.id);

      expect(result).toEqual(mockUser);
    });

    it('deve lançar AppError 404 quando usuário não existe', async () => {
      userRepositoryMock.findUserById.mockResolvedValue(null);

      await expect(userService.getUserById('nonexistent-id')).rejects.toThrow(
        new AppError('Usuário não encontrado', 404),
      );
    });
  });

  describe('createUser', () => {
    it('cria usuário normalmente', async () => {
      userRepositoryMock.findUserByEmail.mockResolvedValue(null);
      userRepositoryMock.createUser.mockResolvedValue(mockUser);

      const result = await userService.createUser({
        name: mockUser.name,
        email: mockUser.email,
      });

      expect(result).toEqual(mockUser);
      expect(userRepositoryMock.createUser).toHaveBeenCalledWith({
        name: mockUser.name,
        email: mockUser.email,
      });
    });

    it('deve lançar AppError 409 quando email já existe', async () => {
      userRepositoryMock.findUserByEmail.mockResolvedValue(mockUser);

      await expect(
        userService.createUser({ name: 'Other User', email: mockUser.email }),
      ).rejects.toThrow(new AppError('Email já existe', 409));

      expect(userRepositoryMock.createUser).not.toHaveBeenCalled();
    });
  });

  describe('updateUser', () => {
    it('deve atualizar usuário com sucesso quando email muda', async () => {
      const updatedUser = { ...mockUser, name: 'Updated Name' };
      userRepositoryMock.findUserById.mockResolvedValue(mockUser);
      userRepositoryMock.findUserByEmail.mockResolvedValue(null);
      userRepositoryMock.updateUser.mockResolvedValue(updatedUser);

      const result = await userService.updateUser(mockUser.id, {
        name: 'Updated Name',
        email: 'newemail@example.com',
      });

      expect(result.name).toBe('Updated Name');
    });

    it.each([
      { desc: 'quando email não muda', data: { name: 'Updated Name', email: mockUser.email } },
      { desc: 'quando apenas nome é enviado', data: { name: 'Updated Name' } },
    ])('deve pular verificação de email $desc', async ({ data }) => {
      const updatedUser = { ...mockUser, name: 'Updated Name' };
      userRepositoryMock.findUserById.mockResolvedValue(mockUser);
      userRepositoryMock.updateUser.mockResolvedValue(updatedUser);

      await userService.updateUser(mockUser.id, data);

      expect(userRepositoryMock.findUserByEmail).not.toHaveBeenCalled();
    });

    it('deve lançar AppError 404 quando usuário não existe', async () => {
      userRepositoryMock.findUserById.mockResolvedValue(null);

      await expect(
        userService.updateUser('nonexistent-id', {
          name: 'Nome',
          email: 'email@example.com',
        }),
      ).rejects.toThrow(new AppError('Usuário não encontrado', 404));
    });

    it('deve lançar AppError 409 quando novo email já está em uso', async () => {
      userRepositoryMock.findUserById.mockResolvedValue(mockUser);
      userRepositoryMock.findUserByEmail.mockResolvedValue(mockUserTwo);

      await expect(
        userService.updateUser(mockUser.id, {
          name: 'Name',
          email: mockUserTwo.email,
        }),
      ).rejects.toThrow(new AppError('Email já existe', 409));
    });
  });

  describe('deleteUser', () => {
    it('deleta o usuário quando existe', async () => {
      userRepositoryMock.findUserById.mockResolvedValue(mockUser);
      userRepositoryMock.deleteUser.mockResolvedValue(undefined);

      await expect(
        userService.deleteUser(mockUser.id),
      ).resolves.toBeUndefined();
      expect(userRepositoryMock.deleteUser).toHaveBeenCalledWith(mockUser.id);
    });

    it('deve lançar AppError 404 quando usuário não existe', async () => {
      userRepositoryMock.findUserById.mockResolvedValue(null);

      await expect(userService.deleteUser('nonexistent-id')).rejects.toThrow(
        new AppError('Usuário não encontrado', 404),
      );

      expect(userRepositoryMock.deleteUser).not.toHaveBeenCalled();
    });
  });
});
