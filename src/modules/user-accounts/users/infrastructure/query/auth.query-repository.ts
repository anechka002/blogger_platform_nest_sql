import { Injectable } from '@nestjs/common';
import { MeViewDto } from '../../api/view-dto/me.view.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../domain/entities/user.entity';
import { DomainExceptionCode } from '../../../../../core/exceptions/domain-exception-codes';
import { DomainException } from '../../../../../core/exceptions/domain-exceptions';

@Injectable()
export class AuthQueryRepository {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  // Найти me по id
  async meOrNotFoundFail(userId: string): Promise<MeViewDto> {
    const user = await this.userRepository
      .createQueryBuilder('u')
      .select('u.id as "userId"')
      .addSelect('u.login as login')
      .addSelect('u.email as email')
      .addSelect('u.email as email')
      .where('u.id = :userId', { userId })
      .getRawOne<MeViewDto>();

    if (!user) {
      throw new DomainException({
        code: DomainExceptionCode.NotFound,
        message: 'User not found',
      });
    }

    return user;
  }
}
