import { Test, type TestingModule } from '@nestjs/testing';
import { expect, jest } from '@jest/globals';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes';
import { SessionRepository } from '../infrastructure/session.repository';
import { Session } from '../domain/entities/session.entity';
import {
  DeleteDeviceSessionCommand,
  DeleteDeviceSessionUseCase,
} from '../application/use-cases/devices/delete-device-session.use-case';

describe('DeleteDeviceSessionUseCase', () => {
  let deleteDeviceSessionUseCase: DeleteDeviceSessionUseCase;
  let sessionRepository: SessionRepository;

  const currentUserId = 'user-1';
  const deviceId = 'device-1';

  const createSession = (sessionUserId: string = currentUserId): Session => {
    const now = new Date();

    return Session.createUserSession({
      userId: sessionUserId,
      deviceId,
      deviceName: 'Test device',
      ipAddress: '127.0.0.1',
      issuedAt: now,
      expirationDate: new Date(now.getTime() + 60_000),
    });
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DeleteDeviceSessionUseCase,
        {
          provide: SessionRepository,
          useValue: {
            findActiveByDeviceId: jest.fn(),
            deleteSession: jest.fn(),
          },
        },
      ],
    }).compile();

    deleteDeviceSessionUseCase = module.get<DeleteDeviceSessionUseCase>(
      DeleteDeviceSessionUseCase,
    );

    sessionRepository = module.get<SessionRepository>(SessionRepository);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should delete a device session owned by the user', async () => {
    const command = new DeleteDeviceSessionCommand(deviceId, currentUserId);

    const session = createSession();

    const findSessionSpy = jest
      .spyOn(sessionRepository, 'findActiveByDeviceId')
      .mockResolvedValue(session);

    const deleteSessionSpy = jest
      .spyOn(sessionRepository, 'deleteSession')
      .mockResolvedValue(undefined);

    await deleteDeviceSessionUseCase.execute(command);

    expect(findSessionSpy).toHaveBeenCalledTimes(1);
    expect(findSessionSpy).toHaveBeenCalledWith(deviceId);

    expect(deleteSessionSpy).toHaveBeenCalledTimes(1);

    // В репозиторий передаётся найденная сущность Session.
    expect(deleteSessionSpy).toHaveBeenCalledWith(session);
  });

  it('should throw NotFound when the device session does not exist', async () => {
    const command = new DeleteDeviceSessionCommand(deviceId, currentUserId);

    const findSessionSpy = jest
      .spyOn(sessionRepository, 'findActiveByDeviceId')
      .mockResolvedValue(null);

    const deleteSessionSpy = jest.spyOn(sessionRepository, 'deleteSession');

    await expect(
      deleteDeviceSessionUseCase.execute(command),
    ).rejects.toMatchObject({
      code: DomainExceptionCode.NotFound,
    });

    expect(findSessionSpy).toHaveBeenCalledWith(deviceId);
    expect(deleteSessionSpy).not.toHaveBeenCalled();
  });

  it('should throw Forbidden when the device session belongs to another user', async () => {
    const command = new DeleteDeviceSessionCommand(deviceId, currentUserId);

    const session = createSession('user-2');

    const findSessionSpy = jest
      .spyOn(sessionRepository, 'findActiveByDeviceId')
      .mockResolvedValue(session);

    const deleteSessionSpy = jest.spyOn(sessionRepository, 'deleteSession');

    await expect(
      deleteDeviceSessionUseCase.execute(command),
    ).rejects.toMatchObject({
      code: DomainExceptionCode.Forbidden,
    });

    expect(findSessionSpy).toHaveBeenCalledWith(deviceId);
    expect(deleteSessionSpy).not.toHaveBeenCalled();
  });

  it('should throw when session deletion fails', async () => {
    const command = new DeleteDeviceSessionCommand(deviceId, currentUserId);

    const session = createSession();
    const error = new Error('Session deletion failed');

    jest
      .spyOn(sessionRepository, 'findActiveByDeviceId')
      .mockResolvedValue(session);

    const deleteSessionSpy = jest
      .spyOn(sessionRepository, 'deleteSession')
      .mockRejectedValue(error);

    await expect(deleteDeviceSessionUseCase.execute(command)).rejects.toBe(
      error,
    );

    expect(deleteSessionSpy).toHaveBeenCalledTimes(1);
    expect(deleteSessionSpy).toHaveBeenCalledWith(session);
  });
});
