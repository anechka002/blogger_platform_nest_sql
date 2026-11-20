import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DomainException } from '../../../../../../core/exceptions/domain-exceptions';
import { DomainExceptionCode } from '../../../../../../core/exceptions/domain-exception-codes';
import { UsersRepository } from '../../../infrastructure/users.repository';

export class ConfirmCodeCommand {
  constructor(public code: string) {}
}

@CommandHandler(ConfirmCodeCommand)
// Подтверждает регистрацию пользователя по коду подтверждения
export class ConfirmCodeUseCase implements ICommandHandler<
  ConfirmCodeCommand,
  void
> {
  constructor(private readonly usersRepository: UsersRepository) {}

  async execute({ code }: ConfirmCodeCommand): Promise<void> {
    const user = await this.usersRepository.findByConfirmationCode(code);

    if (!user) {
      throw new DomainException({
        code: DomainExceptionCode.BadRequest,
        message: 'Confirmation code is incorrect',
        extensions: [
          { message: 'Confirmation code is incorrect', key: 'code' },
        ],
      });
    }

    user.confirmEmail(code);

    await this.usersRepository.save(user);
  }
}
