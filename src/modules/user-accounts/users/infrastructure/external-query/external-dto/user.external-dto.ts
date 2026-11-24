import { User } from '../../../domain/entities/user.entity';

export class UserExternalDto {
  id: string;
  login: string;
  email: string;
  createdAt: Date;
  isEmailConfirmed: boolean;

  static mapToView(user: User): UserExternalDto {
    const dto = new UserExternalDto();

    dto.email = user.email;
    dto.login = user.login;
    dto.id = user.id;
    dto.createdAt = user.createdAt;
    dto.isEmailConfirmed = user.userAccountState.isConfirmed;

    return dto;
  }
}
