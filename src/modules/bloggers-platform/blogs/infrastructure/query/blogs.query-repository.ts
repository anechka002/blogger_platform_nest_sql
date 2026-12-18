import { Injectable } from '@nestjs/common';
import { Blog } from '../../domain/entities/blog.entity';
import { GetBlogsQueryParams } from '../../api/input-dto/get-blogs-query-params.input-dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DomainException } from '../../../../../core/exceptions/domain-exceptions';
import { DomainExceptionCode } from '../../../../../core/exceptions/domain-exception-codes';

@Injectable()
export class BlogsQueryRepository {
  constructor(
    @InjectRepository(Blog)
    private readonly blogRepository: Repository<Blog>,
  ) {}

  // Найти список blogs согласно переданным параметрам.
  public async findAllBlogs(
    filter: GetBlogsQueryParams,
  ): Promise<{ blogs: Blog[]; totalCount: number }> {
    const query = this.blogRepository
      .createQueryBuilder('b')
      .select([
        'b.id as id',
        'b.name as name',
        'b.description as description',
        'b.websiteUrl as "websiteUrl"',
        'b.createdAt as "createdAt"',
        'b.isMembership as "isMembership"',
      ]);

    if (filter.searchNameTerm) {
      query.andWhere('b.name ILIKE :searchNameTerm', {
        searchNameTerm: `%${filter.searchNameTerm}%`,
      });
    }

    // Считаем количество blogs до применения пагинации.
    const totalCount = await query.getCount();

    // HTTP принимает asc/desc, а TypeORM ожидает ASC/DESC.
    const sortDirection = filter.sortDirection.toUpperCase() as 'ASC' | 'DESC';

    query
      .orderBy(`b.${filter.sortBy}`, sortDirection)
      .limit(filter.pageSize)
      .offset(filter.calculateSkip());

    const blogs = await query.getRawMany<Blog>();

    return { blogs, totalCount };
  }

  // Найти blog по id или либо брось исключение
  public async getByIdOrFail(id: string): Promise<Blog> {
    const blog = await this.blogRepository.findOne({
      where: { id },
    });

    if (!blog) {
      throw new DomainException({
        code: DomainExceptionCode.NotFound,
        message: 'Blog not found',
      });
    }

    return blog;
  }
}
