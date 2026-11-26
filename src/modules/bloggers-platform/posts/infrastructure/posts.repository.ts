import { Injectable } from '@nestjs/common';
import { DomainException } from '../../../../core/exceptions/domain-exceptions';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes';
import { Repository } from 'typeorm';
import { Post } from '../domain/entities/post.entity';
import { InjectRepository } from '@nestjs/typeorm';

@Injectable()
export class PostsRepository {
  //инжектирование модели через DI
  constructor(
    @InjectRepository(Post)
    private readonly postRepository: Repository<Post>,
  ) {}

  public async findOrFail(id: string): Promise<Post> {
    const post = await this.postRepository.findOne({
      where: { id },
    });
    if (!post) {
      throw new DomainException({
        code: DomainExceptionCode.NotFound,
        message: 'Post not found',
      });
    }
    return post;
  }

  public async createPost(post: Post): Promise<string> {
    const savedPost = await this.postRepository.save(post);
    return savedPost.id;
  }

  public async save(post: Post): Promise<void> {
    await this.postRepository.save(post);
  }
}
