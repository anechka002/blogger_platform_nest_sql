import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Comment } from '../../domain/entities/comment.entity';
import { DomainException } from '../../../../../core/exceptions/domain-exceptions';
import { DomainExceptionCode } from '../../../../../core/exceptions/domain-exception-codes';
import { GetCommentsQueryParams } from '../../api/input-dto/get-comments-query-params.input-dto';
import { CommentLikesRepository } from '../comment-like.repository';
import { LikeInfo } from '../../api/view-dto/comment.view-dto';
import { LikeStatus } from '../../../../../core/enum/like-status';

type CommentWithLikes = {
  comment: Comment;
  likesInfo: LikeInfo;
};

@Injectable()
export class CommentsQueryRepository {
  constructor(
    @InjectRepository(Comment)
    private readonly commentRepository: Repository<Comment>,
    private readonly commentLikesRepository: CommentLikesRepository,
  ) {}

  public async getByIdOrFail(
    id: string,
    userId?: string,
  ): Promise<{ comment: Comment; likesInfo: LikeInfo }> {
    const comment = await this.commentRepository.findOne({
      where: { id },
      relations: { user: true },
    });

    if (!comment) {
      throw new DomainException({
        code: DomainExceptionCode.NotFound,
        message: 'Comment not found',
      });
    }

    const likesInfo = await this.commentLikesRepository.buildLikesInfo(
      comment.id,
      userId,
    );

    return { comment, likesInfo };
  }

  // Получаем страницу неудалённых комментариев и логины их авторов.
  public async findCommentsByPostId({
    postId,
    filter,
    userId,
  }: {
    postId: string;
    filter: GetCommentsQueryParams;
    userId?: string;
  }): Promise<{ comments: CommentWithLikes[]; totalCount: number }> {
    const query = this.commentRepository
      .createQueryBuilder('c')
      .innerJoinAndSelect('c.user', 'user')
      .where('c.postId = :postId', { postId });

    // Считаем все комментарии поста до пагинации.
    const totalCount = await query.getCount();

    // HTTP принимает asc/desc, а TypeORM ожидает ASC/DESC.
    const sortDirection = filter.sortDirection.toUpperCase() as 'ASC' | 'DESC';

    query
      .orderBy(`c.${filter.sortBy}`, sortDirection)
      .take(filter.pageSize)
      .skip(filter.calculateSkip());

    // Выполняем запрос и получаем массив comments текущей страницы.
    const comments = await query.getMany();

    const commentIds = comments.map((comment) => comment.id);
    const reactions =
      await this.commentLikesRepository.findReactionsByCommentsIds(commentIds);

    const commentWithLikes: CommentWithLikes[] = [];

    for (const comment of comments) {
      const likes = reactions.filter(
        (reaction) =>
          reaction.commentId === comment.id &&
          reaction.status === LikeStatus.Like,
      );

      const dislikes = reactions.filter(
        (reaction) =>
          reaction.commentId === comment.id &&
          reaction.status === LikeStatus.Dislike,
      );

      const myReaction = reactions.find(
        (reaction) =>
          reaction.commentId === comment.id && reaction.userId === userId,
      );

      const likesInfo: LikeInfo = {
        likesCount: likes.length,
        dislikesCount: dislikes.length,
        myStatus: myReaction?.status ?? LikeStatus.None,
      };

      commentWithLikes.push({ comment, likesInfo });
    }

    return { comments: commentWithLikes, totalCount };
  }
}
