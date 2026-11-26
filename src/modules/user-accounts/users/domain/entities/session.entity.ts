import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { User } from './user.entity';
import { DomainException } from '../../../../../core/exceptions/domain-exceptions';
import { DomainExceptionCode } from '../../../../../core/exceptions/domain-exception-codes';

@Entity()
export class Session {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', unique: true })
  deviceId: string;

  @Column({ type: 'text' })
  deviceName: string;

  @Column({ type: 'varchar' })
  ipAddress: string;

  // Время выпуска текущего refresh token.
  @Column({ type: 'timestamptz' })
  issuedAt: Date;

  // Время окончания текущей сессии.
  @Column({ type: 'timestamptz' })
  expirationDate: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  // Внешний ключ на пользователя.
  @Column({ type: 'uuid' })
  userId: string;

  // Пользователь, которому принадлежит сессия.
  @ManyToOne(() => User, {
    onDelete: 'CASCADE', // при физическом удалении пользователя база автоматически удалит его сессии
    nullable: false, // Сессия не должна существовать без пользователя
  })
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;

  // создаём session
  static createUserSession({
    deviceId,
    userId,
    deviceName,
    ipAddress,
    issuedAt,
    expirationDate,
  }: {
    deviceId: string;
    userId: string;
    deviceName: string;
    ipAddress: string;
    issuedAt: Date;
    expirationDate: Date;
  }): Session {
    const session = new this();

    session.deviceId = deviceId;
    session.userId = userId;
    session.deviceName = deviceName;
    session.ipAddress = ipAddress;
    session.issuedAt = issuedAt;
    session.expirationDate = expirationDate;

    return session;
  }

  validateRefreshTokenIssuedAt(oldTokenIssuedAt: Date): void {
    // Сравниваем время выпуска пришедшего токена
    // со временем последнего refresh token, сохранённым в session.
    if (this.issuedAt.getTime() !== oldTokenIssuedAt.getTime()) {
      throw new DomainException({
        code: DomainExceptionCode.Unauthorized,
        message: 'Unauthorized',
      });
    }
  }

  updateRefreshToken({
    newIssuedAt,
    newExpirationDate,
  }: {
    newIssuedAt: Date;
    newExpirationDate: Date;
  }): void {
    this.issuedAt = newIssuedAt;
    this.expirationDate = newExpirationDate;
  }
}
