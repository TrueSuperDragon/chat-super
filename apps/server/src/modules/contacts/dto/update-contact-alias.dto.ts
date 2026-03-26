import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateContactAliasDto {
  @IsOptional()
  @IsString()
  @MaxLength(24)
  public alias?: string;
}
