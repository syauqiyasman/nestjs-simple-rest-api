import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let usersService: jest.Mocked<UsersService>;
  let jwtService: jest.Mocked<JwtService>;

  beforeEach(() => {
    usersService = {
      create: jest.fn(),
      findByEmail: jest.fn(),
      findById: jest.fn(),
    } as any;
    jwtService = { sign: jest.fn().mockReturnValue('mock-token') } as any;
    service = new AuthService(usersService, jwtService);
  });

  it('registers a new user and returns token', async () => {
    usersService.findByEmail.mockResolvedValue(null);
    usersService.create.mockResolvedValue({ id: 1, name: 'User', email: 'user@mail.com' } as any);

    const result = await service.register({ name: 'User', email: 'user@mail.com', password: 'secret123' });

    expect(result.accessToken).toBe('mock-token');
    expect(usersService.create).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'user@mail.com', password: expect.any(String) }),
    );
  });

  it('throws conflict when email exists', async () => {
    usersService.findByEmail.mockResolvedValue({ id: 1 } as any);
    await expect(service.register({ name: 'User', email: 'user@mail.com', password: 'secret123' })).rejects.toBeInstanceOf(ConflictException);
  });

  it('logs in valid user', async () => {
    const hash = await bcrypt.hash('secret123', 10);
    usersService.findByEmail.mockResolvedValue({ id: 1, name: 'User', email: 'user@mail.com', password: hash } as any);

    const result = await service.login({ email: 'user@mail.com', password: 'secret123' });

    expect(result.accessToken).toBe('mock-token');
  });

  it('rejects invalid password', async () => {
    const hash = await bcrypt.hash('secret123', 10);
    usersService.findByEmail.mockResolvedValue({ id: 1, name: 'User', email: 'user@mail.com', password: hash } as any);

    await expect(service.login({ email: 'user@mail.com', password: 'wrongpass' })).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
