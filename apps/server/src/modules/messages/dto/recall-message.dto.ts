import { IsString } from 'class-validator';

export class RecallMessageDto {
  @IsString()
  public messageId!: string;
}
