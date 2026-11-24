import { Test, type TestingModule } from '@nestjs/testing';
import { expect, jest } from '@jest/globals';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes';
import { EmailService } from '../../../notifications/email.service';
import { UsersRepository } from '../infrastructure/users.repository';
import {
  RegisterEmailResendingCommand,
  RegisterEmailResendingUseCase,
} from '../application/use-cases/public/register-email-resending.use-case';
import { User } from '../domain/entities/user.entity';
import { UserAccountState } from '../domain/entities/user_account_state.entity';

describe('RegisterEmailResendingUseCase', () => {
  let registerEmailResendingUseCase: RegisterEmailResendingUseCase;
  let usersRepository: UsersRepository;
  let emailService: EmailService;

  const now = new Date('2026-01-01T12:00:00Z');

  const createUser = (isConfirmed = false): User => {
    const user = new User();

    user.id = 'user-1';
    user.login = 'testuser';
    user.email = 'test@example.com';
    user.passwordHash = 'test-password-hash';

    const state = new UserAccountState();

    state.id = 'account-state-1';
    state.userId = user.id;
    state.user = user;

    state.isConfirmed = isConfirmed;
    state.confirmationCode = 'old-confirmation-code';
    state.emailConfirmationExpiresAt = new Date('2026-01-01T11:00:00Z');
    state.recoveryCode = null;
    state.passwordRecoveryExpiresAt = null;

    user.userAccountState = state;

    return user;
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RegisterEmailResendingUseCase,
        {
          provide: UsersRepository,
          useValue: {
            findByEmailWithAccountState: jest.fn(),
            save: jest.fn(),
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

    registerEmailResendingUseCase = module.get<RegisterEmailResendingUseCase>(
      RegisterEmailResendingUseCase,
    );

    usersRepository = module.get(UsersRepository);
    emailService = module.get(EmailService);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should save a new confirmation code and email it to the user', async () => {
    jest.useFakeTimers({ now });

    const user = createUser();
    const oldConfirmationCode = user.userAccountState.confirmationCode;

    const command = new RegisterEmailResendingCommand(user.email);

    const findUserSpy = jest
      .spyOn(usersRepository, 'findByEmailWithAccountState')
      .mockResolvedValue(user);

    const saveSpy = jest
      .spyOn(usersRepository, 'save')
      .mockResolvedValue(undefined);

    const sendEmailSpy = jest
      .spyOn(emailService, 'sendRegistrationConfirmationEmail')
      .mockResolvedValue(undefined);

    await registerEmailResendingUseCase.execute(command);

    const newConfirmationCode = user.userAccountState.confirmationCode;

    expect(findUserSpy).toHaveBeenCalledWith(user.email);

    expect(newConfirmationCode).toEqual(expect.any(String));
    expect(newConfirmationCode).not.toBe(oldConfirmationCode);

    expect(user.userAccountState.emailConfirmationExpiresAt).toEqual(
      new Date('2026-01-01T13:00:00Z'),
    );

    expect(saveSpy).toHaveBeenCalledTimes(1);
    expect(saveSpy).toHaveBeenCalledWith(user);

    expect(sendEmailSpy).toHaveBeenCalledTimes(1);
    expect(sendEmailSpy).toHaveBeenCalledWith(user.email, newConfirmationCode);
  });

  it('should reject resending when the user is missing', async () => {
    const email = 'unknown@example.com';
    const command = new RegisterEmailResendingCommand(email);

    const findUserSpy = jest
      .spyOn(usersRepository, 'findByEmailWithAccountState')
      .mockResolvedValue(null);

    const saveSpy = jest.spyOn(usersRepository, 'save');

    const sendEmailSpy = jest.spyOn(
      emailService,
      'sendRegistrationConfirmationEmail',
    );

    await expect(
      registerEmailResendingUseCase.execute(command),
    ).rejects.toMatchObject({
      code: DomainExceptionCode.BadRequest,
      message: 'User not found',
      extensions: [{ key: 'email' }],
    });

    expect(findUserSpy).toHaveBeenCalledWith(email);
    expect(saveSpy).not.toHaveBeenCalled();
    expect(sendEmailSpy).not.toHaveBeenCalled();
  });

  it('should reject resending when the email is already confirmed', async () => {
    const user = createUser(true);
    const oldConfirmationCode = user.userAccountState.confirmationCode;
    const oldExpirationDate = user.userAccountState.emailConfirmationExpiresAt;

    const command = new RegisterEmailResendingCommand(user.email);

    jest
      .spyOn(usersRepository, 'findByEmailWithAccountState')
      .mockResolvedValue(user);

    const saveSpy = jest.spyOn(usersRepository, 'save');

    const sendEmailSpy = jest.spyOn(
      emailService,
      'sendRegistrationConfirmationEmail',
    );

    await expect(
      registerEmailResendingUseCase.execute(command),
    ).rejects.toMatchObject({
      code: DomainExceptionCode.BadRequest,
      message: 'Email already confirmed',
      extensions: [{ key: 'email' }],
    });

    // После ошибки состояние не должно измениться.
    expect(user.userAccountState.confirmationCode).toBe(oldConfirmationCode);
    expect(user.userAccountState.emailConfirmationExpiresAt).toBe(
      oldExpirationDate,
    );

    expect(saveSpy).not.toHaveBeenCalled();
    expect(sendEmailSpy).not.toHaveBeenCalled();
  });
});
