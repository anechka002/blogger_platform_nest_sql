import { Injectable } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Comment } from '../../domain/entities/comment.entity';
import { DomainException } from '../../../../../core/exceptions/domain-exceptions';
import { DomainExceptionCode } from '../../../../../core/exceptions/domain-exception-codes';
import { GetPostsQueryParams } from '../../../posts/api/input-dto/get-posts-query-params.input-dto';
import { GetCommentsQueryParams } from '../../api/input-dto/get-comments-query-params.input-dto';

@Injectable()
export class CommentsQueryRepository {
  constructor(
    @InjectDataSource() protected dataSource: DataSource,
    @InjectRepository(Comment)
    private readonly commentRepository: Repository<Comment>,
  ) {}

  public async getByIdOrFail(id: string, userId?: string): Promise<Comment> {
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

    return comment;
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
  }): Promise<{ comments: Comment[]; totalCount: number }> {
    const query = this.commentRepository
      .createQueryBuilder('c')
      .innerJoinAndSelect('c.user', 'user')
      .where('c.postId = :postId', { postId });

    const totalCount = await query.getCount();

    // HTTP принимает asc/desc, а TypeORM ожидает ASC/DESC.
    const sortDirection = filter.sortDirection.toUpperCase() as 'ASC' | 'DESC';

    query
      .orderBy(`c.${filter.sortBy}`, sortDirection)
      .take(filter.pageSize)
      .skip(filter.calculateSkip());

    const comments = await query.getMany();

    return { comments, totalCount };
  }

  // async getByIdOrNotFoundFail(
  //   id: string,
  //   userId?: string,
  // ): Promise<CommentViewDto> {
  //   const comment = await this.CommentModel.findOne({
  //     _id: id,
  //     deletedAt: null,
  //   });
  //
  //   if (!comment) {
  //     throw new NotFoundException('Comment not found');
  //   }
  //
  //   // Если пользователь авторизован,
  //   // ищем его реакцию на комментарий.
  //   const userReaction = userId
  //     ? await this.CommentLikeModel.findOne({
  //         comment_id: id,
  //         user_id: userId,
  //       })
  //     : null;
  //
  //   const myStatus = userReaction?.status ?? LikeStatus.None;
  //
  //   return CommentViewDto.mapToView(comment, myStatus);
  // }

  // async findCommentsByPostId(
  //   postId: string,
  //   query: GetPostsQueryParams,
  //   userId?: string,
  // ): Promise<PaginationViewDto<CommentViewDto>> {
  //   const filter: QueryFilter<Post> = {
  //     postId,
  //     deletedAt: null,
  //   };
  //   const comments = await this.CommentModel.find(filter)
  //     .skip(query.calculateSkip())
  //     .sort({ [query.sortBy]: query.sortDirection })
  //     .limit(query.pageSize);
  //
  //   const totalCount = await this.CommentModel.countDocuments(filter);
  //
  //   const commentsIds = comments.map((comment) => comment._id.toString());
  //
  //   const userReactions = userId
  //     ? await this.CommentLikeModel.find({
  //         comment_id: { $in: commentsIds },
  //         user_id: userId,
  //       })
  //     : [];
  //
  //   const items = comments.map((comment) => {
  //     const commentId = comment.id.toString();
  //
  //     // Если пользователь авторизован,
  //     // ищем его реакцию на комментарий.
  //     const userReaction = userReactions.find(
  //       (reaction) => reaction.comment_id === commentId,
  //     );
  //
  //     const myStatus = userReaction?.status ?? LikeStatus.None;
  //
  //     return CommentViewDto.mapToView(comment, myStatus);
  //   });
  //
  //   return PaginationViewDto.mapToView({
  //     items,
  //     totalCount,
  //     page: query.pageNumber,
  //     pageSize: query.pageSize,
  //   });
  // }
}
