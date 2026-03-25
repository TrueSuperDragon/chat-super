import { ArrayMinSize, IsArray, IsOptional, IsString } from 'class-validator';

export class CreateGroupConversationDto {
  @IsString()
  public name!: string;

  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  public memberIds!: string[];

  @IsOptional()
  @IsString()
  public avatarUrl?: string;
}
