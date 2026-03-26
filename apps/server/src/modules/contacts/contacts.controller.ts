import { Body, Controller, Get, Param, Patch, Req, UseGuards } from '@nestjs/common';
import {ContactsService} from './contacts.service.js';
import {JwtAuthGuard} from '../auth/jwt-auth.guard.js';
import type {AuthenticatedRequest} from '../auth/interfaces/authenticated-request.interface.js';
import { UpdateContactAliasDto } from './dto/update-contact-alias.dto.js';

@Controller('contacts')
@UseGuards(JwtAuthGuard)
export class ContactsController {
    public constructor(private readonly contactsService: ContactsService) {
    }

    @Get()
    public async getContacts(@Req() request: AuthenticatedRequest) {
        return this.contactsService.getContacts(request.user.sub);
    }

    @Patch(':contactId')
    public updateContactAlias(
        @Req() request: AuthenticatedRequest,
        @Param('contactId') contactId: string,
        @Body() dto: UpdateContactAliasDto,
    ) {
        return this.contactsService.updateContactAlias(request.user.sub, contactId, dto);
    }
}
