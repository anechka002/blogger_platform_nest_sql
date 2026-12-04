import { Injectable } from '@nestjs/common';
import { DomainException } from '../../../../core/exceptions/domain-exceptions';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes';
import { Repository } from 'typeorm';
import { PostEntity } from '../domain/entities/post.entity';
import { InjectRepository } from '@nestjs/typeorm';

@Injectable()
export class PostsRepository {
  //инжектирование модели через DI
  constructor(
    @InjectRepository(PostEntity)
    private readonly postRepository: Repository<PostEntity>,
  ) {}

  public async findOrFail(id: string): Promise<PostEntity> {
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

  public async createPost(post: PostEntity): Promise<string> {
    const savedPost = await this.postRepository.save(post);
    return savedPost.id;
  }

  public async save(post: PostEntity): Promise<void> {
    await this.postRepository.save(post);
  }
}
