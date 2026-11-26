import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { UsersExternalQueryRepository } from '../../../../user-accounts/users/infrastructure/external-query/users.external-query-repository';
import { CommentDto } from '../../../comments/dto/comment.dto';
import { CommentsSqlRepository } from '../../../comments/infrastructure/comments-sql.repository';
import { PostsQueryRepository } from '../../infrastructure/query/posts.query-repository';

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
    private readonly commentsSqlRepository: CommentsSqlRepository,
  ) {}
  async execute({
    userId,
    postId,
    dto,
  }: CreateCommentForPostCommand): Promise<string> {
    // Проверяем существование пользователя и поста.
    const user =
      await this.usersExternalQueryRepository.getByIdOrNotFoundFail(userId);

    await this.postsQueryRepository.getByIdOrFail(postId);

    return this.commentsSqlRepository.createComment({
      userId: user.id,
      postId,
      content: dto.content,
    });
  }
}
