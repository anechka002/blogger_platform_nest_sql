import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { GetPostsQueryParams } from '../../api/input-dto/get-posts-query-params.input-dto';
import type { PostLikeModelType } from '../../domain/post-like.entity';
import { PostLike } from '../../domain/post-like.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Post } from '../../domain/entities/post.entity';
import { DomainException } from '../../../../../core/exceptions/domain-exceptions';
import { DomainExceptionCode } from '../../../../../core/exceptions/domain-exception-codes';
import { PostSortBy } from '../../api/input-dto/post-sort-by';

@Injectable()
export class PostsQueryRepository {
  constructor(
    @InjectRepository(Post)
    private readonly postRepository: Repository<Post>,
    @InjectModel(PostLike.name) private PostLikeModel: PostLikeModelType,
  ) {}

  public async findAllPosts(
    filter: GetPostsQueryParams,
    userId?: string,
    blogId?: string,
  ): Promise<{ posts: Post[]; totalCount: number }> {
    const query = this.postRepository
      .createQueryBuilder('p')
      .innerJoinAndSelect('p.blog', 'blog');

    // Если передан blogId, получаем посты только этого блога.
    if (blogId) {
      query.andWhere('p.blogId = :blogId', { blogId });
    }

    // Считаем количество blogs до применения пагинации.
    const totalCount = await query.getCount();

    // HTTP принимает asc/desc, а TypeORM ожидает ASC/DESC.
    const sortDirection = filter.sortDirection.toUpperCase() as 'ASC' | 'DESC';

    // Для blogName сортируем посты по имени связанного блога (blog.name).
    const sortColumn =
      filter.sortBy === PostSortBy.BlogName
        ? 'blog.name'
        : `p.${filter.sortBy}`;

    query
      .orderBy(sortColumn, sortDirection)
      .limit(filter.pageSize)
      .offset(filter.calculateSkip());

    const posts = await query.getMany();

    return { posts, totalCount };

    // const filter: QueryFilter<Post> = { deletedAt: null };
    // const posts = await this.PostModel.find(filter)
    //   .skip(query.calculateSkip())
    //   .sort({ [query.sortBy]: query.sortDirection })
    //   .limit(query.pageSize);
    // const totalCount = await this.PostModel.countDocuments(filter);
    //
    // const postsIds = posts.map((post) => post._id.toString());
    //
    // const allLikesForPosts = await this.PostLikeModel.find({
    //   post_id: { $in: postsIds },
    //   status: LikeStatus.Like,
    // }).sort({
    //   updatedAt: -1,
    //   _id: -1,
    // });
    //
    // const userReactions = userId
    //   ? await this.PostLikeModel.find({
    //       post_id: { $in: postsIds },
    //       user_id: userId,
    //     })
    //   : [];
    // const items = posts.map((post) => {
    //   const postId = post._id.toString();
    //
    //   const newestLikes = allLikesForPosts
    //     .filter((like) => like.post_id === postId)
    //     .slice(0, 3);
    //
    //   const userReaction = userReactions.find(
    //     (reaction) => reaction.post_id === postId,
    //   );
    //
    //   const myStatus = userReaction?.status ?? LikeStatus.None;
    //
    //   return ExtendedPostViewDto.mapExtendedToView(post, myStatus, newestLikes);
    // });
    //
    // return PaginationViewDto.mapToView({
    //   items,
    //   totalCount,
    //   page: query.pageNumber,
    //   pageSize: query.pageSize,
    // });
  }

  public async getByIdOrFail(id: string, userId?: string): Promise<Post> {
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

    // const userReaction = userId
    //   ? await this.PostLikeModel.findOne({ post_id: id, user_id: userId })
    //   : null;
    //
    // const myStatus = userReaction?.status ?? LikeStatus.None;
    //
    // // Получаем последние три реакции со статусом Like.
    // const newestLikes = await this.PostLikeModel.find({
    //   post_id: id,
    //   status: LikeStatus.Like,
    // })
    //   .sort({ updatedAt: -1 })
    //   .limit(3);

    // return ExtendedPostViewDto.mapExtendedToView(post, myStatus, newestLikes);

    // return ExtendedPostViewDto.mapExtendedToView(post);
    return post;
  }

  public async findPostsByBlogId(
    blogId: string,
    filter: GetPostsQueryParams,
    userId?: string,
  ): Promise<{ posts: Post[]; totalCount: number }> {
    return this.findAllPosts(filter, userId, blogId);
  }
}
