import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { CreateBlogDto } from '../../dto/create-blog.dto';
import { BlogsRepository } from '../../infrastructure/blogs.repository';
import { Blog } from '../../domain/entities/blog.entity';

export class CreateBlogCommand {
  constructor(public dto: CreateBlogDto) {}
}

@CommandHandler(CreateBlogCommand)
export class CreateBlogUseCase implements ICommandHandler<CreateBlogCommand> {
  constructor(private readonly blogsRepository: BlogsRepository) {}
  async execute({ dto }: CreateBlogCommand): Promise<string> {
    const { description, websiteUrl, name } = dto;

    const blog: Blog = Blog.createInstanceBlog({
      description,
      websiteUrl,
      name,
    });

    return await this.blogsRepository.createBlog(blog);
  }
}
