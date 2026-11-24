import { Test, type TestingModule } from '@nestjs/testing';
import { expect, jest } from '@jest/globals';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes';
import { EmailService } from '../../../notifications/email.service';
import { PasswordService } from '../application/services/password.service';
import { UsersRepository } from '../infrastructure/users.repository';
import {
  RegisterUserCommand,
  RegisterUserUseCase,
} from '../application/use-cases/public/register-user.use-case';
import { User } from '../domain/entities/user.entity';

describe('RegisterUserUseCase', () => {
  let registerUserUseCase: RegisterUserUseCase;
  let usersRepository: UsersRepository;
  let passwordService: PasswordService;
  let emailService: EmailService;

  const dto = {
    login: 'testuser',
    email: 'test@example.com',
    password: 'password123',
  };

  const passwordHash = 'test-password-hash';
  const now = new Date('2026-01-01T12:00:00Z');

  const createExistingUser = (): User => {
    return User.createUser({
      login: dto.login,
      email: dto.email,
      passwordHash,
    });
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RegisterUserUseCase,
        {
          provide: UsersRepository,
          useValue: {
            findByEmail: jest.fn(),
            findByLogin: jest.fn(),
            save: jest.fn(),
          },
        },
        {
          provide: PasswordService,
          useValue: {
            generateHash: jest.fn(),
          },
        },
        {
          provide: EmailService,
          useValue: {
            sendRegistrationConfirmationEmail: jest.fn(),
          },
        },
      ],
    }).compile();

    registerUserUseCase = module.get<RegisterUserUseCase>(RegisterUserUseCase);

    usersRepository = module.get(UsersRepository);
    passwordService = module.get(PasswordService);
    emailService = module.get(EmailService);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should register a user and request a confirmation email', async () => {
    jest.useFakeTimers({ now });

    const command = new RegisterUserCommand(dto);

    const findByEmailSpy = jest
      .spyOn(usersRepository, 'findByEmail')
      .mockResolvedValue(null);

    const findByLoginSpy = jest
      .spyOn(usersRepository, 'findByLogin')
      .mockResolvedValue(null);

    const generateHashSpy = jest
      .spyOn(passwordService, 'generateHash')
      .mockResolvedValue(passwordHash);

    const saveSpy = jest
      .spyOn(usersRepository, 'save')
      .mockResolvedValue(undefined);

    const sendEmailSpy = jest
      .spyOn(emailService, 'sendRegistrationConfirmationEmail')
      .mockResolvedValue(undefined);

    await registerUserUseCase.execute(command);

    expect(findByEmailSpy).toHaveBeenCalledWith(dto.email);
    expect(findByLoginSpy).toHaveBeenCalledWith(dto.login);
    expect(generateHashSpy).toHaveBeenCalledWith(dto.password);

    expect(saveSpy).toHaveBeenCalledTimes(1);

    // Агрегат User, который use case передал в репозиторий.
    const savedUser = saveSpy.mock.calls[0][0];

    expect(savedUser).toBeInstanceOf(User);
    expect(savedUser.login).toBe(dto.login);
    expect(savedUser.email).toBe(dto.email);
    expect(savedUser.passwordHash).toBe(passwordHash);

    // При самостоятельной регистрации email ещё не подтверждён.
    expect(savedUser.userAccountState.isConfirmed).toBe(false);

    expect(savedUser.userAccountState.confirmationCode).toEqual(
      expect.any(String),
    );

    expect(savedUser.userAccountState.emailConfirmationExpiresAt).toEqual(
      new Date('2026-01-01T13:00:00Z'),
    );

    // Проверяем двустороннюю связь агрегата.
    expect(savedUser.userAccountState.user).toBe(savedUser);

    expect(sendEmailSpy).toHaveBeenCalledTimes(1);
    expect(sendEmailSpy).toHaveBeenCalledWith(
      dto.email,
      savedUser.userAccountState.confirmationCode,
    );
  });

  it('should reject registration when the email is already taken', async () => {
    const command = new RegisterUserCommand(dto);
    const existingUser = createExistingUser();

    const findByEmailSpy = jest
      .spyOn(usersRepository, 'findByEmail')
      .mockResolvedValue(existingUser);

    const findByLoginSpy = jest.spyOn(usersRepository, 'findByLogin');

    const generateHashSpy = jest.spyOn(passwordService, 'generateHash');

    const saveSpy = jest.spyOn(usersRepository, 'save');

    const sendEmailSpy = jest.spyOn(
      emailService,
      'sendRegistrationConfirmationEmail',
    );

    await expect(registerUserUseCase.execute(command)).rejects.toMatchObject({
      code: DomainExceptionCode.BadRequest,
      extensions: [{ key: 'email' }],
    });

    expect(findByEmailSpy).toHaveBeenCalledWith(dto.email);
    expect(findByLoginSpy).not.toHaveBeenCalled();
    expect(generateHashSpy).not.toHaveBeenCalled();
    expect(saveSpy).not.toHaveBeenCalled();
    expect(sendEmailSpy).not.toHaveBeenCalled();
  });

  it('should reject registration when the login is already taken', async () => {
    const command = new RegisterUserCommand(dto);
    const existingUser = createExistingUser();

    const findByEmailSpy = jest
      .spyOn(usersRepository, 'findByEmail')
      .mockResolvedValue(null);

    const findByLoginSpy = jest
      .spyOn(usersRepository, 'findByLogin')
      .mockResolvedValue(existingUser);

    const generateHashSpy = jest.spyOn(passwordService, 'generateHash');

    const saveSpy = jest.spyOn(usersRepository, 'save');

    const sendEmailSpy = jest.spyOn(
      emailService,
      'sendRegistrationConfirmationEmail',
    );

    await expect(registerUserUseCase.execute(command)).rejects.toMatchObject({
      code: DomainExceptionCode.BadRequest,
      extensions: [{ key: 'login' }],
    });

    expect(findByEmailSpy).toHaveBeenCalledWith(dto.email);
    expect(findByLoginSpy).toHaveBeenCalledWith(dto.login);

    expect(generateHashSpy).not.toHaveBeenCalled();
    expect(saveSpy).not.toHaveBeenCalled();
    expect(sendEmailSpy).not.toHaveBeenCalled();
  });
});
