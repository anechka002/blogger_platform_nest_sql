import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { JwtAdapter } from '../../services/jwt/jwt.adapter';
import { randomUUID } from 'node:crypto';
import { TokensPairType } from '../../../../../../core/types/tokens-pair.type';
import { SessionRepository } from '../../../infrastructure/session.repository';
import { Session } from '../../../domain/entities/session.entity';

type LoginUserCommandParams = {
  userId: string;
  deviceName: string;
  ipAddress: string;
};

export class LoginUserCommand {
  constructor(public dto: LoginUserCommandParams) {}
}

@CommandHandler(LoginUserCommand)
export class LoginUserUseCase implements ICommandHandler<
  LoginUserCommand,
  TokensPairType
> {
  constructor(
    private readonly jwtAdapter: JwtAdapter,
    private readonly sessionRepository: SessionRepository,
  ) {}

  async execute(command: LoginUserCommand): Promise<TokensPairType> {
    const { userId, deviceName, ipAddress } = command.dto;

    const deviceId = randomUUID();

    const { accessToken, refreshToken, refreshTokenPayload } =
      await this.jwtAdapter.createAccessAndRefreshTokens({
        userId,
        deviceId,
      });

    const userSession: Session = Session.createUserSession({
      deviceId,
      userId,
      deviceName,
      ipAddress,
      issuedAt: new Date(refreshTokenPayload.iat * 1000),
      expirationDate: new Date(refreshTokenPayload.exp * 1000),
    });

    await this.sessionRepository.saveSession(userSession);

    return { accessToken, refreshToken };
  }
}
