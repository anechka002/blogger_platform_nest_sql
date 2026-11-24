import { Injectable } from '@nestjs/common';
import { GetUsersQueryParams } from '../../api/input-dto/get-users-query-params.input-dto';
import { User } from '../../domain/entities/user.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DomainException } from '../../../../../core/exceptions/domain-exceptions';
import { DomainExceptionCode } from '../../../../../core/exceptions/domain-exception-codes';
import { UserViewModel } from '../../api/view-dto/user.view-model';
import { UserSortBy } from '../../api/input-dto/user-sort-by';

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

    const searchConditions: string[] = [];

    const searchParameters: {
      searchLoginTerm?: string;
      searchEmailTerm?: string;
    } = {};

    if (filter.searchLoginTerm) {
      searchConditions.push('u.login ILIKE :searchLoginTerm');
      searchParameters.searchLoginTerm = `%${filter.searchLoginTerm}%`;
    }

    if (filter.searchEmailTerm) {
      searchConditions.push('u.email ILIKE :searchEmailTerm');
      searchParameters.searchEmailTerm = `%${filter.searchEmailTerm}%`;
    }

    // Объединяем поиск по логину и email через OR.
    if (searchConditions.length > 0) {
      query.andWhere(`(${searchConditions.join(' OR ')})`, searchParameters);
    }

    // Считаем количество пользователей до применения пагинации.
    const totalCount = await query.getCount();

    // HTTP принимает asc/desc,
    // а TypeORM ожидает ASC/DESC.
    const sortDirection = filter.sortDirection.toUpperCase() as 'ASC' | 'DESC';

    // Правило сортировки для текстовых полей.
    const collation =
      filter.sortBy === UserSortBy.Login || filter.sortBy === UserSortBy.Email
        ? ' COLLATE "C"'
        : '';

    query
      .orderBy(`u.${filter.sortBy}${collation}`, sortDirection)
      .limit(filter.pageSize)
      .offset(filter.calculateSkip());

    const users = await query.getRawMany<UserViewModel>();

    return { users, totalCount };
  }
}
