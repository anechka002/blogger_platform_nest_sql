import { ApiProperty, OmitType } from '@nestjs/swagger';
import { UserViewModel } from './user.view-model';
import { User } from '../../domain/entities/user.entity';

export class MeViewDto extends OmitType(UserViewModel, [
  'id',
  'createdAt',
] as const) {
  @ApiProperty()
  userId: string;

  static mapToView(user: User): MeViewDto {
    const dto = new this();

    dto.userId = user.id;
    dto.login = user.login;
    dto.email = user.email;

    return dto;
  }
}
