import {
  Column,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from './user.entity';
import type { Relation } from 'typeorm';
import { DomainException } from '../../../../../core/exceptions/domain-exceptions';
import { DomainExceptionCode } from '../../../../../core/exceptions/domain-exception-codes';
import { randomUUID } from 'node:crypto';
import { addHours } from 'date-fns';

@Entity()
export class UserAccountState {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // При регистрации задаём код; после подтверждения его можно очистить.
  @Column({ type: 'uuid', nullable: true })
  confirmationCode: string | null = null;

  @Column({ type: 'timestamptz', nullable: true })
  emailConfirmationExpiresAt: Date | null;

  @Column({ type: 'boolean', default: false })
  isConfirmed: boolean;

  // Код появляется только при запросе восстановления пароля.
  @Column({ type: 'uuid', nullable: true })
  recoveryCode: string | null = null;

  @Column({ type: 'timestamptz', nullable: true })
  passwordRecoveryExpiresAt: Date | null;

  @OneToOne(() => User, (u) => u.userAccountState, {
    nullable: false, // FK не может быть пустым, то есть не может быть NULL
  })
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;

  @Column({ type: 'uuid' })
  userId: string;

  // Проверяет код и срок его действия,
  // после чего подтверждает email и очищает данные подтверждения.
  confirmEmail(code: string): void {
    // email уже подтверждён → 400
    if (this.isConfirmed) {
      throw new DomainException({
        code: DomainExceptionCode.BadRequest,
        message: 'Email is already confirmed',
        extensions: [{ message: 'Email is already confirmed', key: 'code' }],
      });
    }

    // код не найден → 400
    if (this.confirmationCode !== code) {
      throw new DomainException({
        code: DomainExceptionCode.BadRequest,
        message: 'Confirmation code is incorrect',
        extensions: [
          { message: 'Confirmation code is incorrect', key: 'code' },
        ],
      });
    }

    // код истёк → 400
    if (
      !this.emailConfirmationExpiresAt ||
      this.emailConfirmationExpiresAt < new Date()
    ) {
      throw new DomainException({
        code: DomainExceptionCode.BadRequest,
        message: 'Confirmation code has expired',
        extensions: [{ message: 'Confirmation code is expired', key: 'code' }],
      });
    }

    this.isConfirmed = true;
    this.confirmationCode = null;
    this.emailConfirmationExpiresAt = null;
  }

  // Возвращает код подтверждения или выбрасывает ошибку,
  // если код отсутствует.
  getConfirmationCode(): string {
    if (!this.confirmationCode) {
      throw new DomainException({
        code: DomainExceptionCode.BadRequest,
        message: 'Confirmation code does not exist',
      });
    }

    return this.confirmationCode;
  }

  // Проверяет, что email ещё не подтверждён,
  // и создаёт новый код подтверждения с новым сроком действия.
  renewConfirmationCode(): void {
    // Email уже подтверждён → 400
    if (this.isConfirmed) {
      throw new DomainException({
        code: DomainExceptionCode.BadRequest,
        message: 'Email already confirmed',
        extensions: [{ message: 'Email is already confirmed', key: 'email' }],
      });
    }

    // Генерируем новый confirmationCode
    this.confirmationCode = randomUUID();

    // Генерируем новую expirationDate
    this.emailConfirmationExpiresAt = addHours(new Date(), 1);
  }

  // Проверяет, что email подтверждён,
  // и создаёт код восстановления пароля со сроком действия.
  startPasswordRecovery(): void {
    // Дополнительно проверяем, подтверждён ли email
    if (!this.isConfirmed) {
      throw new DomainException({
        code: DomainExceptionCode.EmailNotConfirmed,
        message: 'Email is not confirmed',
        extensions: [{ message: 'Email is not confirmed', key: 'email' }],
      });
    }

    // создали recoveryCode
    this.recoveryCode = randomUUID();

    // создали expirationDate
    this.passwordRecoveryExpiresAt = addHours(new Date(), 1);
  }

  // Возвращает recovery-код или выбрасывает ошибку,
  // если восстановление пароля не было запущено.
  getRecoveryCode(): string {
    if (!this.recoveryCode) {
      throw new DomainException({
        code: DomainExceptionCode.BadRequest,
        message: 'Recovery code does not exist',
      });
    }

    return this.recoveryCode;
  }

  // Проверяет recovery-код и срок его действия,
  // затем очищает использованный код и дату истечения.
  completePasswordRecovery(recoveryCode: string): void {
    if (this.recoveryCode !== recoveryCode) {
      throw new DomainException({
        code: DomainExceptionCode.BadRequest,
        message: 'Recovery code is incorrect',
        extensions: [
          {
            message: 'Recovery code is incorrect',
            key: 'recoveryCode',
          },
        ],
      });
    }

    if (
      !this.passwordRecoveryExpiresAt ||
      this.passwordRecoveryExpiresAt.getTime() < Date.now()
    ) {
      throw new DomainException({
        code: DomainExceptionCode.PasswordRecoveryCodeExpired,
        message: 'Recovery code is expired',
        extensions: [
          { message: 'Recovery code is expired', key: 'recoveryCode' },
        ],
      });
    }

    // Код использован — повторно применить его нельзя
    this.recoveryCode = null;
    this.passwordRecoveryExpiresAt = null;
  }
}
