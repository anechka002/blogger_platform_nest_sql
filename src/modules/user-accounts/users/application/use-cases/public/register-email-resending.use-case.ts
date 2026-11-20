import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { EmailService } from '../../../../../notifications/email.service';
import { DomainException } from '../../../../../../core/exceptions/domain-exceptions';
import { DomainExceptionCode } from '../../../../../../core/exceptions/domain-exception-codes';
import { UsersRepository } from '../../../infrastructure/users.repository';

export class RegisterEmailResendingCommand {
  constructor(public email: string) {}
}

@CommandHandler(RegisterEmailResendingCommand)
// Повторно отправляет письмо для подтверждения регистрации
export class RegisterEmailResendingUseCase implements ICommandHandler<
  RegisterEmailResendingCommand,
  void
> {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly emailService: EmailService,
  ) {}

  async execute({ email }: RegisterEmailResendingCommand): Promise<void> {
    // Находим пользователя
    const user = await this.usersRepository.findByEmailWithAccountState(email);

    // Пользователь не найдены → 400
    if (!user) {
      throw new DomainException({
        code: DomainExceptionCode.BadRequest,
        message: 'User not found',
        extensions: [{ message: 'User not found', key: 'email' }],
      });
    }

    user.renewConfirmationCode();

    await this.usersRepository.save(user);

    // Отправляем письмо с новым кодом
    this.emailService
      .sendRegistrationConfirmationEmail(user.email, user.getConfirmationCode())
      .catch((error) =>
        console.log('Failed to send registration confirmation email', error),
      );
  }
}
