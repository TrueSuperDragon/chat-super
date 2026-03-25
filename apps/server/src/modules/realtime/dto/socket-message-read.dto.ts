import { IsString } from 'class-validator';

export class SocketMessageReadDto {
  @IsString()
  public conversationId!: string;

  @IsString()
  public messageId!: string;
}
