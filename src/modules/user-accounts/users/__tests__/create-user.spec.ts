import { Test, type TestingModule } from '@nestjs/testing';
import { expect, jest } from '@jest/globals';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes';
import {
  CreateUserCommand,
  CreateUserUseCase,
} from '../application/use-cases/admin/create-user.use-case';
import { PasswordService } from '../application/services/password.service';
import { UsersRepository } from '../infrastructure/users.repository';
import { User } from '../domain/entities/user.entity';

describe('CreateUserUseCase', () => {
  let createUserUseCase: CreateUserUseCase;
  let usersRepository: UsersRepository;
  let passwordService: PasswordService;

  const dto = {
    login: 'testuser',
    email: 'test@example.com',
    password: 'password123',
  };

  const passwordHash = 'test-password-hash';
  const userId = 'user-1';

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CreateUserUseCase,
        {
          provide: UsersRepository,
          useValue: {
            findByEmailIncludingDeleted: jest.fn(),
            findByLoginIncludingDeleted: jest.fn(),
            createUser: jest.fn(),
          },
        },
        {
          provide: PasswordService,
          useValue: {
            generateHash: jest.fn(),
          },
        },
      ],
    }).compile();

    createUserUseCase = module.get(CreateUserUseCase);
    usersRepository = module.get(UsersRepository);
    passwordService = module.get(PasswordService);
  });

  it('should create a user with a hashed password and confirmed email', async () => {
    const command = new CreateUserCommand(dto);

    const findByEmailSpy = jest
      .spyOn(usersRepository, 'findByEmailIncludingDeleted')
      .mockResolvedValue(null);

    const findByLoginSpy = jest
      .spyOn(usersRepository, 'findByLoginIncludingDeleted')
      .mockResolvedValue(null);

    const generateHashSpy = jest
      .spyOn(passwordService, 'generateHash')
      .mockResolvedValue(passwordHash);

    const createUserSpy = jest
      .spyOn(usersRepository, 'createUser')
      .mockResolvedValue(userId);

    const result = await createUserUseCase.execute(command);

    expect(findByEmailSpy).toHaveBeenCalledWith(dto.email);
    expect(findByLoginSpy).toHaveBeenCalledWith(dto.login);
    expect(generateHashSpy).toHaveBeenCalledWith(dto.password);

    expect(createUserSpy).toHaveBeenCalledTimes(1);

    const createdUser = createUserSpy.mock.calls[0][0];

    expect(createdUser).toBeInstanceOf(User);
    expect(createdUser.login).toBe(dto.login);
    expect(createdUser.email).toBe(dto.email);
    expect(createdUser.passwordHash).toBe(passwordHash);
    expect(createdUser.userAccountState.isConfirmed).toBe(true);

    expect(result).toBe(userId);
  });

  it('should reject creation when the email is already taken', async () => {
    const command = new CreateUserCommand(dto);
    const existingUser = new User();

    const findByEmailSpy = jest
      .spyOn(usersRepository, 'findByEmailIncludingDeleted')
      .mockResolvedValue(existingUser);

    const findByLoginSpy = jest.spyOn(
      usersRepository,
      'findByLoginIncludingDeleted',
    );

    const generateHashSpy = jest.spyOn(passwordService, 'generateHash');

    const createUserSpy = jest.spyOn(usersRepository, 'createUser');

    await expect(createUserUseCase.execute(command)).rejects.toMatchObject({
      code: DomainExceptionCode.BadRequest,
      extensions: [{ key: 'email' }],
    });

    expect(findByEmailSpy).toHaveBeenCalledWith(dto.email);

    // После найденного email дальнейшие действия не выполняются.
    expect(findByLoginSpy).not.toHaveBeenCalled();
    expect(generateHashSpy).not.toHaveBeenCalled();
    expect(createUserSpy).not.toHaveBeenCalled();
  });

  it('should reject creation when the login is already taken', async () => {
    const command = new CreateUserCommand(dto);
    const existingUser = new User();

    const findByEmailSpy = jest
      .spyOn(usersRepository, 'findByEmailIncludingDeleted')
      .mockResolvedValue(null);

    const findByLoginSpy = jest
      .spyOn(usersRepository, 'findByLoginIncludingDeleted')
      .mockResolvedValue(existingUser);

    const generateHashSpy = jest.spyOn(passwordService, 'generateHash');

    const createUserSpy = jest.spyOn(usersRepository, 'createUser');

    await expect(createUserUseCase.execute(command)).rejects.toMatchObject({
      code: DomainExceptionCode.BadRequest,
      extensions: [{ key: 'login' }],
    });

    expect(findByEmailSpy).toHaveBeenCalledWith(dto.email);
    expect(findByLoginSpy).toHaveBeenCalledWith(dto.login);

    expect(generateHashSpy).not.toHaveBeenCalled();
    expect(createUserSpy).not.toHaveBeenCalled();
  });
});
