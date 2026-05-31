import { User } from '../../src/types/user.types';

export const mockUser: User = {
  id: '550e8400-e29b-41d4-a716-446655440001',
  name: 'Test User',
  email: 'testuser@example.com',
  createdAt: new Date('2024-01-01T00:00:00.000Z'),
  updatedAt: new Date('2024-01-01T00:00:00.000Z'),
};

export const mockUserTwo: User = {
  id: '550e8400-e29b-41d4-a716-446655440002',
  name: 'Second User',
  email: 'seconduser@example.com',
  createdAt: new Date('2024-01-02T00:00:00.000Z'),
  updatedAt: new Date('2024-01-02T00:00:00.000Z'),
};
