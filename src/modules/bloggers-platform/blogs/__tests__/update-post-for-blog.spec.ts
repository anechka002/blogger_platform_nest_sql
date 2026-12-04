import { expect, jest } from '@jest/globals';
import { Test, type TestingModule } from '@nestjs/testing';
import { DomainException } from '../../../../core/exceptions/domain-exceptions';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes';
import { PostEntity } from '../../posts/domain/entities/post.entity';
import { PostsRepository } from '../../posts/infrastructure/posts.repository';
import {
  UpdatePostForBlogCommand,
  UpdatePostForBlogUseCase,
} from '../application/use-cases/update-post-for-blog.use-case';
import { Blog } from '../domain/entities/blog.entity';
import { BlogsRepository } from '../infrastructure/blogs.repository';
import { UpdatePostDto } from '../../posts/dto/create-post.dto';

describe('UpdatePostForBlogUseCase', () => {
  let updatePostForBlogUseCase: UpdatePostForBlogUseCase;
  let blogsRepository: BlogsRepository;
  let postsRepository: PostsRepository;

  const blogId = 'blog-1';
  const postId = 'post-1';

  const originalDetails = {
    title: 'Original post',
    shortDescription: 'Original description',
    content: 'Original content',
  };

  const body: UpdatePostDto = {
    title: 'Updated post',
    shortDescription: 'Updated description',
    content: 'Updated content',
  };

  function makeBlog(): Blog {
    const blog = Blog.createInstanceBlog({
      name: 'Test blog',
      description: 'Blog description',
      websiteUrl: 'https://test.blog',
    });
    blog.id = blogId;

    return blog;
  }

  function makePost(ownerBlogId: string): PostEntity {
    const post = PostEntity.createInstancePost({
      ...originalDetails,
      blogId: ownerBlogId,
    });
    post.id = postId;

    return post;
  }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UpdatePostForBlogUseCase,
        {
          provide: BlogsRepository,
          useValue: {
            findOrFail: jest.fn(),
          },
        },
        {
          provide: PostsRepository,
          useValue: {
            findOrFail: jest.fn(),
            save: jest.fn(),
          },
        },
      ],
    }).compile();

    updatePostForBlogUseCase = module.get(UpdatePostForBlogUseCase);
    blogsRepository = module.get(BlogsRepository);
    postsRepository = module.get(PostsRepository);
  });

  it('should update and save a post that belongs to the requested blog', async () => {
    const command = new UpdatePostForBlogCommand(blogId, postId, body);
    const post = makePost(blogId);

    const findBlogSpy = jest
      .spyOn(blogsRepository, 'findOrFail')
      .mockResolvedValue(makeBlog());

    const findPostSpy = jest
      .spyOn(postsRepository, 'findOrFail')
      .mockResolvedValue(post);

    const savePostSpy = jest.spyOn(postsRepository, 'save');

    await expect(
      updatePostForBlogUseCase.execute(command),
    ).resolves.toBeUndefined();

    expect(findBlogSpy).toHaveBeenCalledWith(blogId);
    expect(findPostSpy).toHaveBeenCalledWith(postId);
    expect(savePostSpy).toHaveBeenCalledTimes(1);

    const [savedPost] = savePostSpy.mock.calls[0];
    expect(savedPost).toBe(post);
    expect(savedPost).toMatchObject({
      id: postId,
      blogId,
      ...body,
    });
  });

  it('should throw NotFound without looking up the post if the blog does not exist', async () => {
    const command = new UpdatePostForBlogCommand(blogId, postId, body);
    const error = new DomainException({
      code: DomainExceptionCode.NotFound,
      message: 'Blog not found',
    });

    const findBlogSpy = jest
      .spyOn(blogsRepository, 'findOrFail')
      .mockRejectedValue(error);

    const findPostSpy = jest.spyOn(postsRepository, 'findOrFail');
    const savePostSpy = jest.spyOn(postsRepository, 'save');

    await expect(updatePostForBlogUseCase.execute(command)).rejects.toBe(error);

    expect(findBlogSpy).toHaveBeenCalledWith(blogId);
    expect(findPostSpy).not.toHaveBeenCalled();
    expect(savePostSpy).not.toHaveBeenCalled();
  });

  it('should throw NotFound and not save if the post does not exist', async () => {
    const command = new UpdatePostForBlogCommand(blogId, postId, body);
    const error = new DomainException({
      code: DomainExceptionCode.NotFound,
      message: 'Post not found',
    });

    const findBlogSpy = jest
      .spyOn(blogsRepository, 'findOrFail')
      .mockResolvedValue(makeBlog());

    const findPostSpy = jest
      .spyOn(postsRepository, 'findOrFail')
      .mockRejectedValue(error);

    const savePostSpy = jest.spyOn(postsRepository, 'save');

    await expect(updatePostForBlogUseCase.execute(command)).rejects.toBe(error);

    expect(findBlogSpy).toHaveBeenCalledWith(blogId);
    expect(findPostSpy).toHaveBeenCalledWith(postId);
    expect(savePostSpy).not.toHaveBeenCalled();
  });

  it('should throw NotFound and leave the post unchanged if it belongs to another blog', async () => {
    const command = new UpdatePostForBlogCommand(blogId, postId, body);
    const otherBlogId = 'blog-2';
    const post = makePost(otherBlogId);

    const findBlogSpy = jest
      .spyOn(blogsRepository, 'findOrFail')
      .mockResolvedValue(makeBlog());

    const findPostSpy = jest
      .spyOn(postsRepository, 'findOrFail')
      .mockResolvedValue(post);

    const savePostSpy = jest.spyOn(postsRepository, 'save');

    await expect(
      updatePostForBlogUseCase.execute(command),
    ).rejects.toMatchObject({
      code: DomainExceptionCode.NotFound,
      message: 'Post not found in this blog',
    });

    expect(findBlogSpy).toHaveBeenCalledWith(blogId);
    expect(findPostSpy).toHaveBeenCalledWith(postId);
    expect(post).toMatchObject({
      id: postId,
      blogId: otherBlogId,
      ...originalDetails,
    });
    expect(savePostSpy).not.toHaveBeenCalled();
  });
});
