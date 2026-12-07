import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  type Relation,
  Unique,
} from 'typeorm';
import { BaseDBEntity } from '../../../../../core/domain/entities/baseDBEntity';
import { User } from '../../../../user-accounts/users/domain/entities/user.entity';
import type { ReactionStatus } from '../../../../../core/types/reaction-status.type';
import { LikeStatus } from '../../../../../core/enum/like-status';
import { Comment } from './comment.entity';

@Entity()
@Unique(['userId', 'commentId'])
export class CommentLikesEntity extends BaseDBEntity {
  @Column({ type: 'enum', enum: [LikeStatus.Like, LikeStatus.Dislike] })
  status: ReactionStatus;

  @Column({ type: 'uuid' })
  userId: string;
  @ManyToOne(() => User, (user) => user.likes, {
    nullable: false, // запрещает связь без user
  })
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;

  @Column({ type: 'uuid' })
  commentId: string;
  @ManyToOne(() => Comment, (comment) => comment.likes, {
    nullable: false, // запрещает связь без comment
  })
  @JoinColumn({ name: 'commentId' })
  comment: Relation<Comment>;

  static createReaction({
    commentId,
    userId,
    status,
  }: {
    commentId: string;
    userId: string;
    status: ReactionStatus;
  }): CommentLikesEntity {
    const reaction = new this();

    reaction.commentId = commentId;
    reaction.userId = userId;
    reaction.status = status;

    return reaction;
  }

  changeStatus(status: ReactionStatus): void {
    this.status = status;
  }
}
