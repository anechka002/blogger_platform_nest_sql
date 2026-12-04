import { expect, jest } from '@jest/globals';
import { Test, type TestingModule } from '@nestjs/testing';
import { DomainException } from '../../../../core/exceptions/domain-exceptions';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes';
import { PostEntity } from '../../posts/domain/entities/post.entity';
import { PostsRepository } from '../../posts/infrastructure/posts.repository';
import {
  DeletePostForBlogCommand,
  DeletePostForBlogUseCase,
} from '../application/use-cases/delete-post-for-blog.use-case';
import { Blog } from '../domain/entities/blog.entity';
import { BlogsRepository } from '../infrastructure/blogs.repository';

describe('DeletePostForBlogUseCase', () => {
  let deletePostForBlogUseCase: DeletePostForBlogUseCase;
  let blogsRepository: BlogsRepository;
  let postsRepository: PostsRepository;

  const blogId = 'blog-1';
  const postId = 'post-1';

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
      title: 'Test post',
      shortDescription: 'Post description',
      content: 'Post content',
      blogId: ownerBlogId,
    });
    post.id = postId;
    post.deletedAt = null;

    return post;
  }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DeletePostForBlogUseCase,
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
            save: jest.fn().mockResolvedValue(undefined as never),
          },
        },
      ],
    }).compile();

    deletePostForBlogUseCase = module.get(DeletePostForBlogUseCase);
    blogsRepository = module.get(BlogsRepository);
    postsRepository = module.get(PostsRepository);
  });

  it('should mark a post in the requested blog as deleted and save it', async () => {
    const command = new DeletePostForBlogCommand(blogId, postId);
    const post = makePost(blogId);

    const findBlogSpy = jest
      .spyOn(blogsRepository, 'findOrFail')
      .mockResolvedValue(makeBlog());

    const findPostSpy = jest
      .spyOn(postsRepository, 'findOrFail')
      .mockResolvedValue(post);

    const savePostSpy = jest.spyOn(postsRepository, 'save');

    await expect(
      deletePostForBlogUseCase.execute(command),
    ).resolves.toBeUndefined();

    expect(findBlogSpy).toHaveBeenCalledWith(blogId);
    expect(findPostSpy).toHaveBeenCalledWith(postId);
    expect(post.deletedAt).toBeInstanceOf(Date);
    expect(savePostSpy).toHaveBeenCalledTimes(1);
    expect(savePostSpy).toHaveBeenCalledWith(post);
  });

  it('should throw NotFound without looking up the post if the blog does not exist', async () => {
    const command = new DeletePostForBlogCommand(blogId, postId);
    const error = new DomainException({
      code: DomainExceptionCode.NotFound,
      message: 'Blog not found',
    });

    const findBlogSpy = jest
      .spyOn(blogsRepository, 'findOrFail')
      .mockRejectedValue(error);

    const findPostSpy = jest.spyOn(postsRepository, 'findOrFail');
    const savePostSpy = jest.spyOn(postsRepository, 'save');

    await expect(deletePostForBlogUseCase.execute(command)).rejects.toBe(error);

    expect(findBlogSpy).toHaveBeenCalledWith(blogId);
    expect(findPostSpy).not.toHaveBeenCalled();
    expect(savePostSpy).not.toHaveBeenCalled();
  });

  it('should throw NotFound and not save if the post does not exist', async () => {
    const command = new DeletePostForBlogCommand(blogId, postId);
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

    await expect(deletePostForBlogUseCase.execute(command)).rejects.toBe(error);

    expect(findBlogSpy).toHaveBeenCalledWith(blogId);
    expect(findPostSpy).toHaveBeenCalledWith(postId);
    expect(savePostSpy).not.toHaveBeenCalled();
  });

  it('should throw NotFound and leave the post unchanged if it belongs to another blog', async () => {
    const command = new DeletePostForBlogCommand(blogId, postId);
    const post = makePost('blog-2');

    const findBlogSpy = jest
      .spyOn(blogsRepository, 'findOrFail')
      .mockResolvedValue(makeBlog());

    const findPostSpy = jest
      .spyOn(postsRepository, 'findOrFail')
      .mockResolvedValue(post);

    const savePostSpy = jest.spyOn(postsRepository, 'save');

    await expect(
      deletePostForBlogUseCase.execute(command),
    ).rejects.toMatchObject({
      code: DomainExceptionCode.NotFound,
      message: 'Post not found in this blog',
    });

    expect(findBlogSpy).toHaveBeenCalledWith(blogId);
    expect(findPostSpy).toHaveBeenCalledWith(postId);
    expect(post.deletedAt).toBeNull();
    expect(savePostSpy).not.toHaveBeenCalled();
  });
});
