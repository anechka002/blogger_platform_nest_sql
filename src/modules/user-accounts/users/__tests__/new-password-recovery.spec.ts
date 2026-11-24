import { Test, type TestingModule } from '@nestjs/testing';
import { expect, jest } from '@jest/globals';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes';
import { PasswordService } from '../application/services/password.service';
import {
  NewPasswordRecoveryCommand,
  NewPasswordRecoveryUseCase,
} from '../application/use-cases/public/new-password-recovery.use-case';
import { UsersRepository } from '../infrastructure/users.repository';
import { User } from '../domain/entities/user.entity';
import { UserAccountState } from '../domain/entities/user_account_state.entity';

describe('NewPasswordRecoveryUseCase', () => {
  let newPasswordRecoveryUseCase: NewPasswordRecoveryUseCase;
  let usersRepository: UsersRepository;
  let passwordService: PasswordService;

  const dto = {
    newPassword: 'new-password-123',
    recoveryCode: 'recovery-code-1',
  };

  const newPasswordHash = 'new-password-hash';
  const oneHour = 60 * 60 * 1000;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NewPasswordRecoveryUseCase,
        {
          provide: UsersRepository,
          useValue: {
            findByRecoveryCode: jest.fn(),
            save: jest.fn(),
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

    newPasswordRecoveryUseCase = module.get(NewPasswordRecoveryUseCase);

    usersRepository = module.get(UsersRepository);
    passwordService = module.get(PasswordService);
  });

  function createUserWithRecoveryState({
    recoveryCode = dto.recoveryCode,
    expirationDate = new Date(Date.now() + oneHour),
  }: {
    recoveryCode?: string | null;
    expirationDate?: Date | null;
  } = {}): User {
    const user = new User();
    const state = new UserAccountState();

    user.id = 'user-1';
    user.login = 'testuser';
    user.email = 'test@example.com';
    user.passwordHash = 'old-password-hash';

    state.isConfirmed = true;
    state.recoveryCode = recoveryCode;
    state.passwordRecoveryExpiresAt = expirationDate;

    state.user = user;
    user.userAccountState = state;

    return user;
  }

  it('should update the password when the recovery code is valid', async () => {
    const command = new NewPasswordRecoveryCommand(dto);
    const user = createUserWithRecoveryState();

    const findByRecoveryCodeSpy = jest
      .spyOn(usersRepository, 'findByRecoveryCode')
      .mockResolvedValue(user);

    const generateHashSpy = jest
      .spyOn(passwordService, 'generateHash')
      .mockResolvedValue(newPasswordHash);

    const saveSpy = jest
      .spyOn(usersRepository, 'save')
      .mockResolvedValue(undefined);

    await newPasswordRecoveryUseCase.execute(command);

    expect(findByRecoveryCodeSpy).toHaveBeenCalledWith(dto.recoveryCode);

    expect(generateHashSpy).toHaveBeenCalledWith(dto.newPassword);

    expect(user.passwordHash).toBe(newPasswordHash);
    expect(user.userAccountState.recoveryCode).toBeNull();
    expect(user.userAccountState.passwordRecoveryExpiresAt).toBeNull();

    expect(saveSpy).toHaveBeenCalledTimes(1);
    expect(saveSpy).toHaveBeenCalledWith(user);
  });

  it('should reject an unknown recovery code', async () => {
    const command = new NewPasswordRecoveryCommand(dto);

    jest.spyOn(usersRepository, 'findByRecoveryCode').mockResolvedValue(null);

    const generateHashSpy = jest.spyOn(passwordService, 'generateHash');

    const saveSpy = jest.spyOn(usersRepository, 'save');

    await expect(
      newPasswordRecoveryUseCase.execute(command),
    ).rejects.toMatchObject({
      code: DomainExceptionCode.BadRequest,
      extensions: [{ key: 'recoveryCode' }],
    });

    expect(generateHashSpy).not.toHaveBeenCalled();
    expect(saveSpy).not.toHaveBeenCalled();
  });

  it('should reject an expired recovery code', async () => {
    const command = new NewPasswordRecoveryCommand(dto);

    const user = createUserWithRecoveryState({
      expirationDate: new Date(0),
    });

    jest.spyOn(usersRepository, 'findByRecoveryCode').mockResolvedValue(user);

    const generateHashSpy = jest
      .spyOn(passwordService, 'generateHash')
      .mockResolvedValue(newPasswordHash);

    const saveSpy = jest.spyOn(usersRepository, 'save');

    await expect(
      newPasswordRecoveryUseCase.execute(command),
    ).rejects.toMatchObject({
      code: DomainExceptionCode.PasswordRecoveryCodeExpired,
      extensions: [{ key: 'recoveryCode' }],
    });

    expect(generateHashSpy).toHaveBeenCalledWith(dto.newPassword);

    expect(user.passwordHash).toBe('old-password-hash');
    expect(user.userAccountState.recoveryCode).toBe(dto.recoveryCode);

    expect(saveSpy).not.toHaveBeenCalled();
  });

  it('should reject a recovery code with no expiration date', async () => {
    const command = new NewPasswordRecoveryCommand(dto);

    const user = createUserWithRecoveryState({
      expirationDate: null,
    });

    jest.spyOn(usersRepository, 'findByRecoveryCode').mockResolvedValue(user);

    const generateHashSpy = jest
      .spyOn(passwordService, 'generateHash')
      .mockResolvedValue(newPasswordHash);

    const saveSpy = jest.spyOn(usersRepository, 'save');

    await expect(
      newPasswordRecoveryUseCase.execute(command),
    ).rejects.toMatchObject({
      code: DomainExceptionCode.PasswordRecoveryCodeExpired,
      extensions: [{ key: 'recoveryCode' }],
    });

    expect(generateHashSpy).toHaveBeenCalledWith(dto.newPassword);

    expect(user.passwordHash).toBe('old-password-hash');
    expect(saveSpy).not.toHaveBeenCalled();
  });
});
