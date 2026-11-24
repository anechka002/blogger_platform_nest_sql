import { Test, type TestingModule } from '@nestjs/testing';
import { expect, jest } from '@jest/globals';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes';
import {
  ConfirmCodeCommand,
  ConfirmCodeUseCase,
} from '../application/use-cases/public/confirm-code.use-case';
import { UsersRepository } from '../infrastructure/users.repository';
import { User } from '../domain/entities/user.entity';
import { UserAccountState } from '../domain/entities/user_account_state.entity';

describe('ConfirmCodeUseCase', () => {
  let confirmCodeUseCase: ConfirmCodeUseCase;
  let usersRepository: UsersRepository;

  const code = 'confirmation-code-1';
  const oneHour = 60 * 60 * 1000;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ConfirmCodeUseCase,
        {
          provide: UsersRepository,
          useValue: {
            findByConfirmationCode: jest.fn(),
            save: jest.fn(),
          },
        },
      ],
    }).compile();

    confirmCodeUseCase = module.get(ConfirmCodeUseCase);
    usersRepository = module.get(UsersRepository);
  });

  function createUserWithConfirmationState({
    isConfirmed = false,
    confirmationCode = code,
    expirationDate = new Date(Date.now() + oneHour),
  }: {
    isConfirmed?: boolean;
    confirmationCode?: string | null;
    expirationDate?: Date | null;
  } = {}): User {
    const user = new User();
    const state = new UserAccountState();

    state.isConfirmed = isConfirmed;
    state.confirmationCode = confirmationCode;
    state.emailConfirmationExpiresAt = expirationDate;

    state.user = user;
    user.userAccountState = state;

    return user;
  }

  it('should confirm email when the code is valid', async () => {
    const command = new ConfirmCodeCommand(code);
    const user = createUserWithConfirmationState();

    const findConfirmationSpy = jest
      .spyOn(usersRepository, 'findByConfirmationCode')
      .mockResolvedValue(user);

    const saveSpy = jest
      .spyOn(usersRepository, 'save')
      .mockResolvedValue(undefined);

    await confirmCodeUseCase.execute(command);

    expect(findConfirmationSpy).toHaveBeenCalledWith(code);
    expect(saveSpy).toHaveBeenCalledTimes(1);
    expect(saveSpy).toHaveBeenCalledWith(user);

    expect(user.userAccountState.isConfirmed).toBe(true);
    expect(user.userAccountState.confirmationCode).toBeNull();
    expect(user.userAccountState.emailConfirmationExpiresAt).toBeNull();
  });

  it('should reject an unknown confirmation code', async () => {
    const command = new ConfirmCodeCommand(code);

    jest
      .spyOn(usersRepository, 'findByConfirmationCode')
      .mockResolvedValue(null);

    const saveSpy = jest.spyOn(usersRepository, 'save');

    await expect(confirmCodeUseCase.execute(command)).rejects.toMatchObject({
      code: DomainExceptionCode.BadRequest,
      message: 'Confirmation code is incorrect',
      extensions: [{ key: 'code' }],
    });

    expect(saveSpy).not.toHaveBeenCalled();
  });

  it('should reject confirmation when the email is already confirmed', async () => {
    const command = new ConfirmCodeCommand(code);

    const user = createUserWithConfirmationState({
      isConfirmed: true,
    });

    jest
      .spyOn(usersRepository, 'findByConfirmationCode')
      .mockResolvedValue(user);

    const saveSpy = jest.spyOn(usersRepository, 'save');

    await expect(confirmCodeUseCase.execute(command)).rejects.toMatchObject({
      code: DomainExceptionCode.BadRequest,
      message: 'Email is already confirmed',
      extensions: [{ key: 'code' }],
    });

    expect(saveSpy).not.toHaveBeenCalled();
  });

  it('should reject confirmation when the code has expired', async () => {
    const command = new ConfirmCodeCommand(code);

    const user = createUserWithConfirmationState({
      expirationDate: new Date(0),
    });

    jest
      .spyOn(usersRepository, 'findByConfirmationCode')
      .mockResolvedValue(user);

    const saveSpy = jest.spyOn(usersRepository, 'save');

    await expect(confirmCodeUseCase.execute(command)).rejects.toMatchObject({
      code: DomainExceptionCode.BadRequest,
      message: 'Confirmation code has expired',
      extensions: [{ key: 'code' }],
    });

    expect(saveSpy).not.toHaveBeenCalled();
  });

  it('should reject confirmation when the expiration date is missing', async () => {
    const command = new ConfirmCodeCommand(code);

    const user = createUserWithConfirmationState({
      expirationDate: null,
    });

    jest
      .spyOn(usersRepository, 'findByConfirmationCode')
      .mockResolvedValue(user);

    const saveSpy = jest.spyOn(usersRepository, 'save');

    await expect(confirmCodeUseCase.execute(command)).rejects.toMatchObject({
      code: DomainExceptionCode.BadRequest,
      message: 'Confirmation code has expired',
      extensions: [{ key: 'code' }],
    });

    expect(saveSpy).not.toHaveBeenCalled();
  });
});
