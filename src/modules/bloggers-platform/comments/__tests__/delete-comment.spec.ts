import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Test } from '@nestjs/testing';

import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes';
import {
  DeleteCommentCommand,
  DeleteCommentUseCase,
} from '../application/use-cases/delete-comment.use-case';
import { Comment } from '../domain/entities/comment.entity';
import { CommentsRepository } from '../infrastructure/comments.repository';

describe('DeleteCommentUseCase', () => {
  let useCase: DeleteCommentUseCase;
  let repository: jest.Mocked<Pick<CommentsRepository, 'findById' | 'save'>>;

  const commentId = 'comment-1';
  const ownerId = 'user-1';

  beforeEach(async () => {
    repository = {
      findById: jest.fn<CommentsRepository['findById']>(),
      save: jest.fn<CommentsRepository['save']>(),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        DeleteCommentUseCase,
        { provide: CommentsRepository, useValue: repository },
      ],
    }).compile();

    useCase = moduleRef.get(DeleteCommentUseCase);
  });

  function createComment(): Comment {
    const comment = new Comment();
    comment.id = commentId;
    comment.userId = ownerId;
    comment.deletedAt = null;
    return comment;
  }

  it('should soft-delete a comment when requested by its author', async () => {
    const comment = createComment();
    repository.findById.mockResolvedValue(comment);

    const command = new DeleteCommentCommand(ownerId, commentId);
    await useCase.execute(command);

    expect(repository.findById).toHaveBeenCalledWith(commentId);
    expect(comment.deletedAt).toBeInstanceOf(Date);
    expect(repository.save).toHaveBeenCalledTimes(1);
    expect(repository.save).toHaveBeenCalledWith(comment);
  });

  it('should throw NotFound when the comment does not exist', async () => {
    repository.findById.mockResolvedValue(null);

    const command = new DeleteCommentCommand(ownerId, commentId);

    await expect(useCase.execute(command)).rejects.toMatchObject({
      code: DomainExceptionCode.NotFound,
    });

    expect(repository.findById).toHaveBeenCalledWith(commentId);
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('should throw Forbidden when another user tries to delete the comment', async () => {
    const comment = createComment();
    repository.findById.mockResolvedValue(comment);

    const requesterId = 'user-2';
    const command = new DeleteCommentCommand(requesterId, commentId);

    await expect(useCase.execute(command)).rejects.toMatchObject({
      code: DomainExceptionCode.Forbidden,
    });

    expect(comment.deletedAt).toBeNull();
    expect(repository.save).not.toHaveBeenCalled();
  });
});
