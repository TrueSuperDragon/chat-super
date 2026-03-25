import { IsString, Matches, MinLength } from 'class-validator';
import { PASSWORD_MIN_LENGTH, PASSWORD_PATTERN, PASSWORD_VALIDATION_MESSAGE } from '../password-policy.js';

export class RegisterDto {
  @IsString()
  @MinLength(2)
  public displayName!: string;

  @IsString()
  @MinLength(PASSWORD_MIN_LENGTH, {
    message: PASSWORD_VALIDATION_MESSAGE,
  })
  @Matches(PASSWORD_PATTERN, {
    message: PASSWORD_VALIDATION_MESSAGE,
  })
  public password!: string;

  @IsString()
  @MinLength(4)
  public inviteCode!: string;
}
