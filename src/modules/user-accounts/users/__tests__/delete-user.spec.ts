import { Test, type TestingModule } from '@nestjs/testing';
import { expect, jest } from '@jest/globals';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes';
import {
  DeleteUserCommand,
  DeleteUserUseCase,
} from '../application/use-cases/admin/delete-user.use-case';
import { UsersRepository } from '../infrastructure/users.repository';
import { User } from '../domain/entities/user.entity';

describe('DeleteUserUseCase', () => {
  let deleteUserUseCase: DeleteUserUseCase;
  let usersRepository: UsersRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DeleteUserUseCase,
        {
          provide: UsersRepository,
          useValue: {
            findById: jest.fn(),
            save: jest.fn(),
          },
        },
      ],
    }).compile();

    deleteUserUseCase = module.get(DeleteUserUseCase);
    usersRepository = module.get(UsersRepository);
  });

  it('should mark an existing user as deleted and save it', async () => {
    const userId = 'user-1';
    const command = new DeleteUserCommand(userId);

    const user = new User();

    user.id = userId;
    user.login = 'testuser';
    user.email = 'test@example.com';
    user.passwordHash = 'test-password-hash';
    user.deletedAt = null;

    const findUserSpy = jest
      .spyOn(usersRepository, 'findById')
      .mockResolvedValue(user);

    const saveUserSpy = jest
      .spyOn(usersRepository, 'save')
      .mockResolvedValue(undefined);

    await deleteUserUseCase.execute(command);

    expect(findUserSpy).toHaveBeenCalledWith(userId);

    expect(user.deletedAt).toBeInstanceOf(Date);

    expect(saveUserSpy).toHaveBeenCalledTimes(1);
    expect(saveUserSpy).toHaveBeenCalledWith(user);
  });

  it('should throw NotFound and not save if the user does not exist', async () => {
    const userId = 'user-1';
    const command = new DeleteUserCommand(userId);

    const findUserSpy = jest
      .spyOn(usersRepository, 'findById')
      .mockResolvedValue(null);

    const saveUserSpy = jest.spyOn(usersRepository, 'save');

    await expect(deleteUserUseCase.execute(command)).rejects.toMatchObject({
      code: DomainExceptionCode.NotFound,
    });

    expect(findUserSpy).toHaveBeenCalledWith(userId);
    expect(saveUserSpy).not.toHaveBeenCalled();
  });
});
