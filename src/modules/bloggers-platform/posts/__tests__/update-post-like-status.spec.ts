import { Test, TestingModule } from '@nestjs/testing';
import { expect, jest } from '@jest/globals';
import {
  UpdatePostLikeStatusCommand,
  UpdatePostLikeStatusUseCase,
} from '../application/use-cases/update-post-like-status.use-case';
import { PostsRepository } from '../infrastructure/posts.repository';
import { PostLikesRepository } from '../infrastructure/post-like.repository';
import { UsersExternalQueryRepository } from '../../../user-accounts/users/infrastructure/external-query/users.external-query-repository';
import { PostLikesEntity } from '../domain/entities/post-likes.entity';
import { PostEntity } from '../domain/entities/post.entity';
import { LikeStatusDto } from '../../../../core/dto/like-status.dto';
import { LikeStatus } from '../../../../core/enum/like-status';
import { DomainException } from '../../../../core/exceptions/domain-exceptions';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes';

describe('UpdatePostLikeStatusUseCase', () => {
  let updatePostLikeStatusUseCase: UpdatePostLikeStatusUseCase;
  let postsRepository: PostsRepository;
  let postLikesRepository: PostLikesRepository;
  let usersExternalQueryRepository: UsersExternalQueryRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        // Nest создаст экземпляр use case.
        UpdatePostLikeStatusUseCase,

        // Вместо настоящего репозитория передаст эту заглушку.
        {
          provide: PostsRepository,
          useValue: {
            findOrFail: jest.fn(), // создание заглушки
          },
        },
        {
          provide: UsersExternalQueryRepository,
          useValue: {
            getByIdOrNotFoundFail: jest.fn(), // создание заглушки
          },
        },
        {
          provide: PostLikesRepository,
          useValue: {
            findReaction: jest.fn(), // создание заглушки
            save: jest.fn(), // создание заглушки
            deleteReaction: jest.fn(), // создание заглушки
          },
        },
      ],
    }).compile(); // собирает описанный тестовый модуль

    // Получаем use case и ту же заглушку, которая передана ему.
    updatePostLikeStatusUseCase = module.get<UpdatePostLikeStatusUseCase>(
      UpdatePostLikeStatusUseCase,
    );
    postsRepository = module.get<PostsRepository>(PostsRepository);
    postLikesRepository = module.get<PostLikesRepository>(PostLikesRepository);
    usersExternalQueryRepository = module.get<UsersExternalQueryRepository>(
      UsersExternalQueryRepository,
    );
  });

  it('should create a Like reaction when the user has no reaction yet', async () => {
    const userId = 'userId-1';
    const postId = 'postId-1';
    const blogId = 'blogId-1';
    const dto: LikeStatusDto = { likeStatus: LikeStatus.Like };

    const command = new UpdatePostLikeStatusCommand(userId, postId, dto);

    const findPostSpy = jest
      .spyOn(postsRepository, 'findOrFail')
      .mockResolvedValue(
        Object.assign(new PostEntity(), { id: postId, blogId }),
      );

    const findUserSpy = jest
      .spyOn(usersExternalQueryRepository, 'getByIdOrNotFoundFail')
      .mockResolvedValue({
        id: userId,
        login: 'testuser',
        email: 'test@example.com',
        createdAt: new Date(),
        isEmailConfirmed: true,
      });

    const findReactionSpy = jest
      .spyOn(postLikesRepository, 'findReaction')
      .mockResolvedValue(null);

    const saveSpy = jest
      .spyOn(postLikesRepository, 'save')
      .mockResolvedValue(undefined);

    const result = await updatePostLikeStatusUseCase.execute(command);

    expect(result).toBeUndefined();
    expect(findPostSpy).toHaveBeenCalledTimes(1);
    expect(findPostSpy).toHaveBeenCalledWith(postId);
    expect(findUserSpy).toHaveBeenCalledTimes(1);
    expect(findUserSpy).toHaveBeenCalledWith(userId);
    expect(findReactionSpy).toHaveBeenCalledTimes(1);
    expect(findReactionSpy).toHaveBeenCalledWith({ postId, userId });
    expect(saveSpy).toHaveBeenCalledTimes(1);
    const [savedReaction] = saveSpy.mock.calls[0];
    expect(savedReaction).toBeInstanceOf(PostLikesEntity);
    expect(savedReaction).toMatchObject({
      postId,
      userId,
      status: LikeStatus.Like,
    });
  });

  it('should update an existing Like reaction to Dislike', async () => {
    const userId = 'userId-1';
    const postId = 'postId-1';
    const blogId = 'blogId-1';
    const dto: LikeStatusDto = { likeStatus: LikeStatus.Dislike };
    const postLikeId = 'postLikeId-1';

    const command = new UpdatePostLikeStatusCommand(userId, postId, dto);

    const findPostSpy = jest
      .spyOn(postsRepository, 'findOrFail')
      .mockResolvedValue(
        Object.assign(new PostEntity(), { id: postId, blogId }),
      );

    const findUserSpy = jest
      .spyOn(usersExternalQueryRepository, 'getByIdOrNotFoundFail')
      .mockResolvedValue({
        id: userId,
        login: 'testuser',
        email: 'test@example.com',
        createdAt: new Date(),
        isEmailConfirmed: true,
      });

    const reaction = PostLikesEntity.createReaction({
      postId,
      userId,
      status: LikeStatus.Like,
    });
    reaction.id = postLikeId;

    const findReactionSpy = jest
      .spyOn(postLikesRepository, 'findReaction')
      .mockResolvedValue(reaction);

    const saveSpy = jest
      .spyOn(postLikesRepository, 'save')
      .mockResolvedValue(undefined);
    const deleteReactionSpy = jest.spyOn(postLikesRepository, 'deleteReaction');

    const result = await updatePostLikeStatusUseCase.execute(command);

    expect(result).toBeUndefined();
    expect(findPostSpy).toHaveBeenCalledTimes(1);
    expect(findPostSpy).toHaveBeenCalledWith(postId);
    expect(findUserSpy).toHaveBeenCalledTimes(1);
    expect(findUserSpy).toHaveBeenCalledWith(userId);
    expect(findReactionSpy).toHaveBeenCalledTimes(1);
    expect(findReactionSpy).toHaveBeenCalledWith({ postId, userId });
    expect(saveSpy).toHaveBeenCalledTimes(1);
    expect(reaction.status).toBe(LikeStatus.Dislike);
    expect(saveSpy.mock.calls[0][0]).toBe(reaction);
    expect(deleteReactionSpy).not.toHaveBeenCalled();
  });

  it('should delete an existing Like reaction when the new status is None', async () => {
    const userId = 'userId-1';
    const postId = 'postId-1';
    const blogId = 'blogId-1';
    const dto: LikeStatusDto = { likeStatus: LikeStatus.None };
    const postLikeId = 'postLikeId-1';

    const command = new UpdatePostLikeStatusCommand(userId, postId, dto);

    const findPostSpy = jest
      .spyOn(postsRepository, 'findOrFail')
      .mockResolvedValue(
        Object.assign(new PostEntity(), { id: postId, blogId }),
      );

    const findUserSpy = jest
      .spyOn(usersExternalQueryRepository, 'getByIdOrNotFoundFail')
      .mockResolvedValue({
        id: userId,
        login: 'testuser',
        email: 'test@example.com',
        createdAt: new Date(),
        isEmailConfirmed: true,
      });

    const reaction = PostLikesEntity.createReaction({
      postId,
      userId,
      status: LikeStatus.Like,
    });
    reaction.id = postLikeId;

    const findReactionSpy = jest
      .spyOn(postLikesRepository, 'findReaction')
      .mockResolvedValue(reaction);

    const saveSpy = jest.spyOn(postLikesRepository, 'save');
    const deleteReactionSpy = jest.spyOn(postLikesRepository, 'deleteReaction');

    const result = await updatePostLikeStatusUseCase.execute(command);

    expect(result).toBeUndefined();
    expect(findPostSpy).toHaveBeenCalledTimes(1);
    expect(findPostSpy).toHaveBeenCalledWith(postId);
    expect(findUserSpy).toHaveBeenCalledTimes(1);
    expect(findUserSpy).toHaveBeenCalledWith(userId);
    expect(findReactionSpy).toHaveBeenCalledTimes(1);
    expect(findReactionSpy).toHaveBeenCalledWith({ postId, userId });
    expect(deleteReactionSpy).toHaveBeenCalledTimes(1);
    expect(deleteReactionSpy).toHaveBeenCalledWith(postLikeId);
    expect(saveSpy).not.toHaveBeenCalled();
  });

  it('should not change the reaction when the status is already Like', async () => {
    const userId = 'userId-1';
    const postId = 'postId-1';
    const blogId = 'blogId-1';
    const dto: LikeStatusDto = { likeStatus: LikeStatus.Like };
    const postLikeId = 'postLikeId-1';

    const command = new UpdatePostLikeStatusCommand(userId, postId, dto);

    const findPostSpy = jest
      .spyOn(postsRepository, 'findOrFail')
      .mockResolvedValue(
        Object.assign(new PostEntity(), { id: postId, blogId }),
      );

    const findUserSpy = jest
      .spyOn(usersExternalQueryRepository, 'getByIdOrNotFoundFail')
      .mockResolvedValue({
        id: userId,
        login: 'testuser',
        email: 'test@example.com',
        createdAt: new Date(),
        isEmailConfirmed: true,
      });

    const reaction = PostLikesEntity.createReaction({
      postId,
      userId,
      status: LikeStatus.Like,
    });
    reaction.id = postLikeId;

    const findReactionSpy = jest
      .spyOn(postLikesRepository, 'findReaction')
      .mockResolvedValue(reaction);

    const saveSpy = jest.spyOn(postLikesRepository, 'save');
    const deleteReactionSpy = jest.spyOn(postLikesRepository, 'deleteReaction');

    const result = await updatePostLikeStatusUseCase.execute(command);

    expect(result).toBeUndefined();
    expect(findPostSpy).toHaveBeenCalledTimes(1);
    expect(findPostSpy).toHaveBeenCalledWith(postId);
    expect(findUserSpy).toHaveBeenCalledTimes(1);
    expect(findUserSpy).toHaveBeenCalledWith(userId);
    expect(findReactionSpy).toHaveBeenCalledTimes(1);
    expect(findReactionSpy).toHaveBeenCalledWith({ postId, userId });
    expect(saveSpy).not.toHaveBeenCalled();
    expect(deleteReactionSpy).not.toHaveBeenCalled();
  });

  it('should do nothing when no reaction exists and the requested status is None', async () => {
    const userId = 'userId-1';
    const postId = 'postId-1';
    const blogId = 'blogId-1';
    const dto: LikeStatusDto = { likeStatus: LikeStatus.None };

    const command = new UpdatePostLikeStatusCommand(userId, postId, dto);

    const findPostSpy = jest
      .spyOn(postsRepository, 'findOrFail')
      .mockResolvedValue(
        Object.assign(new PostEntity(), { id: postId, blogId }),
      );

    const findUserSpy = jest
      .spyOn(usersExternalQueryRepository, 'getByIdOrNotFoundFail')
      .mockResolvedValue({
        id: userId,
        login: 'testuser',
        email: 'test@example.com',
        createdAt: new Date(),
        isEmailConfirmed: true,
      });

    const findReactionSpy = jest
      .spyOn(postLikesRepository, 'findReaction')
      .mockResolvedValue(null);

    const saveSpy = jest.spyOn(postLikesRepository, 'save');
    const deleteReactionSpy = jest.spyOn(postLikesRepository, 'deleteReaction');

    const result = await updatePostLikeStatusUseCase.execute(command);

    expect(result).toBeUndefined();
    expect(findPostSpy).toHaveBeenCalledTimes(1);
    expect(findPostSpy).toHaveBeenCalledWith(postId);
    expect(findUserSpy).toHaveBeenCalledTimes(1);
    expect(findUserSpy).toHaveBeenCalledWith(userId);
    expect(findReactionSpy).toHaveBeenCalledTimes(1);
    expect(findReactionSpy).toHaveBeenCalledWith({ postId, userId });
    expect(saveSpy).not.toHaveBeenCalled();
    expect(deleteReactionSpy).not.toHaveBeenCalled();
  });

  it('should throw NotFound and not change the reaction when the post does not exist', async () => {
    const userId = 'userId-1';
    const postId = 'postId-1';
    const dto: LikeStatusDto = { likeStatus: LikeStatus.Like };

    const error = new DomainException({
      code: DomainExceptionCode.NotFound,
      message: 'Post Not Found',
    });

    const command = new UpdatePostLikeStatusCommand(userId, postId, dto);

    const findPostSpy = jest
      .spyOn(postsRepository, 'findOrFail')
      .mockRejectedValue(error);

    const findUserSpy = jest.spyOn(
      usersExternalQueryRepository,
      'getByIdOrNotFoundFail',
    );

    const findReactionSpy = jest.spyOn(postLikesRepository, 'findReaction');

    const saveSpy = jest.spyOn(postLikesRepository, 'save');
    const deleteReactionSpy = jest.spyOn(postLikesRepository, 'deleteReaction');

    await expect(updatePostLikeStatusUseCase.execute(command)).rejects.toBe(
      error,
    );

    expect(findPostSpy).toHaveBeenCalledWith(postId);
    expect(findUserSpy).not.toHaveBeenCalled();
    expect(findReactionSpy).not.toHaveBeenCalled();
    expect(saveSpy).not.toHaveBeenCalled();
    expect(deleteReactionSpy).not.toHaveBeenCalled();
  });

  it('should throw NotFound and not change the reaction when the user does not exist', async () => {
    const userId = 'userId-1';
    const postId = 'postId-1';
    const blogId = 'blogId-1';
    const dto: LikeStatusDto = { likeStatus: LikeStatus.Like };

    const error = new DomainException({
      code: DomainExceptionCode.NotFound,
      message: 'User Not Found',
    });

    const command = new UpdatePostLikeStatusCommand(userId, postId, dto);

    const findPostSpy = jest
      .spyOn(postsRepository, 'findOrFail')
      .mockResolvedValue(
        Object.assign(new PostEntity(), { id: postId, blogId }),
      );

    const findUserSpy = jest
      .spyOn(usersExternalQueryRepository, 'getByIdOrNotFoundFail')
      .mockRejectedValue(error);

    const findReactionSpy = jest.spyOn(postLikesRepository, 'findReaction');

    const saveSpy = jest.spyOn(postLikesRepository, 'save');
    const deleteReactionSpy = jest.spyOn(postLikesRepository, 'deleteReaction');

    await expect(updatePostLikeStatusUseCase.execute(command)).rejects.toBe(
      error,
    );

    expect(findPostSpy).toHaveBeenCalledTimes(1);
    expect(findPostSpy).toHaveBeenCalledWith(postId);
    expect(findUserSpy).toHaveBeenCalledTimes(1);
    expect(findUserSpy).toHaveBeenCalledWith(userId);
    expect(findReactionSpy).not.toHaveBeenCalled();
    expect(saveSpy).not.toHaveBeenCalled();
    expect(deleteReactionSpy).not.toHaveBeenCalled();
  });
});
