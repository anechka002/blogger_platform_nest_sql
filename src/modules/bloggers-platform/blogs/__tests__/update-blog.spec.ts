import { expect, jest } from '@jest/globals';
import { Test, type TestingModule } from '@nestjs/testing';
import { DomainException } from '../../../../core/exceptions/domain-exceptions';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes';
import {
  UpdateBlogCommand,
  UpdateBlogUseCase,
} from '../application/use-cases/update-blog.use-case';
import { Blog } from '../domain/entities/blog.entity';
import type { UpdateBlogDto } from '../dto/create-blog.dto';
import { BlogsRepository } from '../infrastructure/blogs.repository';

describe('UpdateBlogUseCase', () => {
  let updateBlogUseCase: UpdateBlogUseCase;
  let blogsRepository: BlogsRepository;

  const id = 'blog-1';

  const dto: UpdateBlogDto = {
    name: 'Updated blog',
    description: 'Updated description',
    websiteUrl: 'https://updated.blog',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UpdateBlogUseCase,
        {
          provide: BlogsRepository,
          useValue: {
            findOrFail: jest.fn(),
            save: jest.fn(),
          },
        },
      ],
    }).compile();

    updateBlogUseCase = module.get(UpdateBlogUseCase);
    blogsRepository = module.get(BlogsRepository);
  });

  it('should update an existing blog and save it', async () => {
    const blog = Blog.createInstanceBlog({
      name: 'Original blog',
      description: 'Original description',
      websiteUrl: 'https://original.blog',
    });
    blog.id = id;

    const findBlogSpy = jest
      .spyOn(blogsRepository, 'findOrFail')
      .mockResolvedValue(blog);

    const saveBlogSpy = jest.spyOn(blogsRepository, 'save');

    const command = new UpdateBlogCommand(id, dto);

    await expect(updateBlogUseCase.execute(command)).resolves.toBeUndefined();

    expect(findBlogSpy).toHaveBeenCalledTimes(1);
    expect(findBlogSpy).toHaveBeenCalledWith(id);
    expect(blog).toMatchObject({ id, ...dto });
    expect(saveBlogSpy).toHaveBeenCalledTimes(1);
    expect(saveBlogSpy).toHaveBeenCalledWith(blog);
  });

  it('should throw NotFound and not save if the blog does not exist', async () => {
    const error = new DomainException({
      code: DomainExceptionCode.NotFound,
      message: 'Blog not found',
    });

    const findBlogSpy = jest
      .spyOn(blogsRepository, 'findOrFail')
      .mockRejectedValue(error);

    const saveBlogSpy = jest.spyOn(blogsRepository, 'save');

    const command = new UpdateBlogCommand(id, dto);

    await expect(updateBlogUseCase.execute(command)).rejects.toBe(error);

    expect(findBlogSpy).toHaveBeenCalledTimes(1);
    expect(findBlogSpy).toHaveBeenCalledWith(id);
    expect(saveBlogSpy).not.toHaveBeenCalled();
  });
});
