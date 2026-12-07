import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { PostLikesEntity } from '../domain/entities/post-likes.entity';
import { In, Repository } from 'typeorm';
import { LikeStatus } from '../../../../core/enum/like-status';
import { ExtendedLikesInfo } from '../api/view-dto/extended-post.view-dto';

@Injectable()
export class PostLikesRepository {
  constructor(
    @InjectRepository(PostLikesEntity)
    private readonly postLikesRepository: Repository<PostLikesEntity>,
  ) {}

  // Ищем реакцию пользователя на конкретный пост. Если реакции нет, возвращает null.
  public async findReaction({
    postId,
    userId,
  }: {
    postId: string;
    userId: string;
  }): Promise<PostLikesEntity | null> {
    return this.postLikesRepository.findOne({
      where: { postId, userId },
    });
  }

  // Сохраняем новую реакцию или обновляет статус существующей.
  public async save(reaction: PostLikesEntity): Promise<void> {
    await this.postLikesRepository.save(reaction);
  }

  // Удаляем запись по ID реакции, когда пользователь снимает лайк или дизлайк.
  public async deleteReaction(id: string): Promise<void> {
    await this.postLikesRepository.delete(id);
  }

  // Собираем extendedLikesInfo для ответа на GET одного поста.
  public async getExtendedLikesInfo(
    postId: string,
    userId?: string,
  ): Promise<ExtendedLikesInfo> {
    // Если пост смотрит авторизованный пользователь, ищем его реакцию.
    const reaction = userId
      ? await this.findReaction({ postId, userId })
      : null;

    // У гостя и у пользователя без реакции myStatus будет None.
    const myStatus = reaction?.status ?? LikeStatus.None;

    // Для обоих счётчиков учитываем реакции всех пользователей на этот пост.
    const likesCount = await this.countByPostIdAndStatus({
      postId,
      status: LikeStatus.Like,
    });

    const dislikesCount = await this.countByPostIdAndStatus({
      postId,
      status: LikeStatus.Dislike,
    });

    // Для списка newestLikes берём до трёх последних лайков вместе с авторами.
    const likes: PostLikesEntity[] = await this.findNewestLikes(postId);

    // Для каждого лайка оставляем дату, ID и логин того, кто его поставил.
    const newestLikes = likes.map((like) => {
      return {
        addedAt: like.createdAt,
        userId: like.userId,
        login: like.user.login,
      };
    });

    // Объединяем общие счётчики, реакцию текущего пользователя и последние лайки.
    const extendedLikesInfo: ExtendedLikesInfo = {
      likesCount,
      dislikesCount,
      myStatus,
      newestLikes,
    };

    return extendedLikesInfo;
  }

  // Загружаем реакции с авторами для всех постов страницы, чтобы посчитать их по каждому посту.
  public async findReactionsByPostIds(
    postIds: string[],
  ): Promise<PostLikesEntity[]> {
    return this.postLikesRepository.find({
      where: { postId: In(postIds) },
      relations: { user: true },
    });
  }

  // Считаем, сколько пользователей поставили этому посту указанную реакцию.
  private async countByPostIdAndStatus({
    postId,
    status,
  }: {
    postId: string;
    status: LikeStatus.Like | LikeStatus.Dislike;
  }): Promise<number> {
    return this.postLikesRepository.countBy({ postId, status });
  }

  // Возвращаем до трёх лайков поста по дате создания и загружает их авторов.
  private async findNewestLikes(postId: string): Promise<PostLikesEntity[]> {
    return this.postLikesRepository.find({
      where: { postId, status: LikeStatus.Like },
      order: { createdAt: 'DESC' },
      take: 3,
      relations: { user: true },
    });
  }
}
