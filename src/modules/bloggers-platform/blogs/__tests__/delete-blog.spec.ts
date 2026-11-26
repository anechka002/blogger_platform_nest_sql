import { expect, jest } from '@jest/globals';
import { Test, type TestingModule } from '@nestjs/testing';
import { DomainException } from '../../../../core/exceptions/domain-exceptions';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes';
import {
  DeleteBlogCommand,
  DeleteBlogUseCase,
} from '../application/use-cases/delete-blog.use-case';
import { Blog } from '../domain/entities/blog.entity';
import { BlogsRepository } from '../infrastructure/blogs.repository';

describe('DeleteBlogUseCase', () => {
  let deleteBlogUseCase: DeleteBlogUseCase;
  let blogsRepository: BlogsRepository;

  const blogId = 'blog-1';

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DeleteBlogUseCase,
        {
          provide: BlogsRepository,
          useValue: {
            findOrFail: jest.fn(),
            save: jest.fn(),
          },
        },
      ],
    }).compile();

    deleteBlogUseCase = module.get(DeleteBlogUseCase);
    blogsRepository = module.get(BlogsRepository);
  });

  it('should mark an existing blog as deleted and save it', async () => {
    const blog = Blog.createInstanceBlog({
      name: 'Test blog',
      description: 'Test description',
      websiteUrl: 'https://test.blog',
    });
    blog.id = blogId;
    blog.deletedAt = null;

    const findBlogSpy = jest
      .spyOn(blogsRepository, 'findOrFail')
      .mockResolvedValue(blog);

    const saveBlogSpy = jest.spyOn(blogsRepository, 'save');

    const command = new DeleteBlogCommand(blogId);

    await expect(deleteBlogUseCase.execute(command)).resolves.toBeUndefined();

    expect(findBlogSpy).toHaveBeenCalledTimes(1);
    expect(findBlogSpy).toHaveBeenCalledWith(blogId);
    expect(blog.deletedAt).toBeInstanceOf(Date);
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

    const command = new DeleteBlogCommand(blogId);

    await expect(deleteBlogUseCase.execute(command)).rejects.toBe(error);

    expect(findBlogSpy).toHaveBeenCalledTimes(1);
    expect(findBlogSpy).toHaveBeenCalledWith(blogId);
    expect(saveBlogSpy).not.toHaveBeenCalled();
  });
});
