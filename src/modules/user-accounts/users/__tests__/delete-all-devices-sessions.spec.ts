import { Test, type TestingModule } from '@nestjs/testing';
import { expect, jest } from '@jest/globals';
import { SessionRepository } from '../infrastructure/session.repository';
import {
  DeleteAllDevicesSessionsCommand,
  DeleteAllDevicesSessionsUseCase,
} from '../application/use-cases/devices/delete-all-devices-sessions.use-case';

describe('DeleteAllDevicesSessionsUseCase', () => {
  let deleteAllDevicesSessionsUseCase: DeleteAllDevicesSessionsUseCase;
  let sessionRepository: SessionRepository;

  const currentUserId = 'user-1';
  const currentDeviceId = 'device-1';

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DeleteAllDevicesSessionsUseCase,
        {
          provide: SessionRepository,
          useValue: {
            deleteAllExceptCurrent: jest.fn(),
          },
        },
      ],
    }).compile();

    deleteAllDevicesSessionsUseCase =
      module.get<DeleteAllDevicesSessionsUseCase>(
        DeleteAllDevicesSessionsUseCase,
      );

    sessionRepository = module.get<SessionRepository>(SessionRepository);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should delete all user sessions except the current one', async () => {
    const command = new DeleteAllDevicesSessionsCommand(
      currentUserId,
      currentDeviceId,
    );

    const deleteSessionsSpy = jest
      .spyOn(sessionRepository, 'deleteAllExceptCurrent')
      .mockResolvedValue(undefined);

    await deleteAllDevicesSessionsUseCase.execute(command);

    expect(deleteSessionsSpy).toHaveBeenCalledTimes(1);

    expect(deleteSessionsSpy).toHaveBeenCalledWith({
      userId: currentUserId,
      currentDeviceId,
    });
  });

  it('should throw when deleting sessions fails', async () => {
    const command = new DeleteAllDevicesSessionsCommand(
      currentUserId,
      currentDeviceId,
    );

    const error = new Error('Sessions deletion failed');

    const deleteSessionsSpy = jest
      .spyOn(sessionRepository, 'deleteAllExceptCurrent')
      .mockRejectedValue(error);

    await expect(deleteAllDevicesSessionsUseCase.execute(command)).rejects.toBe(
      error,
    );

    expect(deleteSessionsSpy).toHaveBeenCalledTimes(1);

    expect(deleteSessionsSpy).toHaveBeenCalledWith({
      userId: currentUserId,
      currentDeviceId,
    });
  });
});
