import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { EmailService } from '../../../../../notifications/email.service';
import { UsersRepository } from '../../../infrastructure/users.repository';

export class PasswordRecoveryCommand {
  constructor(public email: string) {}
}

@CommandHandler(PasswordRecoveryCommand)
export class PasswordRecoveryUseCase implements ICommandHandler<
  PasswordRecoveryCommand,
  void
> {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly emailService: EmailService,
  ) {}

  async execute({ email }: PasswordRecoveryCommand): Promise<void> {
    // Находим пользователя
    const user = await this.usersRepository.findByEmailWithAccountState(email);
    // Если пользователя нет — просто молча выходим (как будто всё ок)
    if (!user) {
      return;
    }

    user.startPasswordRecovery();

    await this.usersRepository.save(user);

    // отправили письмо со ссылкой
    this.emailService
      .sendPasswordRecoveryEmail(user.email, user.getRecoveryCode())
      .catch((error) => console.log('error in send email', error));
  }
}
