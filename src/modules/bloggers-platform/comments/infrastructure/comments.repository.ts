import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Comment } from '../domain/entities/comment.entity';

@Injectable()
export class CommentsRepository {
  constructor(
    @InjectRepository(Comment)
    private readonly commentRepository: Repository<Comment>,
  ) {}

  public async createComment(comment: Comment): Promise<string> {
    const savedComment = await this.commentRepository.save(comment);
    return savedComment.id;
  }

  public async findById(id: string): Promise<Comment | null> {
    return await this.commentRepository.findOne({
      where: { id },
    });
  }

  public async save(comment: Comment): Promise<void> {
    await this.commentRepository.save(comment);
  }

  //
  // async deleteComment(comment: CommentDocument): Promise<void> {
  //   await comment.deleteOne();
  // }
}
