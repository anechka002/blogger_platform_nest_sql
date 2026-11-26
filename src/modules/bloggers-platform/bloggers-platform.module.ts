import { Module } from '@nestjs/common';
// import { CqrsModule } from '@nestjs/cqrs';
import { BlogsPublicController } from './blogs/controllers/blogs.public.controller';
import { BlogsRepository } from './blogs/infrastructure/blogs.repository';
import { BlogsQueryRepository } from './blogs/infrastructure/query/blogs.query-repository';
import { MongooseModule } from '@nestjs/mongoose';
import { PostsController } from './posts/controllers/posts.controller';
import { PostsRepository } from './posts/infrastructure/posts.repository';
import { PostsQueryRepository } from './posts/infrastructure/query/posts.query-repository';
import { CommentsController } from './comments/api/comments.controller';
import { CommentsQueryRepository } from './comments/infrastructure/query/comments.query-repository';
import { Comment, CommentSchema } from './comments/domain/comment.entity';
import { PostLike, PostLikeSchema } from './posts/domain/post-like.entity';
import { CreateBlogUseCase } from './blogs/application/use-cases/create-blog.use-case';
import { UpdateBlogUseCase } from './blogs/application/use-cases/update-blog.use-case';
import { DeleteBlogUseCase } from './blogs/application/use-cases/delete-blog.use-case';
import { CreatePostForBlogUseCase } from './blogs/application/use-cases/create-post-for-blog.use-case';
import { CreateCommentForPostUseCase } from './posts/application/use-cases/create-comment-for-post.use-case';
import { UserAccountsModule } from '../user-accounts/user-accounts.module';
import { CommentsRepository } from './comments/infrastructure/comments.repository';
import { UpdateCommentUseCase } from './comments/application/use-cases/update-comment.use-case';
import { DeleteCommentUseCase } from './comments/application/use-cases/delete-comment.use-case';
import { UpdateLikeStatusUseCase } from './comments/application/use-cases/update-like-status.use-case';
import {
  CommentLike,
  CommentLikeSchema,
} from './comments/domain/comment-like.entity';
import { CommentLikesRepository } from './comments/infrastructure/comment-like.repository';
import { UpdatePostLikeStatusUseCase } from './posts/application/use-cases/update-post-like-status.use-case';
import { PostLikesRepository } from './posts/infrastructure/post-like.repository';
import { AdminBlogsController } from './blogs/controllers/blogs.admin.controller';
import { UpdatePostForBlogUseCase } from './blogs/application/use-cases/update-post-for-blog.use-case';
import { DeletePostForBlogUseCase } from './blogs/application/use-cases/delete-post-for-blog.use-case';
import { CommentsSqlRepository } from './comments/infrastructure/comments-sql.repository';
import { CommentsSqlQueryRepository } from './comments/infrastructure/query/comments-sql.query-repository';
import { CommentMapper } from './comments/api/mappers/comment.mapper';
import { PostLikesSqlRepository } from './posts/infrastructure/post-like-sql.repository';
import { CommentLikesSqlRepository } from './comments/infrastructure/comment-like-sql.repository';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Blog } from './blogs/domain/entities/blog.entity';
import { Post } from './posts/domain/entities/post.entity';

@Module({
  imports: [
    // CqrsModule,
    UserAccountsModule,
    TypeOrmModule.forFeature([Blog, Post]),
    MongooseModule.forFeature([{ name: Comment.name, schema: CommentSchema }]),
    MongooseModule.forFeature([
      { name: PostLike.name, schema: PostLikeSchema },
    ]),
    MongooseModule.forFeature([
      { name: CommentLike.name, schema: CommentLikeSchema },
    ]),
  ],
  controllers: [
    BlogsPublicController,
    PostsController,
    CommentsController,
    AdminBlogsController,
  ],
  providers: [
    BlogsRepository,
    BlogsQueryRepository,

    CommentMapper,

    PostsRepository,
    PostsQueryRepository,
    PostLikesRepository,

    PostLikesSqlRepository,

    CommentsQueryRepository,
    CommentsRepository,
    CommentLikesRepository,

    CommentsSqlQueryRepository,
    CommentsSqlRepository,
    CommentLikesSqlRepository,

    CreateBlogUseCase,
    UpdateBlogUseCase,
    DeleteBlogUseCase,
    CreatePostForBlogUseCase,
    UpdatePostForBlogUseCase,
    DeletePostForBlogUseCase,

    CreateCommentForPostUseCase,
    UpdateCommentUseCase,
    DeleteCommentUseCase,

    UpdateLikeStatusUseCase,
    UpdatePostLikeStatusUseCase,
  ],
})
export class BloggersPlatformModule {}
