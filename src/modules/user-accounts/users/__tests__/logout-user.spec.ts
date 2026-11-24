import { Test, type TestingModule } from '@nestjs/testing';
import { expect, jest } from '@jest/globals';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes';
import { SessionRepository } from '../infrastructure/session.repository';
import { Session } from '../domain/entities/session.entity';
import {
  LogoutUserCommand,
  LogoutUserUseCase,
} from '../application/use-cases/public/logout-user.use-case';

describe('LogoutUserUseCase', () => {
  let logoutUserUseCase: LogoutUserUseCase;
  let sessionRepository: SessionRepository;

  const userId = 'user-1';
  const deviceId = 'device-1';
  const oldIat = 1_700_000_000;
  const oldExp = oldIat + 120;

  const createSession = (sessionUserId: string = userId): Session => {
    return Session.createUserSession({
      userId: sessionUserId,
      deviceId,
      deviceName: 'Test device',
      ipAddress: '127.0.0.1',
      issuedAt: new Date(oldIat * 1000),
      expirationDate: new Date(oldExp * 1000),
    });
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LogoutUserUseCase,
        {
          provide: SessionRepository,
          useValue: {
            findActiveByDeviceId: jest.fn(),
            deleteSession: jest.fn(),
          },
        },
      ],
    }).compile();

    logoutUserUseCase = module.get<LogoutUserUseCase>(LogoutUserUseCase);

    sessionRepository = module.get<SessionRepository>(SessionRepository);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should delete the current session when the user and iat match', async () => {
    const command = new LogoutUserCommand({
      userId,
      deviceId,
      oldIat,
    });

    const session = createSession();

    const findSessionSpy = jest
      .spyOn(sessionRepository, 'findActiveByDeviceId')
      .mockResolvedValue(session);

    const deleteSessionSpy = jest
      .spyOn(sessionRepository, 'deleteSession')
      .mockResolvedValue(undefined);

    await logoutUserUseCase.execute(command);

    expect(findSessionSpy).toHaveBeenCalledTimes(1);
    expect(findSessionSpy).toHaveBeenCalledWith(deviceId);

    expect(deleteSessionSpy).toHaveBeenCalledTimes(1);

    // В репозиторий передаётся найденная сущность Session.
    expect(deleteSessionSpy).toHaveBeenCalledWith(session);
  });

  it('should throw Unauthorized when no active session exists', async () => {
    const command = new LogoutUserCommand({
      userId,
      deviceId,
      oldIat,
    });

    const findSessionSpy = jest
      .spyOn(sessionRepository, 'findActiveByDeviceId')
      .mockResolvedValue(null);

    const deleteSessionSpy = jest.spyOn(sessionRepository, 'deleteSession');

    await expect(logoutUserUseCase.execute(command)).rejects.toMatchObject({
      code: DomainExceptionCode.Unauthorized,
    });

    expect(findSessionSpy).toHaveBeenCalledWith(deviceId);
    expect(deleteSessionSpy).not.toHaveBeenCalled();
  });

  it('should throw Unauthorized when the session belongs to another user', async () => {
    const command = new LogoutUserCommand({
      userId,
      deviceId,
      oldIat,
    });

    const session = createSession('user-2');

    const findSessionSpy = jest
      .spyOn(sessionRepository, 'findActiveByDeviceId')
      .mockResolvedValue(session);

    const deleteSessionSpy = jest.spyOn(sessionRepository, 'deleteSession');

    await expect(logoutUserUseCase.execute(command)).rejects.toMatchObject({
      code: DomainExceptionCode.Unauthorized,
    });

    expect(findSessionSpy).toHaveBeenCalledWith(deviceId);
    expect(deleteSessionSpy).not.toHaveBeenCalled();
  });

  it('should throw Unauthorized when the refresh token iat is stale', async () => {
    const command = new LogoutUserCommand({
      userId,
      deviceId,
      oldIat: oldIat - 1,
    });

    const session = createSession();

    const findSessionSpy = jest
      .spyOn(sessionRepository, 'findActiveByDeviceId')
      .mockResolvedValue(session);

    const deleteSessionSpy = jest.spyOn(sessionRepository, 'deleteSession');

    await expect(logoutUserUseCase.execute(command)).rejects.toMatchObject({
      code: DomainExceptionCode.Unauthorized,
    });

    expect(findSessionSpy).toHaveBeenCalledWith(deviceId);

    // Сессия не удаляется, потому что refresh token уже неактуален.
    expect(deleteSessionSpy).not.toHaveBeenCalled();
  });

  it('should throw when session deletion fails', async () => {
    const command = new LogoutUserCommand({
      userId,
      deviceId,
      oldIat,
    });

    const session = createSession();
    const error = new Error('Session deletion failed');

    jest
      .spyOn(sessionRepository, 'findActiveByDeviceId')
      .mockResolvedValue(session);

    const deleteSessionSpy = jest
      .spyOn(sessionRepository, 'deleteSession')
      .mockRejectedValue(error);

    await expect(logoutUserUseCase.execute(command)).rejects.toBe(error);

    expect(deleteSessionSpy).toHaveBeenCalledTimes(1);
    expect(deleteSessionSpy).toHaveBeenCalledWith(session);
  });
});
