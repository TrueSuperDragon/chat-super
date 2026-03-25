import { IsString, MinLength } from 'class-validator';

export class LoginDto {
  @IsString()
  public username!: string;

  @IsString()
  @MinLength(6)
  public password!: string;
}
