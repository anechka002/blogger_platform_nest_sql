import { expect, jest } from '@jest/globals';
import { Test, type TestingModule } from '@nestjs/testing';
import {
  CreateBlogCommand,
  CreateBlogUseCase,
} from '../application/use-cases/create-blog.use-case';
import { Blog } from '../domain/entities/blog.entity';
import { BlogsRepository } from '../infrastructure/blogs.repository';

describe('CreateBlogUseCase', () => {
  let createBlogUseCase: CreateBlogUseCase;
  let blogsRepository: BlogsRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CreateBlogUseCase,
        {
          provide: BlogsRepository,
          useValue: { createBlog: jest.fn() },
        },
      ],
    }).compile();

    createBlogUseCase = module.get(CreateBlogUseCase);
    blogsRepository = module.get(BlogsRepository);
  });

  it('should create a blog and return its id', async () => {
    const dto = {
      name: 'Test blog',
      description: 'Test description',
      websiteUrl: 'https://test.bloggers.com/blogs/',
    };

    const command = new CreateBlogCommand(dto);
    const expectedId = '3db38afa-bed9-497d-8c85-078cc2a8bf35';

    const createBlogSpy = jest
      .spyOn(blogsRepository, 'createBlog')
      .mockResolvedValue(expectedId);

    const result = await createBlogUseCase.execute(command);

    expect(createBlogSpy).toHaveBeenCalledTimes(1);

    // Юзкейс передаёт в репозиторий сущность, а не DTO.
    const [blog] = createBlogSpy.mock.calls[0];
    expect(blog).toBeInstanceOf(Blog);
    expect(blog).toMatchObject(dto);

    expect(result).toBe(expectedId);
  });
});
