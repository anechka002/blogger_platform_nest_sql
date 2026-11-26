import { BaseDBEntity } from '../../../../../core/domain/entities/baseDBEntity';
import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { Blog } from '../../../blogs/domain/entities/blog.entity';
import type { Relation } from 'typeorm';
import { CreatePostDomainDto } from '../dto/create-post.domain.dto';
import { UpdatePostDto } from '../../dto/create-post.dto';
import { DomainException } from '../../../../../core/exceptions/domain-exceptions';
import { DomainExceptionCode } from '../../../../../core/exceptions/domain-exception-codes';

@Entity()
export class Post extends BaseDBEntity {
  @Column({ type: 'varchar', length: 30 })
  title: string;

  @Column({ type: 'varchar', length: 100 })
  shortDescription: string;

  @Column({ type: 'varchar', length: 1000 })
  content: string;

  @Column({ type: 'uuid' })
  blogId: string;

  @ManyToOne(() => Blog, (blog) => blog.posts, {
    nullable: false, // запрещает связь без блога
  })
  @JoinColumn({ name: 'blogId' })
  blog: Relation<Blog>;

  static createInstancePost(dto: CreatePostDomainDto): Post {
    const post = new this();

    post.title = dto.title;
    post.content = dto.content;
    post.blogId = dto.blogId;
    post.shortDescription = dto.shortDescription;

    return post;
  }

  updateDetails(dto: UpdatePostDto): void {
    this.title = dto.title;
    this.content = dto.content;
    this.shortDescription = dto.shortDescription;
  }

  makeDeleted(): void {
    if (this.deletedAt !== null) {
      throw new DomainException({
        code: DomainExceptionCode.BadRequest,
        message: 'Post is already deleted',
      });
    }

    this.deletedAt = new Date();
  }

  // updateReactionCounters(prevStatus: LikeStatus, newStatus: LikeStatus): void {
  //   if (prevStatus === LikeStatus.None && newStatus === LikeStatus.Like) {
  //     this.likesCount += 1;
  //   }
  //
  //   if (prevStatus === LikeStatus.None && newStatus === LikeStatus.Dislike) {
  //     this.dislikesCount += 1;
  //   }
  //
  //   if (prevStatus === LikeStatus.Like && newStatus === LikeStatus.None) {
  //     this.likesCount -= 1;
  //   }
  //
  //   if (prevStatus === LikeStatus.Dislike && newStatus === LikeStatus.None) {
  //     this.dislikesCount -= 1;
  //   }
  //
  //   if (prevStatus === LikeStatus.Like && newStatus === LikeStatus.Dislike) {
  //     this.likesCount -= 1;
  //     this.dislikesCount += 1;
  //   }
  //
  //   if (prevStatus === LikeStatus.Dislike && newStatus === LikeStatus.Like) {
  //     this.likesCount += 1;
  //     this.dislikesCount -= 1;
  //   }
  // }
}
