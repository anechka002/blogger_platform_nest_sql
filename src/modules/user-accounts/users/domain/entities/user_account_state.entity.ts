import {
  Column,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from './user.entity';
import type { Relation } from 'typeorm';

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

  @Column()
  userId: string;
}
