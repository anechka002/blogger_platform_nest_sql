import { Test, type TestingModule } from '@nestjs/testing';
import { expect, jest } from '@jest/globals';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes';
import { EmailService } from '../../../notifications/email.service';
import { UsersRepository } from '../infrastructure/users.repository';
import {
  PasswordRecoveryCommand,
  PasswordRecoveryUseCase,
} from '../application/use-cases/public/password-recovery.use-case';
import { User } from '../domain/entities/user.entity';
import { UserAccountState } from '../domain/entities/user_account_state.entity';

describe('PasswordRecoveryUseCase', () => {
  let passwordRecoveryUseCase: PasswordRecoveryUseCase;
  let usersRepository: UsersRepository;
  let emailService: EmailService;

  const now = new Date('2026-01-01T12:00:00Z');

  const createUser = (isConfirmed = true): User => {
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
    state.confirmationCode = null;
    state.emailConfirmationExpiresAt = null;
    state.recoveryCode = null;
    state.passwordRecoveryExpiresAt = null;

    user.userAccountState = state;

    return user;
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PasswordRecoveryUseCase,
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
            sendPasswordRecoveryEmail: jest.fn(),
          },
        },
      ],
    }).compile();

    passwordRecoveryUseCase = module.get(PasswordRecoveryUseCase);
    usersRepository = module.get(UsersRepository);
    emailService = module.get(EmailService);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should save a recovery code and email it to the confirmed user', async () => {
    jest.useFakeTimers({ now });

    const user = createUser();
    const command = new PasswordRecoveryCommand(user.email);

    const findUserSpy = jest
      .spyOn(usersRepository, 'findByEmailWithAccountState')
      .mockResolvedValue(user);

    const saveSpy = jest
      .spyOn(usersRepository, 'save')
      .mockResolvedValue(undefined);

    const sendEmailSpy = jest
      .spyOn(emailService, 'sendPasswordRecoveryEmail')
      .mockResolvedValue(undefined);

    await passwordRecoveryUseCase.execute(command);

    expect(findUserSpy).toHaveBeenCalledWith(user.email);

    expect(user.userAccountState.recoveryCode).toEqual(expect.any(String));
    expect(user.userAccountState.passwordRecoveryExpiresAt).toEqual(
      new Date('2026-01-01T13:00:00Z'),
    );

    expect(saveSpy).toHaveBeenCalledTimes(1);
    expect(saveSpy).toHaveBeenCalledWith(user);

    expect(sendEmailSpy).toHaveBeenCalledTimes(1);
    expect(sendEmailSpy).toHaveBeenCalledWith(
      user.email,
      user.userAccountState.recoveryCode,
    );
  });

  it('should do nothing when no user is found for the email', async () => {
    const email = 'unknown@example.com';
    const command = new PasswordRecoveryCommand(email);

    const findUserSpy = jest
      .spyOn(usersRepository, 'findByEmailWithAccountState')
      .mockResolvedValue(null);

    const saveSpy = jest.spyOn(usersRepository, 'save');
    const sendEmailSpy = jest.spyOn(emailService, 'sendPasswordRecoveryEmail');

    await expect(
      passwordRecoveryUseCase.execute(command),
    ).resolves.toBeUndefined();

    expect(findUserSpy).toHaveBeenCalledWith(email);
    expect(saveSpy).not.toHaveBeenCalled();
    expect(sendEmailSpy).not.toHaveBeenCalled();
  });

  it('should reject password recovery when the email is not confirmed', async () => {
    const user = createUser(false);
    const command = new PasswordRecoveryCommand(user.email);

    jest
      .spyOn(usersRepository, 'findByEmailWithAccountState')
      .mockResolvedValue(user);

    const saveSpy = jest.spyOn(usersRepository, 'save');
    const sendEmailSpy = jest.spyOn(emailService, 'sendPasswordRecoveryEmail');

    await expect(
      passwordRecoveryUseCase.execute(command),
    ).rejects.toMatchObject({
      code: DomainExceptionCode.EmailNotConfirmed,
      extensions: [{ key: 'email' }],
    });

    expect(user.userAccountState.recoveryCode).toBeNull();
    expect(user.userAccountState.passwordRecoveryExpiresAt).toBeNull();

    expect(saveSpy).not.toHaveBeenCalled();
    expect(sendEmailSpy).not.toHaveBeenCalled();
  });
});
