import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DomainException } from '../../../../../core/exceptions/domain-exceptions';
import { DomainExceptionCode } from '../../../../../core/exceptions/domain-exception-codes';
import { BlogsRepository } from '../../infrastructure/blogs.repository';
import { PostsRepository } from '../../../posts/infrastructure/posts.repository';

export class DeletePostForBlogCommand {
  constructor(
    public blogId: string,
    public postId: string,
  ) {}
}

@CommandHandler(DeletePostForBlogCommand)
export class DeletePostForBlogUseCase implements ICommandHandler<DeletePostForBlogCommand> {
  constructor(
    private readonly blogsRepository: BlogsRepository,
    private readonly postsRepository: PostsRepository,
  ) {}
  async execute({ blogId, postId }: DeletePostForBlogCommand): Promise<void> {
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

    post.makeDeleted();

    await this.postsRepository.save(post);
  }
}
