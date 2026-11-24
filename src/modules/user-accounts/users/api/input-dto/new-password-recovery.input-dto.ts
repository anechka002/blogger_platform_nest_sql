import { IsString } from 'class-validator';
import { IsStringWithTrim } from '../../../../../core/decorators/validation/is-string-width-trim';
import { ApiProperty } from '@nestjs/swagger';
import { NewPasswordRecoveryDto } from '../../dto/new-password-recovery.dto';
import { passwordConstraints } from './user-input.constants';

export class NewPasswordRecoveryInputDto implements NewPasswordRecoveryDto {
  @ApiProperty()
  @IsString()
  @IsStringWithTrim(
    passwordConstraints.minLength,
    passwordConstraints.maxLength,
  )
  newPassword: string;

  @ApiProperty()
  @IsString()
  recoveryCode: string;
}
