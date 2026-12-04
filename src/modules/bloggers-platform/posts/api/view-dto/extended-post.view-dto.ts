import { ApiProperty } from '@nestjs/swagger';
import { LikeStatus } from '../../../../../core/enum/like-status';
import { PostEntity } from '../../domain/entities/post.entity';

class NewestLike {
  @ApiProperty()
  addedAt: Date;

  @ApiProperty()
  userId: string;

  @ApiProperty()
  login: string;
}

export class ExtendedLikesInfo {
  @ApiProperty()
  likesCount: number;

  @ApiProperty()
  dislikesCount: number;

  @ApiProperty({ enum: LikeStatus })
  myStatus: LikeStatus;

  @ApiProperty({ type: [NewestLike] })
  newestLikes: NewestLike[];
}

export class ExtendedPostViewDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  shortDescription: string;

  @ApiProperty()
  content: string;

  @ApiProperty()
  blogId: string;

  @ApiProperty()
  blogName: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty({ type: ExtendedLikesInfo })
  extendedLikesInfo: ExtendedLikesInfo;

  static mapExtendedToView({
    post,
    extendedLikesInfo,
  }: {
    post: PostEntity;
    extendedLikesInfo: ExtendedLikesInfo;
  }): ExtendedPostViewDto {
    const dto = new this();

    dto.id = post.id;
    dto.title = post.title;
    dto.content = post.content;
    dto.shortDescription = post.shortDescription;
    dto.blogId = post.blogId;
    dto.blogName = post.blog.name;
    dto.createdAt = post.createdAt;

    dto.extendedLikesInfo = {
      likesCount: extendedLikesInfo.likesCount,
      dislikesCount: extendedLikesInfo.dislikesCount,
      myStatus: extendedLikesInfo.myStatus,
      newestLikes: extendedLikesInfo.newestLikes,
    };

    return dto;
  }
}
