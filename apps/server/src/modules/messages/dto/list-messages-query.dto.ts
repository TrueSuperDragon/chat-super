import { IsOptional, IsString } from 'class-validator';

export class ListMessagesQueryDto {
  @IsOptional()
  @IsString()
  public beforeSequence?: string;

  @IsOptional()
  @IsString()
  public limit?: string;
}
