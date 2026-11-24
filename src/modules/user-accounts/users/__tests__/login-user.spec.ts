import { Test, type TestingModule } from '@nestjs/testing';
import { expect, jest } from '@jest/globals';
import { JwtAdapter } from '../application/services/jwt/jwt.adapter';
import { SessionRepository } from '../infrastructure/session.repository';
import { Session } from '../domain/entities/session.entity';
import {
  LoginUserCommand,
  LoginUserUseCase,
} from '../application/use-cases/public/login-user.use-case';

describe('LoginUserUseCase', () => {
  let loginUserUseCase: LoginUserUseCase;
  let jwtAdapter: JwtAdapter;
  let sessionRepository: SessionRepository;

  const dto = {
    userId: 'user-1',
    deviceName: 'Test device',
    ipAddress: '127.0.0.1',
  };

  const accessToken = 'test-access-token';
  const refreshToken = 'test-refresh-token';

  const iat = 1_700_000_000;
  const exp = iat + 120;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LoginUserUseCase,
        {
          provide: JwtAdapter,
          useValue: {
            createAccessAndRefreshTokens: jest.fn(),
          },
        },
        {
          provide: SessionRepository,
          useValue: {
            saveSession: jest.fn(),
          },
        },
      ],
    }).compile();

    loginUserUseCase = module.get<LoginUserUseCase>(LoginUserUseCase);

    jwtAdapter = module.get<JwtAdapter>(JwtAdapter);

    sessionRepository = module.get<SessionRepository>(SessionRepository);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should create a session and return both tokens', async () => {
    const command = new LoginUserCommand(dto);

    const createTokensSpy = jest
      .spyOn(jwtAdapter, 'createAccessAndRefreshTokens')
      .mockImplementation(async ({ userId, deviceId }) => {
        return {
          accessToken,
          refreshToken,
          refreshTokenPayload: {
            userId,
            deviceId,
            iat,
            exp,
          },
        };
      });

    const saveSessionSpy = jest
      .spyOn(sessionRepository, 'saveSession')
      .mockResolvedValue(undefined);

    const result = await loginUserUseCase.execute(command);

    expect(createTokensSpy).toHaveBeenCalledTimes(1);

    expect(createTokensSpy).toHaveBeenCalledWith({
      userId: dto.userId,
      deviceId: expect.any(String),
    });

    // Получаем deviceId, созданный внутри LoginUserUseCase.
    const deviceId = createTokensSpy.mock.calls[0][0].deviceId;

    expect(saveSessionSpy).toHaveBeenCalledTimes(1);

    // Получаем Session, переданную в репозиторий.
    const savedSession = saveSessionSpy.mock.calls[0][0];

    expect(savedSession).toBeInstanceOf(Session);

    expect(savedSession.deviceId).toBe(deviceId);
    expect(savedSession.userId).toBe(dto.userId);
    expect(savedSession.deviceName).toBe(dto.deviceName);
    expect(savedSession.ipAddress).toBe(dto.ipAddress);

    // iat и exp приходят в секундах,
    // а в Session сохраняются как Date.
    expect(savedSession.issuedAt).toEqual(new Date(iat * 1000));

    expect(savedSession.expirationDate).toEqual(new Date(exp * 1000));

    expect(result).toEqual({
      accessToken,
      refreshToken,
    });
  });

  it('should not save a session if token generation fails', async () => {
    const command = new LoginUserCommand(dto);
    const error = new Error('Token generation failed');

    const createTokensSpy = jest
      .spyOn(jwtAdapter, 'createAccessAndRefreshTokens')
      .mockRejectedValue(error);

    const saveSessionSpy = jest.spyOn(sessionRepository, 'saveSession');

    await expect(loginUserUseCase.execute(command)).rejects.toBe(error);

    expect(createTokensSpy).toHaveBeenCalledTimes(1);
    expect(saveSessionSpy).not.toHaveBeenCalled();
  });

  it('should throw if session saving fails', async () => {
    const command = new LoginUserCommand(dto);
    const error = new Error('Session saving failed');

    const createTokensSpy = jest
      .spyOn(jwtAdapter, 'createAccessAndRefreshTokens')
      .mockImplementation(async ({ userId, deviceId }) => {
        return {
          accessToken,
          refreshToken,
          refreshTokenPayload: {
            userId,
            deviceId,
            iat,
            exp,
          },
        };
      });

    const saveSessionSpy = jest
      .spyOn(sessionRepository, 'saveSession')
      .mockRejectedValue(error);

    await expect(loginUserUseCase.execute(command)).rejects.toBe(error);

    expect(createTokensSpy).toHaveBeenCalledTimes(1);
    expect(saveSessionSpy).toHaveBeenCalledTimes(1);

    const savedSession = saveSessionSpy.mock.calls[0][0];

    expect(savedSession).toBeInstanceOf(Session);
  });
});
