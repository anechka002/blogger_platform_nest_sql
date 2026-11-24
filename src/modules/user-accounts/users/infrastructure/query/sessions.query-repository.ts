import { Injectable } from '@nestjs/common';
import { DeviceSessionViewDto } from '../../api/view-dto/device-session.view-dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Session } from '../../domain/entities/session.entity';

@Injectable()
export class SessionsQueryRepository {
  constructor(
    @InjectRepository(Session)
    private readonly sessionRepository: Repository<Session>,
  ) {}

  // Возвращает список всех активных устройств пользователя.
  async getAllDevices(userId: string): Promise<DeviceSessionViewDto[]> {
    // Ищем все активные sessions пользователя.
    // expirationDate > текущей даты означает, что session ещё не протухла.
    const query = this.sessionRepository
      .createQueryBuilder('s')
      .select([
        's.ipAddress as ip',
        's.deviceName as title',
        's.issuedAt as "lastActiveDate"',
        's.deviceId as "deviceId"',
      ])
      // Получаем сессии только текущего пользователя.
      .where('s.userId = :userId', { userId })
      // Не возвращаем сессии, срок действия которых уже истёк.
      .andWhere('s.expirationDate > :now', {
        now: new Date(),
      });

    return await query.getRawMany<DeviceSessionViewDto>();
  }
}
