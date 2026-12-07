import { ApiProperty } from '@nestjs/swagger';
import { LikeStatus } from '../../../../../core/enum/like-status';
import { Comment } from '../../domain/entities/comment.entity';

class Info {
  @ApiProperty()
  userId: string;

  @ApiProperty()
  userLogin: string;
}

export class LikeInfo {
  @ApiProperty()
  likesCount: number;

  @ApiProperty()
  dislikesCount: number;

  @ApiProperty({ enum: LikeStatus })
  myStatus: LikeStatus;
}

export class CommentViewDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  content: string;

  @ApiProperty({ type: Info })
  commentatorInfo: Info;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty({ type: LikeInfo })
  likesInfo: LikeInfo;

  static mapToView(comment: Comment, likesInfo: LikeInfo): CommentViewDto {
    const dto = new this();

    dto.id = comment.id;
    dto.content = comment.content;
    dto.commentatorInfo = {
      userId: comment.userId,
      userLogin: comment.user.login,
    };
    dto.createdAt = comment.createdAt;

    dto.likesInfo = {
      likesCount: likesInfo.likesCount,
      dislikesCount: likesInfo.dislikesCount,
      myStatus: likesInfo.myStatus,
    };

    return dto;
  }
}
