import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Test } from '@nestjs/testing';

import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes';
import { DomainException } from '../../../../core/exceptions/domain-exceptions';
import { UsersExternalQueryRepository } from '../../../user-accounts/users/infrastructure/external-query/users.external-query-repository';
import { Comment } from '../../comments/domain/entities/comment.entity';
import { CommentsRepository } from '../../comments/infrastructure/comments.repository';
import {
  CreateCommentForPostCommand,
  CreateCommentForPostUseCase,
} from '../application/use-cases/create-comment-for-post.use-case';
import { PostEntity } from '../domain/entities/post.entity';
import { PostsQueryRepository } from '../infrastructure/query/posts.query-repository';

describe('CreateCommentForPostUseCase', () => {
  let useCase: CreateCommentForPostUseCase;

  let usersRepository: jest.Mocked<
    Pick<UsersExternalQueryRepository, 'getByIdOrNotFoundFail'>
  >;
  let postsRepository: jest.Mocked<Pick<PostsQueryRepository, 'getByIdOrFail'>>;
  let commentsRepository: jest.Mocked<
    Pick<CommentsRepository, 'createComment'>
  >;

  const userId = 'user-1';
  const postId = 'post-1';
  const commentId = 'comment-1';
  const content = 'This is a comment for the post.';

  const user = {
    id: userId,
    login: 'testuser',
    email: 'test@example.com',
    createdAt: new Date(),
    isEmailConfirmed: true,
  };

  function createCommand(): CreateCommentForPostCommand {
    return new CreateCommentForPostCommand(userId, postId, { content });
  }

  beforeEach(async () => {
    usersRepository = {
      getByIdOrNotFoundFail:
        jest.fn<UsersExternalQueryRepository['getByIdOrNotFoundFail']>(),
    };
    postsRepository = {
      getByIdOrFail: jest.fn<PostsQueryRepository['getByIdOrFail']>(),
    };
    commentsRepository = {
      createComment: jest.fn<CommentsRepository['createComment']>(),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        CreateCommentForPostUseCase,
        { provide: UsersExternalQueryRepository, useValue: usersRepository },
        { provide: PostsQueryRepository, useValue: postsRepository },
        { provide: CommentsRepository, useValue: commentsRepository },
      ],
    }).compile();

    useCase = moduleRef.get(CreateCommentForPostUseCase);
  });

  it('should create a comment for an existing post and return its id', async () => {
    const post = new PostEntity();
    post.id = postId;

    usersRepository.getByIdOrNotFoundFail.mockResolvedValue(user);
    postsRepository.getByIdOrFail.mockResolvedValue(post);
    commentsRepository.createComment.mockResolvedValue(commentId);

    const result = await useCase.execute(createCommand());

    expect(usersRepository.getByIdOrNotFoundFail).toHaveBeenCalledWith(userId);
    expect(postsRepository.getByIdOrFail).toHaveBeenCalledWith(postId);
    expect(commentsRepository.createComment).toHaveBeenCalledTimes(1);

    // Первый аргумент, с которым use case вызвал репозиторий.
    const [comment] = commentsRepository.createComment.mock.calls[0];
    expect(comment).toBeInstanceOf(Comment);
    expect(comment).toMatchObject({ userId, postId, content });
    expect(result).toBe(commentId);
  });

  it('should throw NotFound if the user does not exist', async () => {
    const error = new DomainException({
      code: DomainExceptionCode.NotFound,
      message: 'User Not Found',
    });
    usersRepository.getByIdOrNotFoundFail.mockRejectedValue(error);

    await expect(useCase.execute(createCommand())).rejects.toBe(error);

    expect(usersRepository.getByIdOrNotFoundFail).toHaveBeenCalledWith(userId);
    expect(postsRepository.getByIdOrFail).not.toHaveBeenCalled();
    expect(commentsRepository.createComment).not.toHaveBeenCalled();
  });

  it('should throw NotFound if the post does not exist', async () => {
    const error = new DomainException({
      code: DomainExceptionCode.NotFound,
      message: 'Post Not Found',
    });
    usersRepository.getByIdOrNotFoundFail.mockResolvedValue(user);
    postsRepository.getByIdOrFail.mockRejectedValue(error);

    await expect(useCase.execute(createCommand())).rejects.toBe(error);

    expect(usersRepository.getByIdOrNotFoundFail).toHaveBeenCalledWith(userId);
    expect(postsRepository.getByIdOrFail).toHaveBeenCalledWith(postId);
    expect(commentsRepository.createComment).not.toHaveBeenCalled();
  });
});
