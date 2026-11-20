import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { CreateUserDto } from '../../../dto/create-user.dto';
import { DomainException } from '../../../../../../core/exceptions/domain-exceptions';
import { DomainExceptionCode } from '../../../../../../core/exceptions/domain-exception-codes';
import { PasswordService } from '../../services/password.service';
import { EmailService } from '../../../../../notifications/email.service';
import { User } from '../../../domain/entities/user.entity';
import { UsersRepository } from '../../../infrastructure/users.repository';

export class RegisterUserCommand {
  constructor(public dto: CreateUserDto) {}
}

@CommandHandler(RegisterUserCommand)
export class RegisterUserUseCase implements ICommandHandler<
  RegisterUserCommand,
  void
> {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly passwordService: PasswordService,
    private readonly emailService: EmailService,
  ) {}

  async execute({ dto }: RegisterUserCommand): Promise<void> {
    const { login, email, password } = dto;

    const userByEmail = await this.usersRepository.findByEmail(email);
    if (userByEmail) {
      throw new DomainException({
        code: DomainExceptionCode.BadRequest,
        message: 'Email already exists',
        extensions: [
          {
            message: 'Email should be unique',
            key: 'email',
          },
        ],
      });
    }

    const userByLogin = await this.usersRepository.findByLogin(login);
    if (userByLogin) {
      throw new DomainException({
        code: DomainExceptionCode.BadRequest,
        message: 'Login already exists',
        extensions: [
          {
            message: 'Login should be unique',
            key: 'login',
          },
        ],
      });
    }

    const passwordHash: string =
      await this.passwordService.generateHash(password);

    const user: User = User.createForRegistration({
      login,
      email,
      passwordHash,
    });

    await this.usersRepository.save(user);

    this.emailService
      .sendRegistrationConfirmationEmail(user.email, user.getConfirmationCode())
      .catch((error) =>
        console.log('Failed to send registration confirmation email', error),
      );
  }
}
