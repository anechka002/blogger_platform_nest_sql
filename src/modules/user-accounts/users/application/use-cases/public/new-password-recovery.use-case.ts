import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { NewPasswordRecoveryDto } from '../../../dto/new-password-recovery.dto';
import { DomainException } from '../../../../../../core/exceptions/domain-exceptions';
import { DomainExceptionCode } from '../../../../../../core/exceptions/domain-exception-codes';
import { PasswordService } from '../../services/password.service';
import { UsersRepository } from '../../../infrastructure/users.repository';

export class NewPasswordRecoveryCommand {
  constructor(public dto: NewPasswordRecoveryDto) {}
}

@CommandHandler(NewPasswordRecoveryCommand)
export class NewPasswordRecoveryUseCase implements ICommandHandler<
  NewPasswordRecoveryCommand,
  void
> {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly passwordService: PasswordService,
  ) {}

  async execute({ dto }: NewPasswordRecoveryCommand): Promise<void> {
    const { newPassword, recoveryCode } = dto;

    const user = await this.usersRepository.findByRecoveryCode(recoveryCode);
    if (!user) {
      throw new DomainException({
        code: DomainExceptionCode.BadRequest,
        message: 'Recovery code is incorrect',
        extensions: [
          { message: 'Recovery code is incorrect', key: 'recoveryCode' },
        ],
      });
    }

    const newPasswordHash =
      await this.passwordService.generateHash(newPassword);

    user.completePasswordRecovery({ recoveryCode, newPasswordHash });

    await this.usersRepository.save(user);
  }
}
