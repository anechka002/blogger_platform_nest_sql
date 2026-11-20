import { Injectable } from '@nestjs/common';
import { GetUsersQueryParams } from '../../api/input-dto/get-users-query-params.input-dto';
import { User } from '../../domain/entities/user.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DomainException } from '../../../../../core/exceptions/domain-exceptions';
import { DomainExceptionCode } from '../../../../../core/exceptions/domain-exception-codes';
import { UserViewModel } from '../../api/view-dto/user.view-model';

@Injectable()
export class UsersQueryRepository {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  // Найти user по id
  public async getUserById(userId: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { id: userId },
    });
  }

  // Найти user по id или либо брось исключение
  public async getByIdOrFail(id: string): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id },
    });

    if (!user) {
      throw new DomainException({
        code: DomainExceptionCode.NotFound,
        message: 'User not found',
      });
    }

    return user;
  }

  // Найти список пользователей согласно переданным параметрам.
  public async findAllUsers(
    filter: GetUsersQueryParams,
  ): Promise<{ users: UserViewModel[]; totalCount: number }> {
    const query = this.userRepository
      .createQueryBuilder('u')
      .select([
        'u.id as id',
        'u.login as login',
        'u.email as email',
        'u.createdAt as "createdAt"',
      ]);

    if (filter.searchEmailTerm) {
      query.andWhere('u.email ILIKE :searchEmailTerm', {
        searchEmailTerm: `%${filter.searchEmailTerm}%`,
      });
    }

    if (filter.searchLoginTerm) {
      query.andWhere('u.login ILIKE :searchLoginTerm', {
        searchLoginTerm: `%${filter.searchLoginTerm}%`,
      });
    }

    const totalCount = await query.getCount();

    query
      .orderBy(`u.${filter.sortBy}`, filter.sortDirection)
      .limit(filter.pageSize)
      .offset(filter.calculateSkip());

    const users = await query.getRawMany<UserViewModel>();

    return { users, totalCount };
  }
}
