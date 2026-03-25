import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateCurrentUserDto {
  @IsOptional()
  @IsString()
  @MaxLength(24)
  public displayName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  public slogan?: string;
}
