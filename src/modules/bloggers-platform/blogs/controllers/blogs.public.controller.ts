import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { BlogViewDto } from '../api/view-dto/blog.view-dto';
import { PaginationViewDto } from '../../../../core/dto/base.paginated.view-dto';
import { GetBlogsQueryParams } from '../api/input-dto/get-blogs-query-params.input-dto';
import { GetPostsQueryParams } from '../../posts/api/input-dto/get-posts-query-params.input-dto';
import { ExtendedPostViewDto } from '../../posts/api/view-dto/extended-post.view-dto';
import { GetBlogsSwagger } from '../api/swagger/public/get-blogs.swagger.decorator';
import { GetBlogByIdSwagger } from '../api/swagger/public/get-blog-by-id.swagger.decorator';
import { GetPostsForBlogSwagger } from '../api/swagger/public/get-posts-for-blog.swagger.decorator';
import { ExtractUserFromRequestOptional } from '../../../../core/decorators/user/param/extract-user-from-request-optional.decorator';
import { UserContextDto } from '../../../user-accounts/users/guards/dto/user-context.dto';
import { ApiTags } from '@nestjs/swagger';
import { JwtOptionalAuthGuard } from '../../../../core/guards/bearer/jwt-optional-auth.guard';
import { BlogsQueryRepository } from '../infrastructure/query/blogs.query-repository';
import { PostsQueryRepository } from '../../posts/infrastructure/query/posts.query-repository';

@ApiTags('Public / Blogs')
@Controller('blogs')
export class BlogsPublicController {
  constructor(
    private blogsQueryRepository: BlogsQueryRepository,
    private postsQueryRepository: PostsQueryRepository,
  ) {}

  @GetBlogByIdSwagger()
  @Get(':id')
  async getById(@Param('id') id: string): Promise<BlogViewDto> {
    const blog = await this.blogsQueryRepository.getByIdOrFail(id);
    return BlogViewDto.mapToView(blog);
  }

  @GetBlogsSwagger()
  @Get()
  async getAll(
    @Query() query: GetBlogsQueryParams,
  ): Promise<PaginationViewDto<BlogViewDto>> {
    const result = await this.blogsQueryRepository.findAllBlogs(query);
    const items = result.blogs.map((blog) => {
      return BlogViewDto.mapToView(blog);
    });
    return PaginationViewDto.mapToView({
      items,
      totalCount: result.totalCount,
      pageSize: query.pageSize,
      page: query.pageNumber,
    });
  }

  @GetPostsForBlogSwagger()
  @UseGuards(JwtOptionalAuthGuard)
  @Get(':blogId/posts')
  async getPostsForBlog(
    @Param('blogId') blogId: string,
    @Query() query: GetPostsQueryParams,
    @ExtractUserFromRequestOptional() user: UserContextDto | null,
  ): Promise<PaginationViewDto<ExtendedPostViewDto>> {
    const blog = await this.blogsQueryRepository.getByIdOrFail(blogId);

    const result = await this.postsQueryRepository.findPostsByBlogId(
      blog.id,
      query,
      user?.id,
    );

    const items: ExtendedPostViewDto[] = result.posts.map((post) =>
      ExtendedPostViewDto.mapExtendedToView(post),
    );

    return PaginationViewDto.mapToView({
      items,
      totalCount: result.totalCount,
      pageSize: query.pageSize,
      page: query.pageNumber,
    });
  }
}
