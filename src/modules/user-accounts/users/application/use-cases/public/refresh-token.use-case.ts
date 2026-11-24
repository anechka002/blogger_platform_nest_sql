import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { JwtAdapter } from '../../services/jwt/jwt.adapter';
import { TokensPairType } from '../../../../../../core/types/tokens-pair.type';
import { DomainException } from '../../../../../../core/exceptions/domain-exceptions';
import { DomainExceptionCode } from '../../../../../../core/exceptions/domain-exception-codes';
import { SessionRepository } from '../../../infrastructure/session.repository';

export class RefreshTokenCommand {
  constructor(public dto: { userId: string; deviceId: string; iat: number }) {}
}

@CommandHandler(RefreshTokenCommand)
export class RefreshTokenUseCase implements ICommandHandler<
  RefreshTokenCommand,
  TokensPairType
> {
  constructor(
    private readonly jwtAdapter: JwtAdapter,
    private readonly sessionRepository: SessionRepository,
  ) {}

  async execute(command: RefreshTokenCommand): Promise<TokensPairType> {
    const { userId, deviceId, iat } = command.dto;

    // Ищем активную сессию по deviceId из refresh token.
    const session = await this.sessionRepository.findActiveByDeviceId(deviceId);

    // Проверяем, что session принадлежит пользователю из refresh token.
    if (!session || session.userId !== userId) {
      throw new DomainException({
        code: DomainExceptionCode.Unauthorized,
        message: 'Unauthorized',
      });
    }

    // Преобразуем iat пришедшего refresh token из секунд в Date.
    const oldTokenIssuedAt = new Date(iat * 1000);

    // Проверяем, что пришёл последний выданный refresh token этой сессии.
    session.validateRefreshTokenIssuedAt(oldTokenIssuedAt);

    // Выпускаем новую пару токенов для той же сессии.
    const { accessToken, refreshToken, refreshTokenPayload } =
      await this.jwtAdapter.createAccessAndRefreshTokens({
        userId,
        deviceId,
      });

    // Преобразуем даты нового refresh token.
    const newIssuedAt = new Date(refreshTokenPayload.iat * 1000);
    const newExpirationDate = new Date(refreshTokenPayload.exp * 1000);

    // Обновляем данные refresh token в сессии.
    session.updateRefreshToken({ newIssuedAt, newExpirationDate });

    // Сохраняем обновлённую сессию.
    await this.sessionRepository.saveSession(session);

    return { accessToken, refreshToken };
  }
}
