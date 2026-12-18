import { OneToMany } from 'typeorm';
import type { Relation } from 'typeorm';
import { Column, Entity, OneToOne } from 'typeorm';
import { BaseDBEntity } from '../../../../../core/domain/entities/baseDBEntity';
import { UserAccountState } from './user_account_state.entity';
import { CreateUserDomainDto } from '../dto/create-user.domain.dto';
import { DomainException } from '../../../../../core/exceptions/domain-exceptions';
import { DomainExceptionCode } from '../../../../../core/exceptions/domain-exception-codes';
import { randomUUID } from 'node:crypto';
import { addHours } from 'date-fns';
import { Session } from './session.entity';
import { Comment } from '../../../../bloggers-platform/comments/domain/entities/comment.entity';
import { PostLikesEntity } from '../../../../bloggers-platform/posts/domain/entities/post-likes.entity';

@Entity()
export class User extends BaseDBEntity {
  @Column({ type: 'varchar', length: 100, unique: true, collation: 'C' })
  login: string;

  @Column({ type: 'varchar', length: 200, unique: true, collation: 'C' })
  email: string;

  @Column({ type: 'varchar' })
  passwordHash: string;

  @OneToOne(() => UserAccountState, (uas) => uas.user, {
    cascade: ['insert', 'update'],
  })
  userAccountState: Relation<UserAccountState>;

  @OneToMany(() => Session, (session) => session.user, {})
  sessions: Relation<Session[]>;

  @OneToMany(() => Comment, (comment) => comment.post)
  comments: Relation<Comment[]>;

  @OneToMany(() => PostLikesEntity, (pl) => pl.user)
  likes: Relation<PostLikesEntity[]>;

  // Создаёт пользователя через администратора с уже подтверждённым email.
  static createUser(dto: CreateUserDomainDto): User {
    const user = new User();
    // заполняем поля пользователя
    user.login = dto.login;
    user.email = dto.email;
    user.passwordHash = dto.passwordHash;

    const state = new UserAccountState();
    // задаёшь начальные значения состояния
    state.isConfirmed = true;

    state.user = user; // сторона с JoinColumn — сюда привязываем пользователя
    user.userAccountState = state; // обратная сторона

    return user;
  }

  // Помечает пользователя удалённым и запрещает повторное удаление.
  makeDeleted(): void {
    // Если пользователь уже был удалён, второй раз удалять его нельзя.
    if (this.deletedAt) {
      throw new DomainException({
        code: DomainExceptionCode.BadRequest,
        message: 'User is already deleted',
      });
    }

    this.deletedAt = new Date();
  }

  // Создаёт пользователя для самостоятельной регистрации
  // с неподтверждённым email и кодом подтверждения.
  static createForRegistration(dto: CreateUserDomainDto): User {
    const user = new this();

    user.login = dto.login;
    user.email = dto.email;
    user.passwordHash = dto.passwordHash;

    const state = new UserAccountState();

    state.isConfirmed = false;
    state.confirmationCode = randomUUID();
    state.emailConfirmationExpiresAt = addHours(new Date(), 1);
    state.recoveryCode = null;
    state.passwordRecoveryExpiresAt = null;

    state.user = user; // сторона с JoinColumn — сюда привязываем пользователя
    user.userAccountState = state; // обратная сторона

    return user;
  }

  // Делегирует проверку кода и подтверждение email в состояние аккаунта.
  confirmEmail(code: string): void {
    this.userAccountState.confirmEmail(code);
  }

  // Возвращает действующий код подтверждения email.
  getConfirmationCode(): string {
    return this.userAccountState.getConfirmationCode();
  }

  // Делегирует создание нового кода подтверждения email.
  renewConfirmationCode(): void {
    this.userAccountState.renewConfirmationCode();
  }

  // Запускает восстановление пароля:
  // создаёт recovery-код и устанавливает срок его действия.
  startPasswordRecovery(): void {
    this.userAccountState.startPasswordRecovery();
  }

  // Возвращает действующий код восстановления пароля.
  getRecoveryCode(): string {
    return this.userAccountState.getRecoveryCode();
  }

  // Завершает восстановление пароля:
  // проверяет recovery-код и устанавливает новый хеш пароля.
  completePasswordRecovery({
    recoveryCode,
    newPasswordHash,
  }: {
    recoveryCode: string;
    newPasswordHash: string;
  }): void {
    this.userAccountState.completePasswordRecovery(recoveryCode);

    this.passwordHash = newPasswordHash;
  }
}
