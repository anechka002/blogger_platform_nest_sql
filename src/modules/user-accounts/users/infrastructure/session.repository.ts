import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThanOrEqual, MoreThan, Not, Repository } from 'typeorm';
import { Session } from '../domain/entities/session.entity';

@Injectable()
export class SessionRepository {
  constructor(
    @InjectRepository(Session)
    private readonly sessionRepository: Repository<Session>,
  ) {}

  public async saveSession(session: Session): Promise<void> {
    await this.sessionRepository.save(session);
  }

  async findActiveByDeviceId(deviceId: string): Promise<Session | null> {
    return this.sessionRepository.findOne({
      where: {
        deviceId,
        expirationDate: MoreThan(new Date()), // Ищем сессию, срок действия которой ещё не истёк
      },
    });
  }

  async deleteSession(session: Session): Promise<void> {
    await this.sessionRepository.remove(session);
  }

  // Физически удаляет все сессии пользователя,
  // кроме сессии текущего устройства.
  async deleteAllExceptCurrent({
    currentDeviceId,
    userId,
  }: {
    currentDeviceId: string;
    userId: string;
  }): Promise<void> {
    await this.sessionRepository.delete({
      userId,
      deviceId: Not(currentDeviceId),
    });
  }

  // Физически удаляет все сессии, срок действия которых истёк.
  async deleteInactiveSessions(): Promise<void> {
    await this.sessionRepository.delete({
      expirationDate: LessThanOrEqual(new Date()), // Ищем сессию, срок истёк, сессию можно удалить.
    });
  }
}
