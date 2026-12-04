import { Injectable } from '@nestjs/common';
import { GetPostsQueryParams } from '../../api/input-dto/get-posts-query-params.input-dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PostEntity } from '../../domain/entities/post.entity';
import { DomainException } from '../../../../../core/exceptions/domain-exceptions';
import { DomainExceptionCode } from '../../../../../core/exceptions/domain-exception-codes';
import { PostSortBy } from '../../api/input-dto/post-sort-by';
import { ExtendedLikesInfo } from '../../api/view-dto/extended-post.view-dto';
import { PostLikesRepository } from '../post-like.repository';
import { LikeStatus } from '../../../../../core/enum/like-status';

type PostWithLikes = {
  post: PostEntity;
  extendedLikesInfo: ExtendedLikesInfo;
};

@Injectable()
export class PostsQueryRepository {
  constructor(
    @InjectRepository(PostEntity)
    private readonly postRepository: Repository<PostEntity>,
    private readonly postLikesRepository: PostLikesRepository,
  ) {}

  public async findAllPosts(
    filter: GetPostsQueryParams,
    userId?: string, // Кто смотрит посты. У гостя userId будет undefined.
    blogId?: string,
  ): Promise<{
    posts: PostWithLikes[];
    totalCount: number;
  }> {
    const query = this.postRepository
      .createQueryBuilder('p') // p — псевдоним таблицы постов в запросе.
      .innerJoinAndSelect('p.blog', 'blog'); // Загружаем блог, чтобы получить post.blog.name.

    // Если передан blogId, получаем посты только этого блога.
    if (blogId) {
      query.andWhere('p.blogId = :blogId', { blogId });
    }

    // Считаем все подходящие посты до применения пагинации.
    const totalCount = await query.getCount();

    // HTTP принимает asc/desc, а TypeORM ожидает ASC/DESC.
    const sortDirection = filter.sortDirection.toUpperCase() as 'ASC' | 'DESC';

    // Название блога хранится в blog.name. Остальные поля сортировки берём из поста.
    const sortColumn =
      filter.sortBy === PostSortBy.BlogName
        ? 'blog.name'
        : `p.${filter.sortBy}`;

    query
      .orderBy(sortColumn, sortDirection)
      .take(filter.pageSize) // Сколько постов взять для страницы.
      .skip(filter.calculateSkip()); // Сколько постов предыдущих страниц пропустить.

    // Выполняем запрос и получаем массив постов текущей страницы.
    const posts = await query.getMany();

    // Собираем ID этих постов, чтобы одним запросом загрузить их реакции.
    const postIds = posts.map((post) => post.id);
    const reactions =
      await this.postLikesRepository.findReactionsByPostIds(postIds);

    // Сюда будем складывать каждый пост вместе с его extendedLikesInfo.
    const postWithLikes: PostWithLikes[] = [];

    for (const post of posts) {
      // Из реакций всей страницы выбираем все лайки текущего поста.
      const likes = reactions.filter(
        (reaction) =>
          reaction.postId === post.id && reaction.status === LikeStatus.Like,
      );

      // Для того же поста отдельно выбираем дизлайки.
      const dislikes = reactions.filter(
        (reaction) =>
          reaction.postId === post.id && reaction.status === LikeStatus.Dislike,
      );

      // Ищем одну реакцию: совпасть должны и ID поста, и ID того, кто его смотрит.
      const myReaction = reactions.find(
        (r) => r.postId === post.id && userId === r.userId,
      );

      // Сортируем лайки этого поста по дате создания: сначала самые свежие.
      const sortedLikes = likes.toSorted(
        (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
      );

      // Берём до трёх лайков и оставляем поля, которые нужны для ответа.
      const newestLikes = sortedLikes.slice(0, 3).map((like) => ({
        addedAt: like.createdAt,
        userId: like.userId,
        login: like.user.login, // Для этого findReactionsByPostIds должен загрузить связь user.
      }));

      const extendedLikesInfo = {
        likesCount: likes.length, // Считаем все лайки поста, включая те, что не вошли в тройку.
        dislikesCount: dislikes.length,
        myStatus: myReaction?.status ?? LikeStatus.None, // Для гостя или при отсутствии реакции — None.
        newestLikes,
      };

      // Сохраняем результат для текущего поста и переходим к следующему.
      postWithLikes.push({ post, extendedLikesInfo });

      // console.log('postId: ', post.id);
      // console.log('myReaction: ', myReaction);
      // console.log('likes:', likes);
      // console.log('newestLikes:', newestLikes);
      // console.log('extendedLikesInfo: ', extendedLikesInfo);
    }

    // posts — только текущая страница. totalCount — число постов на всех страницах по фильтру.
    return { posts: postWithLikes, totalCount };
  }

  public async getByIdOrFail(id: string): Promise<PostEntity> {
    const post = await this.postRepository.findOne({
      where: { id },
      relations: { blog: true },
    });

    if (!post) {
      throw new DomainException({
        code: DomainExceptionCode.NotFound,
        message: 'Post not found',
      });
    }

    return post;
  }

  // клиенту нужно показать один пост вместе с информацией о реакциях
  public async getPostViewById(
    id: string,
    userId?: string,
  ): Promise<{ post: PostEntity; extendedLikesInfo: ExtendedLikesInfo }> {
    // Получаем пост вместе с блогом. Если пост не найден, здесь возникнет ошибка 404.
    const post = await this.getByIdOrFail(id);

    // Получаем счётчики, последние лайки и myStatus. Для гостя myStatus — None.
    const extendedLikesInfo =
      await this.postLikesRepository.getExtendedLikesInfo(post.id, userId);

    // Контроллер получит оба значения и передаст их в маппер.
    return { post, extendedLikesInfo };
  }

  public async findPostsByBlogId(
    blogId: string,
    filter: GetPostsQueryParams,
    userId?: string,
  ): Promise<{ posts: PostWithLikes[]; totalCount: number }> {
    return this.findAllPosts(filter, userId, blogId);
  }
}
