import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { UsersExternalQueryRepository } from '../../../../user-accounts/users/infrastructure/external-query/users.external-query-repository';
import { CommentDto } from '../../../comments/dto/comment.dto';
import { PostsQueryRepository } from '../../infrastructure/query/posts.query-repository';
import { Comment } from '../../../comments/domain/entities/comment.entity';
import { CommentsRepository } from '../../../comments/infrastructure/comments.repository';

export class CreateCommentForPostCommand {
  constructor(
    public userId: string,
    public postId: string,
    public dto: CommentDto,
  ) {}
}

@CommandHandler(CreateCommentForPostCommand)
export class CreateCommentForPostUseCase implements ICommandHandler<CreateCommentForPostCommand> {
  constructor(
    private readonly usersExternalQueryRepository: UsersExternalQueryRepository,
    private readonly postsQueryRepository: PostsQueryRepository,
    private readonly commentsRepository: CommentsRepository,
  ) {}
  async execute({
    userId,
    postId,
    dto,
  }: CreateCommentForPostCommand): Promise<string> {
    // Проверяем существование пользователя и поста.
    const user =
      await this.usersExternalQueryRepository.getByIdOrNotFoundFail(userId);

    const post = await this.postsQueryRepository.getByIdOrFail(postId);

    const comment = Comment.createComment({
      userId: user.id,
      postId: post.id,
      content: dto.content,
    });

    return await this.commentsRepository.createComment(comment);
  }
}
