import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  type Relation,
} from 'typeorm';
import { BaseDBEntity } from '../../../../../core/domain/entities/baseDBEntity';
import { PostEntity } from '../../../posts/domain/entities/post.entity';
import { User } from '../../../../user-accounts/users/domain/entities/user.entity';
import { DomainException } from '../../../../../core/exceptions/domain-exceptions';
import { DomainExceptionCode } from '../../../../../core/exceptions/domain-exception-codes';
import { CommentLikesEntity } from './comment-likes.entity';
import { CreateCommentDomainDto } from '../dto/create-comment.domain.dto';

@Entity()
export class Comment extends BaseDBEntity {
  @Column({ type: 'varchar', length: 300 })
  content: string;

  @Column({ type: 'uuid' })
  postId: string;
  @ManyToOne(() => PostEntity, (post) => post.comments, {
    nullable: false, // запрещает связь без поста
  })
  @JoinColumn({ name: 'postId' })
  post: Relation<PostEntity>;

  @Column({ type: 'uuid' })
  userId: string;
  @ManyToOne(() => User, (user) => user.comments, {
    nullable: false, // запрещает связь без user
  })
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;

  @OneToMany(() => CommentLikesEntity, (cl) => cl.comment)
  likes: Relation<CommentLikesEntity[]>;

  static createComment(dto: CreateCommentDomainDto): Comment {
    const comment = new this();

    comment.content = dto.content;
    comment.postId = dto.postId;
    comment.userId = dto.userId;

    return comment;
  }

  makeDeleted() {
    if (this.deletedAt !== null) {
      throw new DomainException({
        code: DomainExceptionCode.BadRequest,
        message: 'Comment is already deleted',
      });
    }

    this.deletedAt = new Date();
  }

  updateContent(content: string): void {
    if (!content.trim()) {
      throw new DomainException({
        code: DomainExceptionCode.BadRequest,
        message: 'Comment content cannot be empty',
      });
    }
    this.content = content;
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
