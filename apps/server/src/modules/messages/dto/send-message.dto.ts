import { MessageType } from '@prisma/client';
import { IsEnum, IsOptional, IsString } from 'class-validator';

export class SendMessageDto {
  @IsString()
  public conversationId!: string;

  @IsEnum(MessageType)
  public type!: MessageType;

  @IsString()
  public content!: string;

  @IsString()
  public clientMessageId!: string;

  @IsOptional()
  @IsString()
  public attachmentId?: string;

  @IsOptional()
  @IsString()
  public replyToMessageId?: string;
}
