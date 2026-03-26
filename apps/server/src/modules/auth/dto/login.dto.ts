import { IsOptional, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @IsOptional()
  @IsString()
  public loginId?: string;

  @IsOptional()
  @IsString()
  public username?: string;

  @IsString()
  @MinLength(6)
  public password!: string;
}
