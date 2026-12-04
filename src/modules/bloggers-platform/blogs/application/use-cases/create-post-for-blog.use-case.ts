import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { BlogsRepository } from '../../infrastructure/blogs.repository';
import { PostEntity } from '../../../posts/domain/entities/post.entity';
import { PostsRepository } from '../../../posts/infrastructure/posts.repository';
import { CreatePostDto } from '../../../posts/dto/create-post.dto';

export class CreatePostForBlogCommand {
  constructor(
    public blogId: string,
    public body: CreatePostDto,
  ) {}
}

@CommandHandler(CreatePostForBlogCommand)
export class CreatePostForBlogUseCase implements ICommandHandler<CreatePostForBlogCommand> {
  constructor(
    private readonly blogsRepository: BlogsRepository,
    private readonly postsRepository: PostsRepository,
  ) {}
  async execute({ blogId, body }: CreatePostForBlogCommand): Promise<string> {
    // Проверяем, что блог существует и не удалён.
    const blog = await this.blogsRepository.findOrFail(blogId);

    const post: PostEntity = PostEntity.createInstancePost({
      ...body,
      blogId: blog.id,
    });

    return await this.postsRepository.createPost(post);
  }
}
