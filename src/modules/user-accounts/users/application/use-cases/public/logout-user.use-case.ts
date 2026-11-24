import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DomainException } from '../../../../../../core/exceptions/domain-exceptions';
import { DomainExceptionCode } from '../../../../../../core/exceptions/domain-exception-codes';
import { SessionRepository } from '../../../infrastructure/session.repository';

export class LogoutUserCommand {
  constructor(
    public dto: { userId: string; deviceId: string; oldIat: number },
  ) {}
}

@CommandHandler(LogoutUserCommand)
export class LogoutUserUseCase implements ICommandHandler<
  LogoutUserCommand,
  void
> {
  constructor(private sessionRepository: SessionRepository) {}

  async execute(command: LogoutUserCommand): Promise<void> {
    const { userId, deviceId, oldIat } = command.dto;

    // Ищем активную session текущего устройства
    const session = await this.sessionRepository.findActiveByDeviceId(deviceId);

    // Проверяем, что сессия существует и принадлежит пользователю из refresh token.
    if (!session || session.userId !== userId) {
      throw new DomainException({
        code: DomainExceptionCode.Unauthorized,
        message: 'Unauthorized user',
      });
    }

    // Преобразуем iat пришедшего refresh token из секунд в Date.
    const issuedAt = new Date(oldIat * 1000);

    // Проверяем, что logout выполняется по последнему refresh token.
    session.validateRefreshTokenIssuedAt(issuedAt);

    // Удаляем сессию текущего устройства.
    await this.sessionRepository.deleteSession(session);
  }
}
