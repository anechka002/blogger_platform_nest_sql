import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { LikeStatusDto } from '../../../../../core/dto/like-status.dto';
import { LikeStatus } from '../../../../../core/enum/like-status';
import { UsersExternalQueryRepository } from '../../../../user-accounts/users/infrastructure/external-query/users.external-query-repository';
import { PostsRepository } from '../../infrastructure/posts.repository';
import { PostLikesRepository } from '../../infrastructure/post-like.repository';
import { PostLikesEntity } from '../../domain/entities/post-likes.entity';

export class UpdatePostLikeStatusCommand {
  constructor(
    public userId: string,
    public postId: string,
    public dto: LikeStatusDto,
  ) {}
}

@CommandHandler(UpdatePostLikeStatusCommand)
export class UpdatePostLikeStatusUseCase implements ICommandHandler<
  UpdatePostLikeStatusCommand,
  void
> {
  constructor(
    private readonly postsRepository: PostsRepository,
    private readonly postLikesRepository: PostLikesRepository,
    private readonly usersExternalQueryRepository: UsersExternalQueryRepository,
  ) {}
  async execute({
    userId,
    postId,
    dto,
  }: UpdatePostLikeStatusCommand): Promise<void> {
    await this.postsRepository.findOrFail(postId);

    await this.usersExternalQueryRepository.getByIdOrNotFoundFail(userId);

    // Ищем реакцию именно этого пользователя именно на этот post.
    const currentReaction = await this.postLikesRepository.findReaction({
      postId,
      userId,
    });

    // Если реакции нет — считай, что предыдущий статус был None.
    const prevStatus = currentReaction?.status ?? LikeStatus.None;

    // если ничего не изменилось, вообще ничего не делаем
    if (prevStatus === dto.likeStatus) {
      return;
    }

    // None → Like/Dislike
    if (!currentReaction && dto.likeStatus !== LikeStatus.None) {
      const newReaction = PostLikesEntity.createReaction({
        postId,
        userId,
        status: dto.likeStatus,
      });

      await this.postLikesRepository.save(newReaction);
      return;
    }

    // Like/Dislike → None
    // запись нашлась && пользователь попросил снять реакцию
    if (currentReaction && dto.likeStatus === LikeStatus.None) {
      await this.postLikesRepository.deleteReaction(currentReaction.id);
      return;
    }

    // Like ↔ Dislike
    if (currentReaction && dto.likeStatus !== LikeStatus.None) {
      currentReaction.changeStatus(dto.likeStatus);
      await this.postLikesRepository.save(currentReaction);
    }
  }
}
