import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { CommentLikesEntity } from '../domain/entities/comment-likes.entity';
import { In, Repository } from 'typeorm';
import { LikeInfo } from '../api/view-dto/comment.view-dto';
import { LikeStatus } from '../../../../core/enum/like-status';

@Injectable()
export class CommentLikesRepository {
  constructor(
    @InjectRepository(CommentLikesEntity)
    private readonly CommentLikesRepository: Repository<CommentLikesEntity>,
  ) {}

  public async findReaction({
    commentId,
    userId,
  }: {
    commentId: string;
    userId: string;
  }): Promise<CommentLikesEntity | null> {
    return this.CommentLikesRepository.findOne({
      where: { commentId, userId },
    });
  }

  public async save(reaction: CommentLikesEntity): Promise<void> {
    await this.CommentLikesRepository.save(reaction);
  }

  public async deleteReaction(id: string): Promise<void> {
    await this.CommentLikesRepository.delete(id);
  }

  // Загружаем реакции с авторами для всех comments страницы, чтобы посчитать их по каждому comment.
  public async findReactionsByCommentsIds(
    commentIds: string[],
  ): Promise<CommentLikesEntity[]> {
    return this.CommentLikesRepository.find({
      where: { commentId: In(commentIds) },
      relations: { user: true },
    });
  }

  public async buildLikesInfo(
    commentId: string,
    userId?: string,
  ): Promise<LikeInfo> {
    const likesCount = await this.countByCommentIdAndStatus({
      commentId,
      status: LikeStatus.Like,
    });

    const dislikesCount = await this.countByCommentIdAndStatus({
      commentId,
      status: LikeStatus.Dislike,
    });

    // Если комментарий смотрит авторизованный пользователь, ищем его реакцию.
    const reaction = userId
      ? await this.findReaction({ commentId, userId })
      : null;
    // У гостя и у пользователя без реакции myStatus будет None.
    const myStatus = reaction?.status ?? LikeStatus.None;

    return { likesCount, dislikesCount, myStatus };
  }

  // Считаем, сколько пользователей поставили этому комментарию указанную реакцию.
  private async countByCommentIdAndStatus({
    commentId,
    status,
  }: {
    commentId: string;
    status: LikeStatus.Like | LikeStatus.Dislike;
  }): Promise<number> {
    return this.CommentLikesRepository.countBy({ commentId, status });
  }
}
