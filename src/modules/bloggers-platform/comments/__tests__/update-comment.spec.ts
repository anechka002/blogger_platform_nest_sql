import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Test } from '@nestjs/testing';

import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes';
import {
  UpdateCommentCommand,
  UpdateCommentUseCase,
} from '../application/use-cases/update-comment.use-case';
import { Comment } from '../domain/entities/comment.entity';
import { CommentsRepository } from '../infrastructure/comments.repository';

describe('UpdateCommentUseCase', () => {
  let useCase: UpdateCommentUseCase;
  let repository: jest.Mocked<Pick<CommentsRepository, 'findById' | 'save'>>;

  const commentId = 'comment-1';
  const ownerId = 'user-1';
  const originalContent = 'This is the original comment.';
  const updatedContent = 'This is the updated comment.';

  beforeEach(async () => {
    repository = {
      findById: jest.fn<CommentsRepository['findById']>(),
      save: jest.fn<CommentsRepository['save']>(),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        UpdateCommentUseCase,
        { provide: CommentsRepository, useValue: repository },
      ],
    }).compile();

    useCase = moduleRef.get(UpdateCommentUseCase);
  });

  function createComment(): Comment {
    const comment = new Comment();
    comment.id = commentId;
    comment.userId = ownerId;
    comment.postId = 'post-1';
    comment.content = originalContent;
    comment.deletedAt = null;
    return comment;
  }

  it('should update the content when requested by the author', async () => {
    const comment = createComment();
    repository.findById.mockResolvedValue(comment);

    const command = new UpdateCommentCommand(ownerId, commentId, {
      content: updatedContent,
    });

    await expect(useCase.execute(command)).resolves.toBeUndefined();

    expect(repository.findById).toHaveBeenCalledWith(commentId);
    expect(comment.content).toBe(updatedContent);
    expect(repository.save).toHaveBeenCalledTimes(1);
    expect(repository.save).toHaveBeenCalledWith(comment);
  });

  it('should throw NotFound when the comment does not exist', async () => {
    repository.findById.mockResolvedValue(null);

    const command = new UpdateCommentCommand(ownerId, commentId, {
      content: updatedContent,
    });

    await expect(useCase.execute(command)).rejects.toMatchObject({
      code: DomainExceptionCode.NotFound,
    });

    expect(repository.findById).toHaveBeenCalledWith(commentId);
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('should throw Forbidden when another user tries to update the comment', async () => {
    const comment = createComment();
    repository.findById.mockResolvedValue(comment);

    const requesterId = 'user-2';
    const command = new UpdateCommentCommand(requesterId, commentId, {
      content: updatedContent,
    });

    await expect(useCase.execute(command)).rejects.toMatchObject({
      code: DomainExceptionCode.Forbidden,
    });

    expect(comment.content).toBe(originalContent);
    expect(repository.save).not.toHaveBeenCalled();
  });
});
