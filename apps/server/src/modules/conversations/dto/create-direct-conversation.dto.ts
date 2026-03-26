import { IsString } from 'class-validator';

export class CreateDirectConversationDto {
  @IsString()
  public targetUserId!: string;
}
