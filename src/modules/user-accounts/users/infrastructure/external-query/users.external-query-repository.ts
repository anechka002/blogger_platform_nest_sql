import { Injectable } from '@nestjs/common';
import { UserExternalDto } from './external-dto/user.external-dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DomainException } from '../../../../../core/exceptions/domain-exceptions';
import { DomainExceptionCode } from '../../../../../core/exceptions/domain-exception-codes';
import { User } from '../../domain/entities/user.entity';

@Injectable()
export class UsersExternalQueryRepository {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async getByIdOrNotFoundFail(id: string): Promise<UserExternalDto> {
    const user = await this.userRepository.findOne({
      where: { id },
      relations: {
        userAccountState: true,
      },
    });

    if (!user) {
      throw new DomainException({
        code: DomainExceptionCode.NotFound,
        message: 'User not found',
      });
    }

    return UserExternalDto.mapToView(user);
  }
}
