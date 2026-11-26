import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DomainException } from '../../../../../core/exceptions/domain-exceptions';
import { DomainExceptionCode } from '../../../../../core/exceptions/domain-exception-codes';
import { BlogsRepository } from '../../infrastructure/blogs.repository';
import { PostsRepository } from '../../../posts/infrastructure/posts.repository';
import { UpdatePostDto } from '../../../posts/dto/create-post.dto';

export class UpdatePostForBlogCommand {
  constructor(
    public blogId: string,
    public postId: string,
    public body: UpdatePostDto,
  ) {}
}

@CommandHandler(UpdatePostForBlogCommand)
export class UpdatePostForBlogUseCase implements ICommandHandler<UpdatePostForBlogCommand> {
  constructor(
    private readonly blogsRepository: BlogsRepository,
    private readonly postsRepository: PostsRepository,
  ) {}
  async execute({
    blogId,
    postId,
    body,
  }: UpdatePostForBlogCommand): Promise<void> {
    // Проверяем, что блог существует.
    await this.blogsRepository.findOrFail(blogId);

    // Проверяем, что post существует.
    const post = await this.postsRepository.findOrFail(postId);

    // Пост должен принадлежать блогу из URL.
    if (post.blogId !== blogId) {
      throw new DomainException({
        code: DomainExceptionCode.NotFound,
        message: 'Post not found in this blog',
      });
    }

    post.updateDetails(body);

    await this.postsRepository.save(post);
  }
}
