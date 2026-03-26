import { IsString, Matches, MinLength } from 'class-validator';
import { PASSWORD_MIN_LENGTH, PASSWORD_PATTERN, PASSWORD_VALIDATION_MESSAGE } from '../password-policy.js';

export const LOGIN_ID_PATTERN = /^[A-Za-z][A-Za-z0-9_-]{3,23}$/;
export const LOGIN_ID_VALIDATION_MESSAGE = '登录账号需为 4-24 位字母、数字、下划线或短横线，且必须以字母开头';

export class RegisterDto {
  @IsString()
  @MinLength(4, {
    message: LOGIN_ID_VALIDATION_MESSAGE,
  })
  @Matches(LOGIN_ID_PATTERN, {
    message: LOGIN_ID_VALIDATION_MESSAGE,
  })
  public loginId!: string;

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
