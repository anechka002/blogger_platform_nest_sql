import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { SessionRepository } from '../session.repository';

@Injectable()
export class SessionsCleanupJob {
  constructor(private readonly sessionRepository: SessionRepository) {}

  // каждую ночь в 03:00 по времени Германии
  // 0 секунд, 0 минут, 3 часа, запускаем очистку.
  @Cron('0 0 3 * * *', {
    timeZone: 'Europe/Berlin',
  })
  async cleanup(): Promise<void> {
    console.log('Запустилась очистка сессий');
    await this.sessionRepository.deleteInactiveSessions();
    console.log('Очистка сессий завершена');
  }
}
