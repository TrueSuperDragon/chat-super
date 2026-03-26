import { Module } from '@nestjs/common';
import { ConversationsModule } from '../conversations/conversations.module.js';
import { GroupsController } from './groups.controller.js';
import { GroupsService } from './groups.service.js';

@Module({
  imports: [ConversationsModule],
  controllers: [GroupsController],
  providers: [GroupsService],
})
export class GroupsModule {}
