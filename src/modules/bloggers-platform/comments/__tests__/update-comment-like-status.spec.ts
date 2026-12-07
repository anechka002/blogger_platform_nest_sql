import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Test } from '@nestjs/testing';

import { LikeStatus } from '../../../../core/enum/like-status';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes';
import {
  UpdateLikeStatusCommand,
  UpdateLikeStatusUseCase,
} from '../application/use-cases/update-like-status.use-case';
import { Comment } from '../domain/entities/comment.entity';
import { CommentsRepository } from '../infrastructure/comments.repository';
import { CommentLikesRepository } from '../infrastructure/comment-like.repository';
import { CommentLikesEntity } from '../domain/entities/comment-likes.entity';

describe('UpdateLikeStatusUseCase', () => {
  let useCase: UpdateLikeStatusUseCase;

  let commentsRepository: jest.Mocked<Pick<CommentsRepository, 'findById'>>;

  let likesRepository: jest.Mocked<
    Pick<CommentLikesRepository, 'findReaction' | 'save' | 'deleteReaction'>
  >;

  const commentId = 'comment-1';
  const userId = 'user-1';
  const reactionId = 'reaction-1';

  function createCommand(likeStatus: LikeStatus): UpdateLikeStatusCommand {
    return new UpdateLikeStatusCommand(userId, commentId, { likeStatus });
  }

  // Имитируем существующую реакцию, которую репозиторий загрузил из базы.
  function existingLike(): CommentLikesEntity {
    const reaction = new CommentLikesEntity();
    reaction.id = reactionId;
    reaction.commentId = commentId;
    reaction.userId = userId;
    reaction.status = LikeStatus.Like;
    return reaction;
  }

  beforeEach(async () => {
    commentsRepository = {
      findById: jest.fn<CommentsRepository['findById']>(),
    };

    likesRepository = {
      findReaction: jest.fn<CommentLikesRepository['findReaction']>(),
      save: jest.fn<CommentLikesRepository['save']>(),
      deleteReaction: jest.fn<CommentLikesRepository['deleteReaction']>(),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        UpdateLikeStatusUseCase,
        { provide: CommentsRepository, useValue: commentsRepository },
        { provide: CommentLikesRepository, useValue: likesRepository },
      ],
    }).compile();

    useCase = moduleRef.get(UpdateLikeStatusUseCase);

    // По умолчанию комментарий существует. В тесте на NotFound вернём null.
    const comment = new Comment();
    comment.id = commentId;
    comment.userId = 'comment-author';
    comment.deletedAt = null;
    commentsRepository.findById.mockResolvedValue(comment);
  });

  it('None → Like: should create and save a new reaction', async () => {
    likesRepository.findReaction.mockResolvedValue(null);

    await expect(
      useCase.execute(createCommand(LikeStatus.Like)),
    ).resolves.toBeUndefined();

    expect(commentsRepository.findById).toHaveBeenCalledWith(commentId);
    expect(likesRepository.findReaction).toHaveBeenCalledWith({
      commentId,
      userId,
    });

    expect(likesRepository.save).toHaveBeenCalledTimes(1);

    // Проверяем сущность, которую use case передал в save(reaction).
    const [savedReaction] = likesRepository.save.mock.calls[0];
    expect(savedReaction).toBeInstanceOf(CommentLikesEntity);
    expect(savedReaction).toMatchObject({
      commentId,
      userId,
      status: LikeStatus.Like,
    });

    expect(likesRepository.deleteReaction).not.toHaveBeenCalled();
  });

  it('Like → Dislike: should change and save the existing reaction', async () => {
    const reaction = existingLike();
    likesRepository.findReaction.mockResolvedValue(reaction);

    await useCase.execute(createCommand(LikeStatus.Dislike));

    expect(reaction.status).toBe(LikeStatus.Dislike);
    expect(likesRepository.save).toHaveBeenCalledTimes(1);

    const [savedReaction] = likesRepository.save.mock.calls[0];
    expect(savedReaction).toBe(reaction);
    expect(likesRepository.deleteReaction).not.toHaveBeenCalled();
  });

  it('Like → None: should delete the existing reaction by its id', async () => {
    const reaction = existingLike();
    likesRepository.findReaction.mockResolvedValue(reaction);

    await useCase.execute(createCommand(LikeStatus.None));

    expect(likesRepository.deleteReaction).toHaveBeenCalledTimes(1);
    expect(likesRepository.deleteReaction).toHaveBeenCalledWith(reaction.id);
    expect(likesRepository.save).not.toHaveBeenCalled();
  });

  it('Like → Like: should keep the existing reaction without saving it', async () => {
    const reaction = existingLike();
    likesRepository.findReaction.mockResolvedValue(reaction);

    await useCase.execute(createCommand(LikeStatus.Like));

    expect(likesRepository.findReaction).toHaveBeenCalledWith({
      commentId,
      userId,
    });
    expect(reaction.status).toBe(LikeStatus.Like);
    expect(likesRepository.save).not.toHaveBeenCalled();
    expect(likesRepository.deleteReaction).not.toHaveBeenCalled();
  });

  it('None → None: should do nothing when there is no reaction to remove', async () => {
    likesRepository.findReaction.mockResolvedValue(null);

    await useCase.execute(createCommand(LikeStatus.None));

    expect(likesRepository.findReaction).toHaveBeenCalledWith({
      commentId,
      userId,
    });
    expect(likesRepository.save).not.toHaveBeenCalled();
    expect(likesRepository.deleteReaction).not.toHaveBeenCalled();
  });

  it('should throw NotFound when the comment does not exist', async () => {
    commentsRepository.findById.mockResolvedValue(null);

    await expect(
      useCase.execute(createCommand(LikeStatus.Like)),
    ).rejects.toMatchObject({
      code: DomainExceptionCode.NotFound,
    });

    expect(commentsRepository.findById).toHaveBeenCalledWith(commentId);
    expect(likesRepository.findReaction).not.toHaveBeenCalled();
    expect(likesRepository.save).not.toHaveBeenCalled();
    expect(likesRepository.deleteReaction).not.toHaveBeenCalled();
  });
});
