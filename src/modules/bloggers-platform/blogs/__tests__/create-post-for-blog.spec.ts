import { expect, jest } from '@jest/globals';
import { Test, type TestingModule } from '@nestjs/testing';
import { DomainException } from '../../../../core/exceptions/domain-exceptions';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes';
import { PostEntity } from '../../posts/domain/entities/post.entity';
import { PostsRepository } from '../../posts/infrastructure/posts.repository';
import {
  CreatePostForBlogCommand,
  CreatePostForBlogUseCase,
} from '../application/use-cases/create-post-for-blog.use-case';
import { Blog } from '../domain/entities/blog.entity';
import { BlogsRepository } from '../infrastructure/blogs.repository';
import { CreatePostDto } from '../../posts/dto/create-post.dto';

describe('CreatePostForBlogUseCase', () => {
  let createPostForBlogUseCase: CreatePostForBlogUseCase;
  let blogsRepository: BlogsRepository;
  let postsRepository: PostsRepository;

  const blogId = 'blog-1';
  const postId = 'post-1';

  const body: CreatePostDto = {
    title: 'Create post',
    shortDescription: 'Post description',
    content: 'Post content',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CreatePostForBlogUseCase,
        {
          provide: BlogsRepository,
          useValue: {
            findOrFail: jest.fn(),
          },
        },
        {
          provide: PostsRepository,
          useValue: {
            createPost: jest.fn(),
          },
        },
      ],
    }).compile();

    createPostForBlogUseCase = module.get(CreatePostForBlogUseCase);
    blogsRepository = module.get(BlogsRepository);
    postsRepository = module.get(PostsRepository);
  });

  it('should create a post for an existing blog and return its id', async () => {
    const command = new CreatePostForBlogCommand(blogId, body);

    const blog = Blog.createInstanceBlog({
      name: 'Test blog',
      description: 'Blog description',
      websiteUrl: 'https://test.blog',
    });
    blog.id = blogId;

    const findBlogSpy = jest
      .spyOn(blogsRepository, 'findOrFail')
      .mockResolvedValue(blog);

    const createPostSpy = jest
      .spyOn(postsRepository, 'createPost')
      .mockResolvedValue(postId);

    const result = await createPostForBlogUseCase.execute(command);

    expect(findBlogSpy).toHaveBeenCalledTimes(1);
    expect(findBlogSpy).toHaveBeenCalledWith(blogId);
    expect(createPostSpy).toHaveBeenCalledTimes(1);

    // Проверяем сущность, которую юзкейс передал в репозиторий.
    const [post] = createPostSpy.mock.calls[0];
    expect(post).toBeInstanceOf(PostEntity);
    expect(post).toMatchObject({
      ...body,
      blogId,
    });

    expect(result).toBe(postId);
  });

  it('should throw NotFound and not create a post if the blog does not exist', async () => {
    const command = new CreatePostForBlogCommand(blogId, body);

    const error = new DomainException({
      code: DomainExceptionCode.NotFound,
      message: 'Blog not found',
    });

    const findBlogSpy = jest
      .spyOn(blogsRepository, 'findOrFail')
      .mockRejectedValue(error);

    const createPostSpy = jest.spyOn(postsRepository, 'createPost');

    await expect(createPostForBlogUseCase.execute(command)).rejects.toBe(error);

    expect(findBlogSpy).toHaveBeenCalledWith(blogId);
    expect(createPostSpy).not.toHaveBeenCalled();
  });
});
