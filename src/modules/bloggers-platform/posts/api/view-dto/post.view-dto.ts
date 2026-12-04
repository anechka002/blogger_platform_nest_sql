import { PostEntity } from '../../domain/entities/post.entity';

export class PostViewDto {
  id: string;
  title: string;
  shortDescription: string;
  content: string;
  blogId: string;
  blogName: string;
  createdAt: Date;

  static mapToView(post: PostEntity): PostViewDto {
    const dto = new this();

    dto.id = post.id;
    dto.title = post.title;
    dto.content = post.content;
    dto.shortDescription = post.shortDescription;
    dto.blogId = post.blogId;
    // dto.blogName = post.blogName;
    dto.createdAt = post.createdAt;
    return dto;
  }
}
