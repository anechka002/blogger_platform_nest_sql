import { BaseDBEntity } from '../../../../../core/domain/entities/baseDBEntity';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  type Relation,
  Unique,
} from 'typeorm';
import { LikeStatus } from '../../../../../core/enum/like-status';
import { User } from '../../../../user-accounts/users/domain/entities/user.entity';
import { PostEntity } from './post.entity';
import type { ReactionStatus } from '../../../../../core/types/reaction-status.type';

@Entity()
@Unique(['userId', 'postId'])
export class PostLikesEntity extends BaseDBEntity {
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
  postId: string;
  @ManyToOne(() => PostEntity, (post) => post.likes, {
    nullable: false, // запрещает связь без post
  })
  @JoinColumn({ name: 'postId' })
  post: Relation<PostEntity>;

  static createReaction({
    postId,
    userId,
    status,
  }: {
    postId: string;
    userId: string;
    status: ReactionStatus;
  }): PostLikesEntity {
    const reaction = new this();

    reaction.postId = postId;
    reaction.userId = userId;
    reaction.status = status;

    return reaction;
  }

  changeStatus(status: ReactionStatus): void {
    this.status = status;
  }
}
