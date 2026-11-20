import type { Relation } from 'typeorm';
import { Column, Entity, OneToOne } from 'typeorm';
import { BaseDBEntity } from './baseDBEntity';
import { UserAccountState } from './user_account_state.entity';
import { CreateUserDomainDto } from '../dto/create-user.domain.dto';
import { DomainException } from '../../../../../core/exceptions/domain-exceptions';
import { DomainExceptionCode } from '../../../../../core/exceptions/domain-exception-codes';

@Entity()
export class User extends BaseDBEntity {
  @Column({ type: 'varchar', length: 100, unique: true })
  login: string;

  @Column({ type: 'varchar', length: 200, unique: true })
  email: string;

  @Column({ type: 'varchar' })
  passwordHash: string;

  @OneToOne(() => UserAccountState, (uas) => uas.user, {
    cascade: ['insert', 'update'],
  })
  userAccountState: Relation<UserAccountState>;

  // создаём пользователя через admin POST /users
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
}
