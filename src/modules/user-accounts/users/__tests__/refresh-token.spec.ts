import { Test, type TestingModule } from '@nestjs/testing';
import { expect, jest } from '@jest/globals';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes';
import { JwtAdapter } from '../application/services/jwt/jwt.adapter';
import { SessionRepository } from '../infrastructure/session.repository';
import { Session } from '../domain/entities/session.entity';
import {
  RefreshTokenCommand,
  RefreshTokenUseCase,
} from '../application/use-cases/public/refresh-token.use-case';

describe('RefreshTokenUseCase', () => {
  let refreshTokenUseCase: RefreshTokenUseCase;
  let jwtAdapter: JwtAdapter;
  let sessionRepository: SessionRepository;

  const userId = 'user-1';
  const deviceId = 'device-1';

  // iat текущего refresh token, сохранённого в сессии.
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
        RefreshTokenUseCase,
        {
          provide: JwtAdapter,
          useValue: {
            createAccessAndRefreshTokens: jest.fn(),
          },
        },
        {
          provide: SessionRepository,
          useValue: {
            findActiveByDeviceId: jest.fn(),
            saveSession: jest.fn(),
          },
        },
      ],
    }).compile();

    refreshTokenUseCase = module.get<RefreshTokenUseCase>(RefreshTokenUseCase);

    jwtAdapter = module.get<JwtAdapter>(JwtAdapter);

    sessionRepository = module.get<SessionRepository>(SessionRepository);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should update the current session and return new tokens', async () => {
    const command = new RefreshTokenCommand({
      userId,
      deviceId,
      iat: oldIat,
    });

    const session = createSession();

    const accessToken = 'new-access-token';
    const refreshToken = 'new-refresh-token';

    const newIat = oldIat + 30;
    const newExp = newIat + 120;

    const findSessionSpy = jest
      .spyOn(sessionRepository, 'findActiveByDeviceId')
      .mockResolvedValue(session);

    const createTokensSpy = jest
      .spyOn(jwtAdapter, 'createAccessAndRefreshTokens')
      .mockResolvedValue({
        accessToken,
        refreshToken,
        refreshTokenPayload: {
          userId,
          deviceId,
          iat: newIat,
          exp: newExp,
        },
      });

    const saveSessionSpy = jest
      .spyOn(sessionRepository, 'saveSession')
      .mockResolvedValue(undefined);

    const result = await refreshTokenUseCase.execute(command);

    expect(findSessionSpy).toHaveBeenCalledTimes(1);
    expect(findSessionSpy).toHaveBeenCalledWith(deviceId);

    expect(createTokensSpy).toHaveBeenCalledTimes(1);
    expect(createTokensSpy).toHaveBeenCalledWith({
      userId,
      deviceId,
    });

    // Проверяем, что сущность получила даты нового refresh token.
    expect(session.issuedAt).toEqual(new Date(newIat * 1000));

    expect(session.expirationDate).toEqual(new Date(newExp * 1000));

    expect(saveSessionSpy).toHaveBeenCalledTimes(1);
    expect(saveSessionSpy).toHaveBeenCalledWith(session);

    expect(result).toEqual({
      accessToken,
      refreshToken,
    });
  });

  it('should throw Unauthorized when no active session exists', async () => {
    const command = new RefreshTokenCommand({
      userId,
      deviceId,
      iat: oldIat,
    });

    const findSessionSpy = jest
      .spyOn(sessionRepository, 'findActiveByDeviceId')
      .mockResolvedValue(null);

    const createTokensSpy = jest.spyOn(
      jwtAdapter,
      'createAccessAndRefreshTokens',
    );

    const saveSessionSpy = jest.spyOn(sessionRepository, 'saveSession');

    await expect(refreshTokenUseCase.execute(command)).rejects.toMatchObject({
      code: DomainExceptionCode.Unauthorized,
    });

    expect(findSessionSpy).toHaveBeenCalledWith(deviceId);
    expect(createTokensSpy).not.toHaveBeenCalled();
    expect(saveSessionSpy).not.toHaveBeenCalled();
  });

  it('should throw Unauthorized when the session belongs to another user', async () => {
    const command = new RefreshTokenCommand({
      userId,
      deviceId,
      iat: oldIat,
    });

    const session = createSession('user-2');

    const findSessionSpy = jest
      .spyOn(sessionRepository, 'findActiveByDeviceId')
      .mockResolvedValue(session);

    const createTokensSpy = jest.spyOn(
      jwtAdapter,
      'createAccessAndRefreshTokens',
    );

    const saveSessionSpy = jest.spyOn(sessionRepository, 'saveSession');

    await expect(refreshTokenUseCase.execute(command)).rejects.toMatchObject({
      code: DomainExceptionCode.Unauthorized,
    });

    expect(findSessionSpy).toHaveBeenCalledWith(deviceId);
    expect(createTokensSpy).not.toHaveBeenCalled();
    expect(saveSessionSpy).not.toHaveBeenCalled();
  });

  it('should throw Unauthorized when the refresh token iat is stale', async () => {
    const staleIat = oldIat - 1;

    const command = new RefreshTokenCommand({
      userId,
      deviceId,
      iat: staleIat,
    });

    const session = createSession();

    const findSessionSpy = jest
      .spyOn(sessionRepository, 'findActiveByDeviceId')
      .mockResolvedValue(session);

    const createTokensSpy = jest.spyOn(
      jwtAdapter,
      'createAccessAndRefreshTokens',
    );

    const saveSessionSpy = jest.spyOn(sessionRepository, 'saveSession');

    await expect(refreshTokenUseCase.execute(command)).rejects.toMatchObject({
      code: DomainExceptionCode.Unauthorized,
    });

    expect(findSessionSpy).toHaveBeenCalledWith(deviceId);

    // Новый refresh token не создаётся,
    // потому что пришедший токен уже неактуален.
    expect(createTokensSpy).not.toHaveBeenCalled();
    expect(saveSessionSpy).not.toHaveBeenCalled();

    // Данные сессии не должны измениться.
    expect(session.issuedAt).toEqual(new Date(oldIat * 1000));

    expect(session.expirationDate).toEqual(new Date(oldExp * 1000));
  });

  it('should not update the session when token generation fails', async () => {
    const command = new RefreshTokenCommand({
      userId,
      deviceId,
      iat: oldIat,
    });

    const session = createSession();
    const error = new Error('Token generation failed');

    jest
      .spyOn(sessionRepository, 'findActiveByDeviceId')
      .mockResolvedValue(session);

    jest
      .spyOn(jwtAdapter, 'createAccessAndRefreshTokens')
      .mockRejectedValue(error);

    const saveSessionSpy = jest.spyOn(sessionRepository, 'saveSession');

    await expect(refreshTokenUseCase.execute(command)).rejects.toBe(error);

    expect(saveSessionSpy).not.toHaveBeenCalled();

    // В сессии должны остаться данные старого refresh token.
    expect(session.issuedAt).toEqual(new Date(oldIat * 1000));

    expect(session.expirationDate).toEqual(new Date(oldExp * 1000));
  });
});
